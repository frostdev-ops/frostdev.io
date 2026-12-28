/* ==========================================================================
   Riders of Embervale — Promo Site Script
   - Picks wide (1920x1080) or upright (1080x1920) hero film by orientation
     so only one file is fetched; offers mp4 first; AV1 webm only if mp4 cannot play
     (10-bit AV1 showed a black picture in one browser that claimed to play it)
   - Respects prefers-reduced-motion (no autoplay when reduced)
   - Visible sound & play controls; mutes other films when one is unmuted
   - Strict viewport-only silent loops: loads & plays only while in view,
     stops out of view, never loads loops a phone never scrolls to
   - Gameplay video and full film load only when the visitor presses Play
   - Progressive-enhancement lightbox & active section highlight
   ========================================================================== */
(function () {
  "use strict";

  var portraitQuery = window.matchMedia("(orientation: portrait)");
  var reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  var TYPE_FILM_WEBM = 'video/webm; codecs="av01.0.09M.10, opus"';
  var TYPE_LOOP_WEBM = 'video/webm; codecs="av01.0.05M.10"';
  var TYPE_MP4 = "video/mp4";

  var ICON_MUTED =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>' +
    '<line x1="22" y1="9" x2="16" y2="15"></line>' +
    '<line x1="16" y1="9" x2="22" y2="15"></line>' +
    "</svg>";

  var ICON_SOUND =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>' +
    '<path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>' +
    '<path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>' +
    "</svg>";

  var ICON_PAUSE =
    '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
    '<rect x="6" y="4" width="4" height="16" rx="1"></rect>' +
    '<rect x="14" y="4" width="4" height="16" rx="1"></rect>' +
    "</svg>";

  var ICON_PLAY =
    '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
    '<polygon points="6 4 20 12 6 20 6 4"></polygon>' +
    "</svg>";

  var soundVideos = [];
  var activeLoops = [];

  // One film with sound at a time, however it was unmuted (our buttons or the player's own controls).
  function addSoundVideo(video, sync) {
    soundVideos.push({ video: video, sync: sync });
    ["playing", "volumechange"].forEach(function (name) {
      video.addEventListener(name, function () {
        if (!video.muted && !video.paused) muteOthers(video);
      });
    });
  }

  // The button says what it will do, and that text is its name.
  function showSound(button, video) {
    if (!button) return;
    var on = !video.muted;
    button.setAttribute("data-on", String(on));
    button.innerHTML =
      (on ? ICON_SOUND : ICON_MUTED) + "<span>" + (on ? "Turn sound off" : "Turn sound on") + "</span>";
  }

  // A big play button that goes away must not take the keyboard focus with it.
  function showBigPlay(bigPlay, playing, nextFocus) {
    if (!bigPlay) return;
    if (playing && document.activeElement === bigPlay && nextFocus) nextFocus.focus({ preventScroll: true });
    bigPlay.hidden = playing;
  }

  function muteOthers(activeVideo) {
    soundVideos.forEach(function (entry) {
      if (entry.video !== activeVideo && !entry.video.muted) {
        entry.video.muted = true;
        if (entry.sync) entry.sync();
      }
    });
  }

  function addMediaListener(mql, fn) {
    if (typeof mql.addEventListener === "function") {
      mql.addEventListener("change", fn);
    } else if (typeof mql.addListener === "function") {
      mql.addListener(fn);
    }
  }

  function hasSources(video) {
    return video.querySelectorAll("source").length > 0;
  }

  function clearSources(video) {
    while (video.firstChild) {
      video.removeChild(video.firstChild);
    }
    video.removeAttribute("src");
  }

  function setSources(video, list) {
    clearSources(video);
    list.forEach(function (item) {
      if (!item || !item.src) return;
      var el = document.createElement("source");
      el.src = item.src;
      if (item.type) el.type = item.type;
      video.appendChild(el);
    });
    video.load();
  }

  /* ------------------------------------------------------------------------
     1. Hero Short Film (orientation-aware, mp4 first)
     ------------------------------------------------------------------------ */
  function initHeroFilm() {
    var stage = document.getElementById("hero-stage");
    var video = document.getElementById("hero-video");
    var soundBtn = document.getElementById("hero-sound");
    var playBtn = document.getElementById("hero-play");
    var centerPlay = document.getElementById("hero-center-play");

    if (!stage || !video) return;

    var currentOrientation = null;
    var userPaused = false;

    function syncControls() {
      showSound(soundBtn, video);

      var playing = !video.paused && !video.ended;
      stage.classList.toggle("is-playing", playing);
      if (playing) {
        stage.classList.add("has-started");
      }

      if (playBtn) {
        playBtn.setAttribute("aria-label", playing ? "Pause film" : "Play film");
        playBtn.innerHTML = playing ? ICON_PAUSE : ICON_PLAY;
      }

      showBigPlay(centerPlay, playing, playBtn);
    }

    addSoundVideo(video, syncControls);

    function sourcesFor(isPortrait) {
      return isPortrait
        ? [
            // Phones get the 720x1280 cut (about a third of the size)
            { src: (window.matchMedia("(max-width: 600px)").matches && video.dataset.mp4Phone) || video.dataset.mp4Tall, type: TYPE_MP4 },
            { src: video.dataset.webmTall, type: TYPE_FILM_WEBM },
          ]
        : [
            { src: video.dataset.mp4Wide, type: TYPE_MP4 },
            { src: video.dataset.webmWide, type: TYPE_FILM_WEBM },
          ];
    }

    function loadForOrientation(autoPlay) {
      var isPortrait = portraitQuery.matches;
      var nextKey = isPortrait ? "tall" : "wide";
      if (currentOrientation === nextKey && hasSources(video)) {
        return;
      }

      var wasPlaying = !video.paused && !video.ended;
      var wasMuted = video.muted;
      var resumeTime = currentOrientation ? video.currentTime : 0;

      currentOrientation = nextKey;
      video.poster = isPortrait ? video.dataset.posterTall : video.dataset.posterWide;
      video.width = isPortrait ? 1080 : 1920;
      video.height = isPortrait ? 1920 : 1080;

      // Under prefers-reduced-motion, fetch zero video bytes until play is pressed.
      if (!autoPlay && !wasPlaying) {
        video.preload = "none";
        clearSources(video);
        video.load(); // drop the other orientation's picture, so the new poster shows
        stage.classList.remove("has-started");
        syncControls();
        return;
      }

      video.preload = "auto";
      video.muted = wasMuted;
      setSources(video, sourcesFor(isPortrait));

      if (resumeTime > 0.1) {
        video.addEventListener("loadedmetadata", function restoreTime() {
          video.removeEventListener("loadedmetadata", restoreTime);
          if (isFinite(video.duration) && resumeTime < video.duration) {
            video.currentTime = resumeTime;
          }
        });
      }

      var p = video.play();
      if (p && typeof p.catch === "function") {
        p.catch(function () {
          syncControls();
        });
      }
    }

    function ensureSourceAndPlay(unmute) {
      var isPortrait = portraitQuery.matches;
      var key = isPortrait ? "tall" : "wide";

      if (currentOrientation !== key || !hasSources(video)) {
        currentOrientation = key;
        video.poster = isPortrait ? video.dataset.posterTall : video.dataset.posterWide;
        video.width = isPortrait ? 1080 : 1920;
        video.height = isPortrait ? 1920 : 1080;
        video.preload = "auto";
        setSources(video, sourcesFor(isPortrait));
      }

      if (unmute) {
        muteOthers(video);
        video.muted = false;
      }

      userPaused = false;
      var p = video.play();
      if (p && typeof p.catch === "function") {
        p.catch(function () {
          syncControls();
        });
      }
    }

    if (soundBtn) {
      soundBtn.addEventListener("click", function () {
        if (!hasSources(video)) {
          ensureSourceAndPlay(true);
          syncControls();
          return;
        }
        if (video.muted) {
          muteOthers(video);
          video.muted = false;
          if (video.paused) {
            userPaused = false;
            var p = video.play();
            if (p && typeof p.catch === "function") p.catch(function () {});
          }
        } else {
          video.muted = true;
        }
        syncControls();
      });
    }

    if (playBtn) {
      playBtn.addEventListener("click", function () {
        if (video.paused || video.ended) {
          ensureSourceAndPlay(false);
        } else {
          userPaused = true;
          video.pause();
        }
        syncControls();
      });
    }

    if (centerPlay) {
      centerPlay.addEventListener("click", function () {
        ensureSourceAndPlay(false);
        syncControls();
      });
    }

    video.addEventListener("playing", syncControls);
    video.addEventListener("pause", syncControls);
    video.addEventListener("volumechange", syncControls);

    if ("IntersectionObserver" in window) {
      var heroObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting && !video.paused) {
              video.pause();
            } else if (
              entry.isIntersecting &&
              video.paused &&
              !userPaused &&
              !reducedMotionQuery.matches &&
              hasSources(video)
            ) {
              var p = video.play();
              if (p && typeof p.catch === "function") p.catch(function () {});
            }
          });
        },
        { threshold: 0.08 }
      );
      heroObserver.observe(stage);
    }

    video.muted = true;
    loadForOrientation(!reducedMotionQuery.matches);

    addMediaListener(portraitQuery, function () {
      loadForOrientation(!reducedMotionQuery.matches && !userPaused);
    });

    addMediaListener(reducedMotionQuery, function () {
      if (reducedMotionQuery.matches && !video.paused) {
        video.pause();
        syncControls();
      }
    });
  }

  /* ------------------------------------------------------------------------
     2. Viewport-Only Silent Loops (mp4 first; zero offscreen fetch)
     ------------------------------------------------------------------------ */
  function initFeatureLoops() {
    var frames = document.querySelectorAll(".media-frame[data-loop-webm]");
    if (!frames.length || !("IntersectionObserver" in window)) return;

    function loadAndPlay(frame) {
      var video = frame.querySelector("video.media-loop");
      var toggleBtn = frame.querySelector(".loop-toggle");
      if (!video) return;

      if (!frame._loopState) {
        var state = { video: video, frame: frame, userStopped: false };
        frame._loopState = state;
        activeLoops.push(state);

        video.addEventListener("playing", function () {
          frame.classList.add("is-loop-ready", "is-loop-playing");
          if (toggleBtn) {
            toggleBtn.setAttribute("aria-label", "Pause");
            toggleBtn.dataset.state = "playing";
          }
        });

        video.addEventListener("pause", function () {
          if (toggleBtn && frame.classList.contains("is-loop-ready")) {
            toggleBtn.setAttribute("aria-label", "Play");
            toggleBtn.dataset.state = "paused";
          }
        });

        if (toggleBtn) {
          toggleBtn.addEventListener("click", function () {
            if (video.paused) {
              state.userStopped = false;
              var p = video.play();
              if (p && typeof p.catch === "function") p.catch(function () {});
            } else {
              state.userStopped = true;
              video.pause();
            }
          });
        }
      }

      if (frame._loopState.userStopped || reducedMotionQuery.matches) return;

      if (!hasSources(video)) {
        video.preload = "auto";
        setSources(video, [
          { src: frame.dataset.loopMp4, type: TYPE_MP4 },
          { src: frame.dataset.loopWebm, type: TYPE_LOOP_WEBM },
        ]);
      }

      var p = video.play();
      if (p && typeof p.catch === "function") p.catch(function () {});
    }

    var loopObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          var frame = entry.target;
          if (entry.isIntersecting) {
            if (!reducedMotionQuery.matches) {
              loadAndPlay(frame);
            }
          } else if (frame._loopState && !frame._loopState.video.paused) {
            frame._loopState.video.pause();
          }
        });
      },
      // Strict 0px rootMargin: never fetches loops a phone has not scrolled to.
      { rootMargin: "0px", threshold: 0.12 }
    );

    frames.forEach(function (frame) {
      loopObserver.observe(frame);
    });

    addMediaListener(reducedMotionQuery, function () {
      if (!reducedMotionQuery.matches) return;
      activeLoops.forEach(function (state) {
        if (!state.video.paused) state.video.pause();
        state.frame.classList.remove("is-loop-playing");
      });
    });
  }

  /* ------------------------------------------------------------------------
     3. Dragon Fire Film (1920x1080, sound; mp4 first; strict in-view load)
     ------------------------------------------------------------------------ */
  function initDragonFire() {
    var box = document.getElementById("dragon-fire-box");
    var video = document.getElementById("dragon-fire-video");
    var soundBtn = document.getElementById("dragon-fire-sound");
    var playBtn = document.getElementById("dragon-fire-play");
    var centerPlay = document.getElementById("dragon-fire-center-play");

    if (!box || !video) return;

    var userPaused = false;

    function sync() {
      showSound(soundBtn, video);

      var playing = !video.paused && !video.ended;
      box.classList.toggle("is-playing", playing);
      if (playing) box.classList.add("has-started");

      if (playBtn) {
        playBtn.setAttribute("aria-label", playing ? "Pause dragon fire film" : "Play dragon fire film");
        playBtn.innerHTML = playing ? ICON_PAUSE : ICON_PLAY;
      }

      showBigPlay(centerPlay, playing, playBtn);
    }

    addSoundVideo(video, sync);

    function loadAndPlay(unmute) {
      if (!hasSources(video)) {
        video.preload = "auto";
        setSources(video, [
          { src: video.dataset.mp4, type: TYPE_MP4 },
          { src: video.dataset.webm, type: TYPE_FILM_WEBM },
        ]);
      }
      if (unmute) {
        muteOthers(video);
        video.muted = false;
      }
      userPaused = false;
      var p = video.play();
      if (p && typeof p.catch === "function") {
        p.catch(function () {
          sync();
        });
      }
    }

    if (soundBtn) {
      soundBtn.addEventListener("click", function () {
        if (!hasSources(video)) {
          loadAndPlay(true);
          sync();
          return;
        }
        if (video.muted) {
          muteOthers(video);
          video.muted = false;
          if (video.paused) {
            userPaused = false;
            var p = video.play();
            if (p && typeof p.catch === "function") p.catch(function () {});
          }
        } else {
          video.muted = true;
        }
        sync();
      });
    }

    if (playBtn) {
      playBtn.addEventListener("click", function () {
        if (video.paused || video.ended) {
          loadAndPlay(false);
        } else {
          userPaused = true;
          video.pause();
        }
        sync();
      });
    }

    if (centerPlay) {
      centerPlay.addEventListener("click", function () {
        loadAndPlay(false);
        sync();
      });
    }

    video.addEventListener("playing", sync);
    video.addEventListener("pause", sync);
    video.addEventListener("volumechange", sync);
    video.muted = true;
    sync();

    if ("IntersectionObserver" in window) {
      var obs = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting && !userPaused && !reducedMotionQuery.matches) {
              loadAndPlay(false);
            } else if (!entry.isIntersecting && !video.paused) {
              video.pause();
            }
          });
        },
        { rootMargin: "0px", threshold: 0.2 }
      );
      obs.observe(box);
    }

    addMediaListener(reducedMotionQuery, function () {
      if (reducedMotionQuery.matches && !video.paused) {
        video.pause();
        sync();
      }
    });
  }

  /* ------------------------------------------------------------------------
     4. The Gameplay Video and the Whole Two-Minute Film (load only when Play is pressed)
     ------------------------------------------------------------------------ */
  function initCinema(name) {
    var stage = document.getElementById(name === "full-film" ? "cinema-stage" : name + "-stage");
    var video = document.getElementById(name + "-video");
    var playBtn = document.getElementById(name + "-play");
    var statusEl = document.getElementById(name + "-status");

    if (!stage || !video || !playBtn) return;

    addSoundVideo(video, null);

    video.addEventListener("error", function () {
      if (!video.getAttribute("src")) return;
      video.removeAttribute("src");
      video.load();
      video.controls = false;
      stage.classList.remove("is-playing");
      if (statusEl) statusEl.textContent = "The film could not be loaded. Press play to try again.";
    });

    // Phones and visitors who save data get the smaller file, if there is one.
    function source() {
      var small =
        window.matchMedia("(max-width: 900px)").matches || (navigator.connection && navigator.connection.saveData);
      return (small && video.dataset.mp4Phone) || video.dataset.mp4;
    }

    playBtn.addEventListener("click", function () {
      if (statusEl) statusEl.textContent = "";
      if (!video.getAttribute("src")) {
        video.poster = video.dataset.poster;
        video.preload = "auto";
        video.src = source();
      }

      muteOthers(video);
      video.muted = false;
      video.controls = true;
      stage.classList.add("is-playing");
      video.focus({ preventScroll: true });

      var p = video.play();
      if (p && typeof p.catch === "function") {
        p.catch(function () {});
      }
    });
  }

  /* ------------------------------------------------------------------------
     5. Lightbox for Armor Stills & Stable Window
     ------------------------------------------------------------------------ */
  function initLightbox() {
    var dialog = document.getElementById("lightbox");
    if (!dialog || typeof dialog.showModal !== "function") return;

    var titleEl = document.getElementById("lightbox-title");
    var imgEl = document.getElementById("lightbox-img");
    var capEl = document.getElementById("lightbox-caption");
    var closeBtn = document.getElementById("lightbox-close");
    var lastTrigger = null;

    document.querySelectorAll("a.zoom-trigger").forEach(function (trigger) {
      trigger.addEventListener("click", function (event) {
        if (event.ctrlKey || event.metaKey || event.shiftKey) return;
        event.preventDefault();
        lastTrigger = trigger;
        var src = trigger.getAttribute("href");
        var title = trigger.dataset.zoomTitle || "";
        var caption = trigger.dataset.zoomCaption || "";
        var alt = trigger.dataset.zoomAlt || title;

        if (titleEl) titleEl.textContent = title;
        if (imgEl) {
          imgEl.src = src;
          imgEl.alt = alt;
        }
        if (capEl) {
          capEl.textContent = caption;
          capEl.hidden = !caption;
        }

        dialog.showModal();
      });
    });

    function closeDialog() {
      if (dialog.open) dialog.close();
    }

    if (closeBtn) closeBtn.addEventListener("click", closeDialog);

    dialog.addEventListener("click", function (event) {
      if (event.target === dialog) closeDialog();
    });

    dialog.addEventListener("close", function () {
      if (imgEl) imgEl.removeAttribute("src");
      if (lastTrigger && typeof lastTrigger.focus === "function") {
        lastTrigger.focus();
      }
    });
  }

  /* ------------------------------------------------------------------------
     6. Subtle Scroll Reveal & Active Chapter Highlight
     ------------------------------------------------------------------------ */
  function initScrollEnhancements() {
    if (!("IntersectionObserver" in window)) return;

    if (!reducedMotionQuery.matches) {
      var revealObs = new IntersectionObserver(
        function (entries, observer) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.remove("is-pending");
              observer.unobserve(entry.target);
            }
          });
        },
        { rootMargin: "0px 0px -60px 0px", threshold: 0.02 }
      );
      document.querySelectorAll(".reveal").forEach(function (el) {
        if (el.getBoundingClientRect().top <= window.innerHeight) return;
        el.classList.add("is-pending");
        revealObs.observe(el);
      });
    }

    var links = Array.prototype.slice.call(
      document.querySelectorAll(".chapter-bar__link[href^='#']")
    );
    var map = {};
    links.forEach(function (link) {
      var id = link.getAttribute("href").slice(1);
      var target = document.getElementById(id);
      if (target) map[id] = { link: link, target: target };
    });

    var navObs = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var activeId = entry.target.id;
          links.forEach(function (l) {
            var isMatch = l.getAttribute("href") === "#" + activeId;
            l.classList.toggle("is-active", isMatch);
            if (isMatch) {
              // keep the marked link in sight where the bar scrolls sideways (phones)
              var bar = l.parentNode;
              bar.scrollLeft = l.offsetLeft - bar.offsetLeft - (bar.clientWidth - l.offsetWidth) / 2;
              l.setAttribute("aria-current", "location");
            } else {
              l.removeAttribute("aria-current");
            }
          });
        });
      },
      { rootMargin: "-30% 0px -58% 0px", threshold: 0 }
    );

    Object.keys(map).forEach(function (id) {
      navObs.observe(map[id].target);
    });
  }

  initHeroFilm();
  initFeatureLoops();
  initDragonFire();
  initCinema("gameplay");
  initCinema("taming-film");
  initCinema("full-film");
  initLightbox();
  initScrollEnhancements();
})();
