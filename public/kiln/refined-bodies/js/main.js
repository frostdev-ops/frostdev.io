"use strict";
const $ = (selector, root = document) => root.querySelector(selector);
const all = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const portrait = matchMedia("(max-aspect-ratio: 1/1)");
const visible = (element, callback, margin = "0px") => {
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    callback();
  }, { rootMargin: margin });
  observer.observe(element);
};

function select(button) {
  for (const sibling of all("button", button.parentElement)) {
    sibling.setAttribute("aria-pressed", sibling === button);
  }
}
function imageAt(url, alt = "") {
  const image = new Image();
  image.alt = alt;
  image.src = url;
  return image;
}

const subject = {
  'light': [
    ['/kiln/refined-bodies/assets/img/pairs/light-refined-1500.webp', '/kiln/refined-bodies/assets/img/pairs/light-original-1500.webp'],
    ['/kiln/refined-bodies/assets/img/pairs/light-refined-900.webp', '/kiln/refined-bodies/assets/img/pairs/light-original-900.webp'],
  ],
  'him': [
    ['/kiln/refined-bodies/assets/img/pairs/him-refined-1600.webp', '/kiln/refined-bodies/assets/img/pairs/him-original-1600.webp'],
    ['/kiln/refined-bodies/assets/img/pairs/him-refined-1080-tall.webp', '/kiln/refined-bodies/assets/img/pairs/him-original-1080-tall.webp'],
  ],
  'dreads': [
    ['/kiln/refined-bodies/assets/img/pairs/locs-refined.webp', '/kiln/refined-bodies/assets/img/pairs/locs-original.webp'],
  ],
  'eyes': [
    ['/kiln/refined-bodies/assets/img/pairs/eye-detail-refined.webp', '/kiln/refined-bodies/assets/img/pairs/eye-detail-original.webp'],
  ],
  'low-sun': [
    ['/kiln/refined-bodies/assets/img/pairs/low-sun-refined-2560.webp', '/kiln/refined-bodies/assets/img/pairs/low-sun-original-2560.webp'],
    ['/kiln/refined-bodies/assets/img/pairs/low-sun-refined-1080-tall.webp', '/kiln/refined-bodies/assets/img/pairs/low-sun-original-1080-tall.webp'],
  ],
  'hands': [
    ['/kiln/refined-bodies/assets/img/pairs/hands-refined-2560.webp', '/kiln/refined-bodies/assets/img/pairs/hands-original-2560.webp'],
    ['/kiln/refined-bodies/assets/img/pairs/hands-refined-1080-tall.webp', '/kiln/refined-bodies/assets/img/pairs/hands-original-1080-tall.webp'],
  ],
};
const stage = $(".compare");
const range = $("input", stage);
const pictures = $(".pictures");
const message = $(".gallery [role=status]");
let revision = 0;

function divide(value) {
  stage.style.setProperty("--split", value + "%");
  stage.style.setProperty("--left", Math.min(1, Math.max(0, (value - 24) / 8)));
  stage.style.setProperty("--right", Math.min(1, Math.max(0, (76 - value) / 8)));
  range.setAttribute("aria-valuetext", value + "% original, " + (100 - value) + "% refined");
}
range.addEventListener("input", () => divide(range.valueAsNumber));
divide(range.valueAsNumber);

async function showPair(button) {
  const current = ++revision;
  const name = button.dataset.pair;
  const label = button.getAttribute("aria-label");
  const [after, before] = subject[name][portrait.matches && subject[name].length > 1 ? 1 : 0];
  const pair = document.createElement("div");
  pair.className = "pair swap";
  pair.append(imageAt(after, label), imageAt(before));
  try {
    await Promise.all(all("img", pair).map(img => img.decode()));
  } catch {
    if (current === revision) message.textContent = "Couldn’t load " + label + ". Try again.";
    return;
  }
  if (current !== revision) return;
  select(button);
  ear.reset();
  $("#ear-motion").hidden = name !== "low-sun";
  pictures.dataset.subject = name;
  pictures.replaceChildren(pair);
  range.value = 50;
  divide(50);
  message.textContent = label + ". Drag or use the arrow keys to compare.";
}
for (const button of all(".choices button")) {
  button.addEventListener("click", () => showPair(button));
}
portrait.addEventListener("change", () => showPair($('.choices [aria-pressed="true"]')));

let hint;
function stopHint() {
  cancelAnimationFrame(hint);
  divide(range.valueAsNumber);
}
if (!calm.matches) {
  const start = performance.now() + 480;
  function sweep(now) {
    const t = Math.min(1, Math.max(0, (now - start) / 2080));
    const split = 50 + 19 * Math.sin(t * 2 * Math.PI) * Math.sin(t * Math.PI);
    divide(Math.round(split * 10) / 10);
    if (t < 1) hint = requestAnimationFrame(sweep);
  }
  hint = requestAnimationFrame(sweep);
  for (const event of ["focusin", "pointerdown", "keydown"]) {
    $(".hero").addEventListener(event, stopHint, { once: true });
  }
  calm.addEventListener("change", stopHint);
}

const motes = $(".motes");
for (let i = 0; i < 65; i++) {
  const dot = document.createElement("i");
  dot.style.cssText = "left:" + Math.random() * 100 + "%;top:" + (14 + Math.random() * 92) +
    "%;--dx:" + (Math.random() * 105 - 40) + "px;--d:" + (1 + Math.random() * 2) +
    "px;--t:" + (7 + Math.random() * 10) + "s;--start:-" + Math.random() * 16 + "s";
  motes.append(dot);
}
new IntersectionObserver(([entry]) => {
  motes.hidden = !entry.isIntersecting;
}).observe($(".hero"));
for (const copy of all(".copy, .get h2")) {
  visible(copy, () => copy.classList.add("arrive"));
}

const angle = $("#angle");
const dial = $(".dial");
const light = $(".sun-picture");
const smallSun = matchMedia("(max-width: 900px), (max-height: 540px)").matches;
const strips = smallSun ? [
  "/kiln/refined-bodies/assets/img/sun/sun-600-0.webp", "/kiln/refined-bodies/assets/img/sun/sun-600-1.webp", "/kiln/refined-bodies/assets/img/sun/sun-600-2.webp",
  "/kiln/refined-bodies/assets/img/sun/sun-600-3.webp", "/kiln/refined-bodies/assets/img/sun/sun-600-4.webp"
] : [
  "/kiln/refined-bodies/assets/img/sun/sun-1200-0.webp", "/kiln/refined-bodies/assets/img/sun/sun-1200-1.webp", "/kiln/refined-bodies/assets/img/sun/sun-1200-2.webp",
  "/kiln/refined-bodies/assets/img/sun/sun-1200-3.webp", "/kiln/refined-bodies/assets/img/sun/sun-1200-4.webp"
];
const sunFrames = new Map();
const canvas = document.createElement("canvas");
canvas.width = smallSun ? 600 : 1200;
canvas.height = canvas.width * .75;
canvas.setAttribute("aria-hidden", "true");
const context = canvas.getContext("2d", { alpha: false });
function turn() {
  const n = angle.valueAsNumber;
  dial.style.setProperty("--angle", n * 100 / 24 + "%");
  dial.style.setProperty("--turn", n * 6 + "deg");
  angle.setAttribute("aria-valuetext", n === 24 ? "Backlight" : n === 0 ? "Side light" : Math.round(n * 100 / 24) + "% toward backlight");
  const first = Math.floor(n);
  const source = sunFrames.get(Math.floor(first / 5));
  if (!source) return;
  const { width, height } = canvas;
  context.drawImage(source, first % 5 * width, 0, width, height, 0, 0, width, height);
  const second = sunFrames.get(Math.floor((first + 1) / 5));
  if (n > first && second) {
    context.globalAlpha = n - first;
    context.drawImage(second, (first + 1) % 5 * width, 0, width, height, 0, 0, width, height);
    context.globalAlpha = 1;
  }
  if (!canvas.isConnected) light.append(canvas);
}
angle.addEventListener("keydown", event => {
  const direction = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
  if (!direction) return;
  event.preventDefault();
  angle.value = Math.round(angle.valueAsNumber + direction);
  turn();
});
angle.addEventListener("input", turn);
let finger = null;
function moveLight(event) {
  const rect = light.getBoundingClientRect();
  const progress = ((event.clientX - rect.left) / rect.width - .15) / .7;
  angle.value = progress * 24;
  turn();
}
light.addEventListener("pointerdown", event => {
  if (!event.isPrimary || event.button !== 0) return;
  finger = event.pointerId;
  light.setPointerCapture(finger);
  moveLight(event);
});
light.addEventListener("pointermove", event => {
  if (finger === event.pointerId) moveLight(event);
});
light.addEventListener("lostpointercapture", () => { finger = null; });
turn();
visible(light, () => {
  for (const row of [4, 3, 2, 1, 0]) {
    const frame = new Image();
    frame.onload = () => {
      sunFrames.set(row, frame);
      turn();
    };
    frame.src = strips[row];
  }
}, "0px");

for (const button of all(".portraits button")) {
  button.addEventListener("click", () => {
    select(button);
    const name = button.getAttribute("aria-label");
    const img = imageAt(button.dataset.full, name);
    img.className = "arrive";
    $(".portrait img").replaceWith(img);
    $(".face-number").textContent = name.replace("Face", "No.") + " in the character creator";
  });
}

let fitting = 0;
const original = $(".original");
const daylight = $(".daylight");
const models = $(".models");
const fronts = all("img", models).map(image => image.src);
let selectedPreset = $('.presets [aria-pressed="true"]');
async function dress(button, outside = false, showOriginal = false) {
  const id = ++fitting;
  const key = showOriginal ? "original" : button?.dataset.figure || "refined";
  const urls = outside
    ? [showOriginal ? daylight.dataset.before : daylight.dataset.after]
    : fronts.map(url => url.replace(/-[a-z]+\.webp$/, "-" + key + ".webp"));
  const next = urls.map(url => imageAt(url));
  try {
    await Promise.all(next.map(image => image.decode()));
  } catch { return; }
  if (fitting !== id) return;
  selectedPreset = button;
  for (const preset of all("[data-figure]")) {
    preset.setAttribute("aria-pressed", !outside && button === preset);
  }
  daylight?.setAttribute("aria-pressed", outside);
  models.classList.toggle("together", next.length === 1);
  models.replaceChildren(...next);
  original.setAttribute("aria-pressed", showOriginal);
  const preset = outside ? "Refined" : button?.textContent || "Refined";
  $("span", original).textContent = showOriginal ? "Show mod body" : "Show game body";
  models.setAttribute("aria-label", (showOriginal ? "Game bodies" : preset + " figures") + ", front view" + (outside ? " in daylight" : ""));
}
for (const button of all("[data-figure]")) {
  button.addEventListener("click", () => dress(button));
}
const pressed = button => button?.getAttribute("aria-pressed") === "true";
original.addEventListener("click", () => dress(selectedPreset, pressed(daylight), !pressed(original)));
daylight?.addEventListener("click", () => dress(selectedPreset, !pressed(daylight), pressed(original)));

function load(video, mp4, webm, unavailable) {
  video.replaceChildren();
  for (const [url, type] of [[mp4, "video/mp4"], [webm, "video/webm"]]) {
    const source = document.createElement("source");
    source.type = type;
    source.src = url;
    video.append(source);
  }
  const last = video.lastElementChild;
  const failed = () => {
    if (last.parentNode !== video) return;
    video.onerror = null;
    video.replaceChildren();
    video.load();
    unavailable();
  };
  last.onerror = failed;
  video.onerror = failed;
  video.muted = true;
  video.load();
  video.play().catch(error => {
    if (error.name !== "AbortError") failed();
  });
}
function motion(root, target, input, label) {
  const video = $("video", root);
  const toggle = $(".toggle", root);
  const error = $(".media-note", root);
  const screen = document.createElement("canvas");
  screen.setAttribute("aria-hidden", "true");
  const ctx = screen.getContext("2d", { alpha: false });
  let choice, nextFrame;

  function draw() {
    if (!video.videoWidth || video.readyState < 2) return;
    const w = video.videoWidth, h = video.videoHeight / 2;
    const fit = Math.min(w / target.clientWidth, h / target.clientHeight);
    const cw = Math.round(target.clientWidth * fit), ch = Math.round(target.clientHeight * fit);
    if (cw < 1 || ch < 1) return;
    if (screen.width !== cw || screen.height !== ch) {
      screen.width = cw;
      screen.height = ch;
    }
    const x = Math.round((w - cw) * (root.id === "ear-motion" ? .56 : .5));
    const y = Math.round((h - ch) / 2);
    const left = Math.round(cw * input.valueAsNumber / 100);
    if (left) ctx.drawImage(video, x, y, left, ch, 0, 0, left, ch);
    if (left < cw) ctx.drawImage(video, x+left, y+h, cw-left, ch, left, 0, cw-left, ch);
    if (!screen.isConnected) target.append(screen);
  }
  function cancel() {
    if (video.cancelVideoFrameCallback) video.cancelVideoFrameCallback(nextFrame);
    else cancelAnimationFrame(nextFrame);
  }
  function refresh() {
    draw();
    if (!video.paused) {
      nextFrame = video.requestVideoFrameCallback ? video.requestVideoFrameCallback(refresh) : requestAnimationFrame(refresh);
    }
  }
  function status(action) {
    toggle.classList.toggle("playing", action === "Pause");
    toggle.setAttribute("aria-label", action + " " + label);
  }
  function reset() {
    cancel();
    choice = null;
    video.onerror = null;
    if (video.childElementCount) {
      video.pause();
      video.replaceChildren();
      video.load();
    }
    error.hidden = true;
    status("Play");
    screen.remove();
  }
  function play(button) {
    if (button === choice && error.hidden) {
      video.play().catch(failed);
      return;
    }
    reset();
    choice = button;
    if (button !== toggle) {
      select(button);
      for (const img of all("img", target)) img.src = button.dataset.poster;
      target.setAttribute("aria-label", button.textContent + ", original and refined");
    }
    load(video, button.dataset.mp4, button.dataset.webm, failed);
  }
  function failed(reason) {
    if (reason?.name === "AbortError") return;
    cancel();
    screen.remove();
    error.hidden = false;
    status("Retry");
  }
  toggle.addEventListener("click", () => {
    if (!video.paused && error.hidden) video.pause();
    else play(choice || (root.id === "ear-motion" ? toggle : $(".styles button")));
  });
  video.addEventListener("playing", () => {
    cancel();
    status("Pause");
    refresh();
  });
  video.addEventListener("pause", () => {
    cancel();
    status(error.hidden ? "Play" : "Retry");
  });
  input.addEventListener("input", draw);
  new ResizeObserver(draw).observe(target);
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) video.pause();
  }).observe(target);
  return { play, reset };
}

const ear = motion($("#ear-motion"), pictures, range, "changing light");
const hairSplit = $("#hair-split");
const hair = motion($(".reel"), $(".motion-image"), hairSplit, "hair comparison");
function splitHair() {
  const n = hairSplit.valueAsNumber;
  $(".reel").style.setProperty("--split", n + "%");
  hairSplit.setAttribute("aria-valuetext", n + "% original, " + (100 - n) + "% refined");
}
hairSplit.addEventListener("input", splitHair);
splitHair();
$("a.watch")?.addEventListener("click", () => hair.play($(".styles button")));
for (const button of all(".styles button")) {
  button.addEventListener("click", () => hair.play(button));
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) for (const v of all("video")) v.pause();
});

function cinema() {
  const dialog = $("dialog");
  if (!dialog) return;
  const film = $("#film");
  const sound = $("#sound");
  const filmError = $(".media-note", dialog);
  const retry = $("#retry");
  const play = $("#play-film");
  const timing = $(".timing");
  const seek = $("#seek");
  const expand = $("#expand");
  const player = $(".cinema");
  const canExpand = document.fullscreenEnabled || typeof film.webkitEnterFullscreen === "function";
  function clock(seconds) {
    return Math.floor(seconds / 60) + ":" + String(Math.floor(seconds % 60)).padStart(2,"0");
  }
  function progress() {
    if (!(film.duration > 0 && Number.isFinite(film.duration))) return;
    const time = clock(film.currentTime);
    $("#elapsed").textContent = time;
    seek.value = film.currentTime;
    seek.setAttribute("aria-valuetext", time + " of " + clock(film.duration));
    seek.style.setProperty("--played", film.currentTime / film.duration * 100 + "%");
  }
  function transport() {
    play.classList.toggle("playing", !film.paused);
    play.setAttribute("aria-label", film.paused ? "Play film" : "Pause film");
  }
  function togglePlay() {
    if (!retry.hidden) return;
    if (film.paused) film.play().catch(transport);
    else film.pause();
    transport();
  }
  play.addEventListener("click", togglePlay);
  film.addEventListener("click", togglePlay);
  film.addEventListener("play", transport);
  film.addEventListener("pause", transport);
  film.addEventListener("loadedmetadata", () => {
    seek.max = film.duration;
    $("#duration").textContent = clock(film.duration);
    progress();
    timing.hidden = false;
  });
  film.addEventListener("timeupdate", progress);
  seek.addEventListener("input", () => { film.currentTime = seek.valueAsNumber; });
  seek.addEventListener("keydown", event => {
    if (!["ArrowRight","ArrowLeft"].includes(event.key)) return;
    event.preventDefault();
    film.currentTime += event.key === "ArrowRight" ? 5 : -5;
  });
  expand.addEventListener("click", async () => {
    try {
      if (document.fullscreenElement === player) await document.exitFullscreen();
      else if (document.fullscreenEnabled) await player.requestFullscreen();
      else film.webkitEnterFullscreen();
    } catch { expand.hidden = true; }
  });
  document.addEventListener("fullscreenchange", () => {
    const full = document.fullscreenElement === player;
    expand.setAttribute("aria-label", full ? "Exit full screen" : "Enter full screen");
    $("path",expand).setAttribute("d",full
      ? "M9 3v6H3m12-6v6h6m0 6h-6v6m-6 0v-6H3"
      : "M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6");
  });
  function playFilm() {
    const d = film.dataset;
    film.poster = d.poster;
    filmError.hidden = retry.hidden = true;
    play.hidden = sound.hidden = false;
    expand.hidden = !canExpand;
    timing.hidden = true;
    const small = innerWidth < 1000;
    load(film, small ? d.small : d.mp4, small ? d.smallWebm : d.webm, () => {
      timing.hidden = play.hidden = sound.hidden = expand.hidden = true;
      filmError.hidden = retry.hidden = false;
      if (dialog.open && document.activeElement !== $("#close")) retry.focus();
    });
  }
  $(".watch").addEventListener("click", () => {
    for (const video of all("video")) video.pause();
    dialog.showModal();
    playFilm();
  });
  retry.addEventListener("click", () => {
    playFilm();
    sound.focus();
  });
  sound.addEventListener("click", () => {
    if (!film.volume) film.volume = 1;
    film.muted = !film.muted;
  });
  film.addEventListener("volumechange", () => {
    sound.textContent = film.muted || !film.volume ? "Turn sound on" : "Mute";
  });
  $("#close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener("close", () => {
    if (document.fullscreenElement === player) document.exitFullscreen().catch(() => {});
    film.onerror = null;
    film.pause();
    film.muted = true;
    film.replaceChildren();
    film.load();
  });
}
cinema();
