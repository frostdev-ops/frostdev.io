// Paths use the original painting's coordinates. Match object-fit: cover at each breakpoint.
const canvas = document.querySelector('canvas')!;
const scene = canvas.parentElement!;
const painting = document.querySelector<HTMLImageElement>('.mural')!;
const toggle = document.querySelector<HTMLButtonElement>('#motion')!;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const ctx = canvas.getContext('2d');
const source = [1060,320];
const arcs = [
  [790,242, 858,78, 666,-40,'#b5eeff'],
  [972,227, 738,311, 562,147,'#82dfff'],
  [1118,102, 1394,133, 1513,4,'#ffbc5c'],
  [1195,202, 1613,215, 1470,-52,'#ff7638'],
  [1145,346, 1443,161, 1714,102,'#cf9aff']
] as const;
const motes = Array.from({length:140},(_,i) => ({
  path: arcs[i%arcs.length], phase: Math.random(), period: 1.45+Math.random()*2.8,
  dx: Math.random()*56-28, dy: Math.random()*74-37, size: .9+Math.random()*2.1
}));
let playing = !reduced.matches;
let onscreen = true;
let frame = 0, last = 0, age = 0;
function resize() {
  if (!ctx) return;
  const width = scene.clientWidth, height = scene.clientHeight, dpr = Math.min(devicePixelRatio,2);
  canvas.width = width*dpr;
  canvas.height = height*dpr;
  const [left,top] = getComputedStyle(painting).objectPosition.split(' ').map(v => parseFloat(v)/100);
  const scale = Math.max(width/1672,height/941);
  ctx.setTransform(scale*dpr,0,0,scale*dpr,(width-1672*scale)*left*dpr,(height-941*scale)*top*dpr);
  ctx.globalCompositeOperation = 'lighter';
}
function draw(time:number) {
  if (!ctx) return;
  frame = requestAnimationFrame(draw);
  if (time-last < 1000/32) return;
  age += Math.min(60,time-last)/1000;
  last = time;
  ctx.clearRect(0,0,1672,941);
  const pulse = .5+.5*Math.sin(age*2.9);
  const [x,y] = source;
  const glow = ctx.createRadialGradient(x,y,0,x,y,55+pulse*62);
  glow.addColorStop(0,'#b1faffb3');
  glow.addColorStop(.28,'#34d9ff51');
  glow.addColorStop(1,'#00aaff00');
  ctx.globalAlpha = .55+.42*pulse;
  ctx.fillStyle = glow;
  ctx.fillRect(x-120,y-120,240,240);
  for (const m of motes) {
    const t = (age/m.period+m.phase)%1, u = 1-t;
    const [x1,y1,x2,y2,x3,y3,color] = m.path;
    const px = u*u*u*x+3*t*u*u*x1+3*t*t*u*x2+t*t*t*x3 + m.dx*t*2;
    const py = u*u*u*y+3*t*u*u*y1+3*t*t*u*y2+t*t*t*y3 + m.dy*t*2;
    const shine = Math.sin(Math.PI*t)*(.67+.33*Math.sin(age*7+m.phase*35));
    ctx.globalAlpha = shine;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(px,py,m.size,0,Math.PI*2);
    ctx.fill();
    if (shine>.8 && m.size>1.9) {
      const r = (shine-.8)*65;
      ctx.fillRect(px-.75,py-r,1.5,r*2);
      ctx.fillRect(px-r*.65,py-.75,r*1.3,1.5);
    }
  }
  // Slow embers drift up from the cloak at a different depth than the fast spell trails.
  for (let i=0;i<45;i++) {
    const t = (i*.619+age*(.047+.01*(i%6)))%1;
    const bx = 930+(i*71)%754 + 45*Math.cos(t*4+i) - t*93, by=864-554*t;
    ctx.globalAlpha = Math.sin(t*Math.PI)*.84;
    ctx.fillStyle = i%4 ? '#ffac50' : '#ffe3a0';
    ctx.beginPath();
    ctx.ellipse(bx,by,1+i%2,2+i%4,.5,0,2*Math.PI);
    ctx.fill();
  }
}
function sync() {
  cancelAnimationFrame(frame);
  toggle.title = playing ? 'Pause magical effects' : 'Play magical effects';
  toggle.setAttribute('aria-label',toggle.title);
  toggle.querySelector('path')!.setAttribute('d',playing ? 'M8 5v14M16 5v14' : 'M6 4l13 8-13 8Z');
  if (playing && onscreen && !document.hidden) frame = requestAnimationFrame(draw);
  else if (!playing) ctx?.clearRect(0,0,1672,941);
}
if (ctx) {
  toggle.hidden=false;
  toggle.onclick=()=>{ playing=!playing; sync(); };
  new ResizeObserver(resize).observe(scene);
  new IntersectionObserver(([entry])=>{ onscreen=entry.isIntersecting; sync(); }).observe(scene);
  reduced.onchange=()=>{ playing=!reduced.matches; sync(); };
  document.addEventListener('visibilitychange',sync);
  resize();
  sync();
}
export {};
