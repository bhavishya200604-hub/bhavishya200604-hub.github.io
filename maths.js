// Two pieces of mathematics that the page computes while you look at it.
// 1. Quantum: a particle that meets a wall. The solver is in quantum.js, in a background thread; this file shows it.
// 2. Functional analysis: the orthogonal projection of a function onto its first N cosine waves in L2.

const heat = [[61, 92, 255], [23, 184, 255], [255, 230, 207], [255, 138, 53], [255, 51, 80]];
const tint = x => { x = Math.max(0, Math.min(.9999, x)) * 4; const i = x | 0, f = x - i; return heat[i].map((v, k) => Math.round(v + (heat[i + 1][k] - v) * f)); };

// f sampled at the middles of n equal parts of [0, 1]; the waves cos(k pi x) are exactly orthogonal on these points
export class Curve {
  constructor(n = 256) { this.n = n; this.f = new Float64Array(n); this.c = new Float64Array(n); }
  set(g) { for (let i = 0; i < this.n; i++) this.f[i] = g((i + .5) / this.n); this.solve(); }
  solve() { const { n, f, c } = this; for (let k = 0; k < n; k++) { let s = 0; for (let i = 0; i < n; i++) s += f[i] * Math.cos(k * Math.PI * (i + .5) / n); c[k] = s * Math.sqrt((k ? 2 : 1) / n); } }
  best(N) { const { n, c } = this, p = new Float64Array(n); for (let k = 0; k < N; k++) { const a = c[k] * Math.sqrt((k ? 2 : 1) / n); for (let i = 0; i < n; i++) p[i] += a * Math.cos(k * Math.PI * (i + .5) / n); } return p; }
}

export function startMaths({ calm }) {
  const $ = id => document.getElementById(id);
  // a browser that cannot run one of them still shows the rest of the page
  for (const f of [quantum, waves]) try { f($, calm); } catch (e) { console.warn(e); }
}

function quantum($, calm) {
  const cv = $("wave"), x = cv.getContext("2d"), say = {
    two: ["A particle goes through two slits at once", "One quantum particle passes both openings as a wave and interferes with itself. Colour shows the phase of the wave, brightness the chance of finding the particle there. The bars on the right add up what a screen would record: bright and dark stripes."],
    one: ["With one slit, the stripes disappear", "The same particle, the same speed, but only one way through. Nothing is left to interfere with, so the screen records a single broad patch."],
    through: ["A particle passes a wall it cannot climb", "The wall is higher than the energy of the particle. A ball would always bounce back. A quantum wave fades inside the wall but does not reach zero, so a small part comes out on the far side: tunnelling."]
  };
  const work = new Worker("quantum.js?v=6"), LOOK = 235;   // LOOK: a good moment for a still picture
  let kind = "two", id = 0, nx, ny, buf, im, seen = false, run = !calm, raf = 0, last = 0, tick = 0, busy = false, size = 0;
  const fresh = () => {
    const r = cv.getBoundingClientRect(); size = r.width; ny = innerWidth < 700 ? 104 : 128; nx = Math.max(140, Math.min(320, Math.round(ny * r.width / Math.max(1, r.height))));
    cv.width = nx; cv.height = ny; im = x.createImageData(nx, ny); buf = new ArrayBuffer(nx * ny * 4); last = 0; tick = 0;
    $("wtitle").textContent = say[kind][0]; $("wtext").textContent = say[kind][1]; work.postMessage({ start: [nx, ny, kind], id: ++id }); busy = false; ask(run ? { steps: 1 } : { until: LOOK });
  };
  const ask = m => { if (busy) return; busy = true; work.postMessage({ ...m, buf }, [buf]); };
  work.onmessage = ({ data: m }) => {
    if (m.id !== id) return; busy = false; buf = m.buf; im.data.set(new Uint8ClampedArray(buf)); x.putImageData(im, 0, 0);
    const top = Math.max(...m.screen, 1e-9), long = nx * .11 * Math.min(1, top / 3);
    m.screen.forEach((q, j) => { const v = q / top; x.fillStyle = `rgba(${tint(.15 + .85 * v)},${.25 + .75 * v})`; x.fillRect(nx - long * v, j, long * v + 1, 1); });
    if (tick++ % 8 === 0 || !run) { $("wpass").textContent = (100 * m.shares[0]).toFixed(1) + " %"; $("wsum").textContent = (100 * m.shares[1]).toFixed(1) + " %"; }
    if (m.over) fresh();
  };
  const frame = now => {
    raf = 0; if (!run || !seen || document.hidden) { last = 0; return; }
    if (!busy) { const s = last ? Math.min(.05, (now - last) / 1000) : 1 / 60; last = now; ask({ steps: Math.max(1, Math.round(62 * s / .36)) }); }
    raf = requestAnimationFrame(frame);
  };
  const go = () => { if (!raf) raf = requestAnimationFrame(frame); }, label = () => $("whold").textContent = run ? "Pause" : "Play";
  label();
  document.querySelectorAll("[data-wave]").forEach(b => b.onclick = () => { kind = b.dataset.wave; document.querySelectorAll("[data-wave]").forEach(o => o.setAttribute("aria-pressed", o === b)); fresh(); go(); });
  $("whold").onclick = () => { run = !run; last = 0; label(); go(); };
  new IntersectionObserver(e => { seen = e[0].isIntersecting; if (seen && !size) fresh(); if (seen) go(); }, { rootMargin: "80px" }).observe(cv);
  document.addEventListener("visibilitychange", go);
  let wait; new ResizeObserver(() => { clearTimeout(wait); wait = setTimeout(() => { if (size && Math.abs(cv.getBoundingClientRect().width - size) > 2) { fresh(); go(); } }, 200); }).observe(cv);
}

function waves($, calm) {
  const cv = $("curve"), x = cv.getContext("2d"), c = new Curve(), slide = $("modes");
  const start = t => t < .3 ? -.55 + 1.2 * t : t < .52 ? .62 : t < .8 ? .62 - 4.2 * (t - .52) : -.2 + .9 * Math.sin(7 * (t - .8));
  c.set(start);
  function paint() {
    const N = +slide.value, r = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight; if (!W) return;
    if (cv.width !== Math.round(W * r)) { cv.width = Math.round(W * r); cv.height = Math.round(H * r); }
    x.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0); x.clearRect(0, 0, W, H);
    const Y = v => H / 2 - v * H * .42, X = i => (i + .5) / c.n * W, best = c.best(N), line = f => { x.beginPath(); for (let i = 0; i < c.n; i++) x[i ? "lineTo" : "moveTo"](X(i), Y(f[i])); };
    x.strokeStyle = "rgba(255,255,255,.1)"; x.lineWidth = 1; x.beginPath(); x.moveTo(0, H / 2); x.lineTo(W, H / 2); x.stroke();
    // what is still missing
    x.fillStyle = "rgba(255,70,90,.26)"; x.beginPath(); for (let i = 0; i < c.n; i++) x.lineTo(X(i), Y(c.f[i])); for (let i = c.n; i--;) x.lineTo(X(i), Y(best[i])); x.fill("evenodd");
    x.lineJoin = "round"; x.strokeStyle = "rgba(255,255,255,.62)"; x.lineWidth = 2; line(c.f); x.stroke();
    const g = x.createLinearGradient(0, 0, W, 0); heat.forEach((h, i) => g.addColorStop(i / 4, `rgb(${h})`)); x.strokeStyle = g; x.lineWidth = 4.5; line(best); x.stroke();
    $("nsay").textContent = N === 1 ? "1 wave" : N + " waves";
  }
  slide.oninput = paint;
  let hand = null;
  const put = e => {
    const b = cv.getBoundingClientRect(), i = Math.max(0, Math.min(c.n - 1, Math.floor((e.clientX - b.left) / b.width * c.n))), v = Math.max(-1.08, Math.min(1.08, (b.height / 2 - (e.clientY - b.top)) / (b.height * .42)));
    const [j, w] = hand || [i, v], s = Math.sign(i - j) || 1; for (let q = j; ; q += s) { c.f[q] = i === j ? v : w + (v - w) * (q - j) / (i - j); if (q === i) break; }
    hand = [i, v]; c.solve(); paint();
  };
  cv.addEventListener("pointerdown", e => { hand = null; cv.setPointerCapture(e.pointerId); put(e); }); cv.addEventListener("pointermove", e => { if (hand) put(e); });
  for (const n of ["pointerup", "pointercancel"]) cv.addEventListener(n, () => hand = null);
  $("again").onclick = () => { c.set(start); paint(); };
  new ResizeObserver(paint).observe(cv);
  // the first time it is seen, add the waves one by one
  let used = calm; slide.addEventListener("pointerdown", () => used = true); cv.addEventListener("pointerdown", () => used = true);
  const eye = new IntersectionObserver(e => { if (!e[0].isIntersecting) return; eye.disconnect(); if (used) return; slide.value = 1; const add = () => { if (used || +slide.value >= 12) return; slide.value = +slide.value + 1; paint(); setTimeout(add, 190); }; paint(); setTimeout(add, 500); }, { threshold: .5 }); eye.observe(cv);
}
