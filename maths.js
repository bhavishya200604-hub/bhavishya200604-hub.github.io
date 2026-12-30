// Five pieces of mathematics that the page computes while you look at it.
// 1. Quantum: a particle that meets a wall. The solver is in quantum.js, in a background thread; this file shows it.
// 2. Functional analysis: the orthogonal projection of a function onto its first N cosine waves in L2.
// 3. The Lebesgue integral: the area under a curve, cut by height.  4. The Fourier transform of three signals.
// 5. Transformations of the plane: a matrix, Joukowski's map with the air flow, and squaring.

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
  for (const f of [quantum, waves, levels, spectrum, space]) try { f($, calm); } catch (e) { console.warn(e); }
}

function quantum($, calm) {
  const cv = $("wave"), x = cv.getContext("2d"), say = {
    two: ["A particle goes through two slits at once", "One quantum particle passes both openings as a wave and interferes with itself. Colour shows the phase of the wave, brightness the chance of finding the particle there. The bars on the right add up what a screen would record: bright and dark stripes."],
    one: ["With one slit, the stripes disappear", "The same particle, the same speed, but only one way through. Nothing is left to interfere with, so the screen records a single broad patch."],
    through: ["A particle passes a wall it cannot climb", "The wall is higher than the energy of the particle. A ball would always bounce back. A quantum wave fades inside the wall but does not reach zero, so a small part comes out on the far side: tunnelling."]
  };
  const work = new Worker("quantum.js?v=7"), LOOK = 235;   // LOOK: a good moment for a still picture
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

// ---- small helpers for the drawn cards
// a sharp canvas that is painted again whenever its size changes
function board(cv, draw) {
  const x = cv.getContext("2d"), paint = () => {
    const r = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    const w = Math.round(W * r), h = Math.round(H * r); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    x.setTransform(w / W, 0, 0, h / H, 0, 0); x.clearRect(0, 0, W, H); x.lineJoin = x.lineCap = "round"; draw(x, W, H);
  };
  new ResizeObserver(paint).observe(cv); return paint;
}
// the visitor draws the samples f; val turns a height on the canvas (0 top, 1 bottom) into a value
function pen(cv, f, val, done) {
  let hand = null; const n = f.length;
  const put = e => {
    const b = cv.getBoundingClientRect(), i = Math.max(0, Math.min(n - 1, Math.floor((e.clientX - b.left) / b.width * n))), v = val((e.clientY - b.top) / b.height);
    const [j, w] = hand || [i, v], s = Math.sign(i - j) || 1; for (let q = j; ; q += s) { f[q] = i === j ? v : w + (v - w) * (q - j) / (i - j); if (q === i) break; }
    hand = [i, v]; done();
  };
  cv.addEventListener("pointerdown", e => { hand = null; cv.setPointerCapture(e.pointerId); put(e); }); cv.addEventListener("pointermove", e => { if (hand) put(e); });
  for (const k of ["pointerup", "pointercancel"]) cv.addEventListener(k, () => hand = null);
}
// the first time a card is seen, its slider moves by itself, unless the visitor was faster
function intro(cv, slide, calm, values, ms, paint) {
  let used = calm; for (const e of [cv, slide]) for (const k of ["pointerdown", "keydown"]) e.addEventListener(k, () => used = true);
  const eye = new IntersectionObserver(e => {
    if (!e[0].isIntersecting) return; eye.disconnect(); let i = 0;
    const next = () => { if (used || i >= values.length) return; slide.value = values[i]; paint(); setTimeout(next, i++ ? ms : 500); }; next();
  }, { threshold: .5 }); eye.observe(cv);
}
const upTo = (a, b, n = b - a) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
const glow = (x, W) => { const g = x.createLinearGradient(0, 0, W, 0); heat.forEach((h, i) => g.addColorStop(i / 4, `rgb(${h})`)); return g; };
const press = (all, one) => all.forEach(o => o.setAttribute("aria-pressed", o === one));

function waves($, calm) {
  const cv = $("curve"), c = new Curve(), slide = $("modes");
  const start = t => t < .3 ? -.55 + 1.2 * t : t < .52 ? .62 : t < .8 ? .62 - 4.2 * (t - .52) : -.2 + .9 * Math.sin(7 * (t - .8));
  c.set(start);
  const paint = board(cv, (x, W, H) => {
    const N = +slide.value, Y = v => H / 2 - v * H * .42, X = i => (i + .5) / c.n * W, best = c.best(N), line = f => { x.beginPath(); for (let i = 0; i < c.n; i++) x[i ? "lineTo" : "moveTo"](X(i), Y(f[i])); };
    x.strokeStyle = "rgba(255,255,255,.1)"; x.lineWidth = 1; x.beginPath(); x.moveTo(0, H / 2); x.lineTo(W, H / 2); x.stroke();
    // what is still missing
    x.fillStyle = "rgba(255,70,90,.26)"; x.beginPath(); for (let i = 0; i < c.n; i++) x.lineTo(X(i), Y(c.f[i])); for (let i = c.n; i--;) x.lineTo(X(i), Y(best[i])); x.fill("evenodd");
    x.strokeStyle = "rgba(255,255,255,.62)"; x.lineWidth = 2; line(c.f); x.stroke();
    x.strokeStyle = glow(x, W); x.lineWidth = 4.5; line(best); x.stroke();
    $("nsay").textContent = N === 1 ? "1 wave" : N + " waves";
  });
  slide.oninput = paint; $("again").onclick = () => { c.set(start); paint(); };
  pen(cv, c.f, v => Math.max(-1.08, Math.min(1.08, (.5 - v) / .42)), () => { c.solve(); paint(); });
  intro(cv, slide, calm, upTo(1, 12), 190, paint);
}

// The Lebesgue integral of f from [0, 1] into [0, 1]. With N levels, the simple function s = floor(N f) / N lies below f by less
// than 1/N everywhere, so its integral, the sum over the levels k of 1/N times the length of the set {f >= k/N}, does too.
export const byHeight = (f, N) => { let s = 0; for (let k = 1; k <= N; k++) { let m = 0; for (const v of f) if (v * N >= k) m++; s += m / f.length / N; } return s; };
export const byColumns = (f, N) => { let s = 0; const n = f.length; for (let k = 0; k < N; k++) { const a = Math.round(k * n / N), b = Math.round((k + 1) * n / N); let m = Infinity; for (let i = a; i < b; i++) m = Math.min(m, f[i]); s += m * (b - a) / n; } return s; };
function levels($, calm) {
  const cv = $("area"), slide = $("slices"), n = 240, f = new Float64Array(n), picks = [...document.querySelectorAll("[data-cut]")]; let cut = "height";
  const start = () => { for (let i = 0; i < n; i++) { const t = (i + .5) / n; f[i] = Math.min(1, .16 + .72 * Math.exp(-(((t - .28) / .12) ** 2)) + .5 * Math.exp(-(((t - .73) / .1) ** 2)) + .05 * Math.sin(19 * t)); } }; start();
  const paint = board(cv, (x, W, H) => {
    const N = +slide.value, base = H - 34, Y = v => base - v * (base - 14), X = i => i / n * W;
    if (cut === "height") {
      for (let k = 1; k <= N; k++) { x.fillStyle = `rgb(${tint((k - .5) / N)})`; const top = Y(k / N), h = Math.max(1, Y((k - 1) / N) - top - 1); for (let i = 0; i < n; i++) if (f[i] * N >= k) { let j = i; while (j < n && f[j] * N >= k) j++; x.fillRect(X(i), top, X(j) - X(i), h); i = j; } }
      // the set on which the curve reaches one of the levels
      const k = Math.max(1, Math.round(N * .4)), y = Y(k / N); let m = 0; x.strokeStyle = "rgba(255,255,255,.6)"; x.lineWidth = 1; x.setLineDash([3, 5]); x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); x.setLineDash([]);
      x.fillStyle = "#fff"; for (let i = 0; i < n; i++) if (f[i] * N >= k) { let j = i; while (j < n && f[j] * N >= k) j++; m += j - i; x.fillRect(X(i) + 1, base + 5, X(j) - X(i) - 2, 5); i = j; }
      x.font = "500 13px Geist,sans-serif"; x.fillText(`width of this level: ${(m / n).toFixed(2)}`, 12, H - 7);
    } else for (let k = 0; k < N; k++) { const a = Math.round(k * n / N), b = Math.round((k + 1) * n / N); let m = 1; for (let i = a; i < b; i++) m = Math.min(m, f[i]); x.fillStyle = `rgb(${tint((k + .5) / N)})`; x.fillRect(X(a), Y(m), Math.max(1, X(b) - X(a) - 1), base - Y(m)); }
    x.strokeStyle = "rgba(255,255,255,.2)"; x.lineWidth = 1; x.beginPath(); x.moveTo(0, base + .5); x.lineTo(W, base + .5); x.stroke();
    x.strokeStyle = "#fff"; x.lineWidth = 2.5; x.beginPath(); for (let i = 0; i < n; i++) x[i ? "lineTo" : "moveTo"]((i + .5) / n * W, Y(f[i])); x.stroke();
    $("ssay").textContent = N + (cut === "height" ? " level" : " column") + (N > 1 ? "s" : "");
    $("asum").textContent = (cut === "height" ? byHeight : byColumns)(f, N).toFixed(3); $("aall").textContent = (f.reduce((a, b) => a + b) / n).toFixed(3);
  });
  slide.oninput = paint; picks.forEach(b => b.onclick = () => { cut = b.dataset.cut; press(picks, b); paint(); });
  pen(cv, f, v => { const H = cv.clientHeight; return Math.max(0, Math.min(1, (H - 34 - v * H) / (H - 48))); }, paint);
  intro(cv, slide, calm, upTo(2, 14), 170, paint);
}

// The Fourier transform F(w) = 1/sqrt(2 pi) times the integral of f(t) exp(-i w t); these signals are even, so F is real
const OM = 9;
export const signals = {
  smooth: s => t => Math.exp(-t * t / (4 * s * s)),
  square: s => t => Math.abs(t) <= 1.6 * s ? 1 : 0,
  notes: s => t => Math.exp(-t * t / (14 * s * s)) * (Math.cos(3 * t) + Math.cos(5 * t)) / 2
};
// s is the width of the signal; at 14.4 s it has died away, and the edge of the square pulse lies between two samples
export function transform(f, s, n = 900, m = 300) {
  const dt = 14.4 * s / n, F = new Float64Array(m + 1), v = new Float64Array(n); for (let i = 0; i < n; i++) v[i] = f((i + .5) * dt);
  for (let k = 0; k <= m; k++) { const w = k / m * OM, c = 2 * Math.cos(w * dt); let a = Math.cos(w * dt / 2), b = a, z = 0; for (let i = 0; i < n; i++) { z += v[i] * a; const q = c * a - b; b = a; a = q; } F[k] = z * 2 * dt / Math.sqrt(2 * Math.PI); }
  return F;
}
function spectrum($, calm) {
  const cv = $("freq"), slide = $("wide"), picks = [...document.querySelectorAll("[data-sig]")]; let kind = "smooth";
  const say = {
    smooth: "Every signal is a sum of pure tones, and the transform finds how much of each. Squeeze the pulse in time and its frequencies spread out: the uncertainty principle of quantum mechanics.",
    square: "Sharp edges need very high tones. The spectrum of a square pulse fades slowly, in ripples that never quite end.",
    notes: "In time, two notes played together look tangled. In frequency they are two clean peaks on each side. Listen too briefly and the peaks merge."
  };
  const paint = board(cv, (x, W, H) => {
    const s = 2 ** (+slide.value / 20), f = signals[kind](s), F = transform(f, s), top = F.reduce((a, b) => Math.max(a, Math.abs(b)), 0), m = F.length - 1, half = H / 2, hi = half * .7;
    $("sigtext").textContent = say[kind]; $("fsay").textContent = "Width " + s.toFixed(1);
    const both = kind === "notes", y1 = both ? half * .56 : half * .9, a1 = both ? half * .4 : hi, y2 = H - half * .24, a2 = half * .54;
    x.strokeStyle = "rgba(255,255,255,.14)"; x.lineWidth = 1; for (const y of [y1, half, y2]) { x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); }
    const n = 480; x.beginPath(); for (let i = 0; i <= n; i++) x.lineTo(i / n * W, y1 - a1 * f((i / n * 2 - 1) * 8)); x.strokeStyle = "#fff"; x.lineWidth = 2.5; x.stroke();
    for (let i = -m; i < m; i++) { const v = F[Math.abs(i)] / top, a = (i + m) / (2 * m) * W; x.fillStyle = `rgba(${tint(Math.abs(i) / m)},.9)`; x.fillRect(a, v > 0 ? y2 - a2 * v : y2, W / (2 * m) + .6, Math.abs(a2 * v)); }
    x.fillStyle = "rgba(255,255,255,.75)"; x.font = "500 13px Geist,sans-serif"; x.fillText("in time", 12, 22); x.fillText("in frequency", 12, half + 20);
  });
  slide.oninput = paint; picks.forEach(b => b.onclick = () => { kind = b.dataset.sig; press(picks, b); paint(); });
  intro(cv, slide, calm, [...upTo(20, -30, 25), ...upTo(-28, 0, 14)], 60, paint);
}

// Maps of the plane, each with a parameter t from 0 (nothing moved) to 1 (the full map)
// Joukowski: the circle with centre C through the point 1 becomes a wing section under z + 1/z. The flow round the circle, with
// the circulation that lets the air leave the sharp edge smoothly (Kutta), is carried along; the speed is divided by |1 - t/z^2|.
export const wing = (() => {
  const C = [-.09, .1], r = Math.hypot(1 - C[0], C[1]), al = .13, G = 2 * r * Math.sin(al + Math.asin(C[1] / r)), ca = Math.cos(al), sa = Math.sin(al);
  // u - iv = e^(-ia) - r^2 e^(ia) / q^2 + i G / q, q measured from the centre
  const speed = (a, b) => { const d = a * a + b * b, i = a / d, j = -b / d, p = i * i - j * j, q = 2 * i * j; return [ca - r * r * (ca * p - sa * q) - G * j, sa + r * r * (ca * q + sa * p) - G * i]; };
  const place = (a, b, t) => { const X = a + C[0], Y = b + C[1], d = X * X + Y * Y, u = X + t * X / d, v = Y - t * Y / d; return [u * ca + v * sa, v * ca - u * sa]; };
  const stretch = (a, b, t) => { const X = a + C[0], Y = b + C[1], d = (X * X + Y * Y) ** 2; return Math.hypot(1 - t * (X * X - Y * Y) / d, 2 * t * X * Y / d); };
  let lines; const trace = () => lines ||= upTo(-2.6, 2.6, 34).map(y => {
    let a = -5.2 * ca - y * sa, b = -5.2 * sa + y * ca; const o = [], h = .05;
    for (let i = 0; i < 260; i++) { const [u, v] = speed(a, b), s = Math.hypot(u, v); o.push([a, b, s]); if (s < 1e-6) break; const [p, q] = speed(a + h / 2 * u / s, b + h / 2 * v / s), w = Math.hypot(p, q); a += h * p / w; b += h * q / w; if (a * a + b * b < r * r * .998) break; }
    return o;
  });
  return { r, C, speed, place, stretch, trace };
})();
function space($, calm) {
  const cv = $("map"), slide = $("far"), picks = [...document.querySelectorAll("[data-map]")], first = () => [[1.4, .3], [.5, 1.1]]; let kind = "linear", M = first(), S = 1, O = [0, 0], held = -1, raf = 0;
  const say = {
    linear: "A matrix moves every point of the plane at once. Drag the two arrows. The square shows how areas change, and the dashed lines keep their direction: the eigenvectors.",
    wing: "Joukowski’s map z + 1/z turns a circle into a wing and carries the air along, so an easy flow solves a hard one. Orange and red air is faster.",
    square: "Squaring every complex number doubles all angles at the centre and opens half a plane into a whole one. Everywhere else, lines that crossed at right angles still do."
  };
  const now = () => { const t = +slide.value / 100; return [[1 + t * (M[0][0] - 1), t * M[0][1]], [t * M[1][0], 1 + t * (M[1][1] - 1)]]; };
  const paint = board(cv, (x, W, H) => {
    const t = +slide.value / 100; S = kind === "wing" ? Math.min(W / 5.6, H / 3.4) : H / 4.6; O = [W / 2, H / 2]; const P = (a, b) => [O[0] + S * a, O[1] - S * b];
    $("mtext").textContent = say[kind]; $("msay").textContent = slide.value + " %"; $("mbox").hidden = kind !== "linear";
    const path = (pts, c, w) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); pts.forEach(p => x.lineTo(...P(...p))); x.stroke(); };
    if (kind === "linear") {
      const [[a, c], [b, d]] = now(), go = (u, v) => [a * u + b * v, c * u + d * v], R = 9, det = a * d - b * c;
      for (let i = -R; i <= R; i++) { path([[i, -R], [i, R]], "rgba(255,255,255,.07)", 1); path([[-R, i], [R, i]], "rgba(255,255,255,.07)", 1); }
      for (let i = -2 * R; i <= 2 * R; i++) { const f = i % 2 ? .4 : .85, q = i / 2; path([go(q, -R), go(q, R)], `rgba(40,150,255,${f})`, i ? 1.2 : 2.4); path([go(-R, q), go(R, q)], `rgba(255,130,56,${f})`, i ? 1.2 : 2.4); }
      const tr = a + d, disc = tr * tr / 4 - det; x.setLineDash([7, 7]);
      if (disc > 1e-6 && t > 0) for (const s of [1, -1]) { const l = tr / 2 + s * Math.sqrt(disc), v = Math.abs(b) > 1e-9 ? [b, l - a] : Math.abs(c) > 1e-9 ? [l - d, c] : s * (a - d) > 0 ? [1, 0] : [0, 1], k = 9 / Math.hypot(...v); path([[-k * v[0], -k * v[1]], [k * v[0], k * v[1]]], "rgba(255,255,255,.75)", 1.6); }
      x.setLineDash([]); x.fillStyle = "rgba(255,255,255,.26)"; x.beginPath(); for (const p of [[0, 0], [1, 0], [1, 1], [0, 1]]) x.lineTo(...P(...go(...p))); x.fill();
      for (const [p, col] of [[[a, c], "#5cc8ff"], [[b, d], "#ffb072"]]) { const e = P(...p), g = Math.atan2(e[1] - O[1], e[0] - O[0]); path([[0, 0], p], "#06070d", 9); path([[0, 0], p], col, 5); x.fillStyle = col; x.strokeStyle = "#06070d"; x.lineWidth = 2; x.beginPath(); x.moveTo(e[0] + 9 * Math.cos(g), e[1] + 9 * Math.sin(g)); for (const s of [2.5, -2.5]) x.lineTo(e[0] + 15 * Math.cos(g + s), e[1] + 15 * Math.sin(g + s)); x.closePath(); x.fill(); x.stroke(); }
      $("mdet").textContent = "× " + Math.abs(det).toFixed(2) + (det < -.005 ? ", flipped over" : "");
    } else if (kind === "wing") {
      x.lineWidth = 2; for (const l of wing.trace()) for (let i = 0; i + 2 < l.length; i += 2) { const p = l[i], q = l[i + 2], m = l[i + 1]; x.strokeStyle = `rgb(${tint((m[2] / Math.max(.05, wing.stretch(m[0], m[1], t)) - .45) / 1.35)})`; x.beginPath(); x.moveTo(...P(...wing.place(p[0], p[1], t))); x.lineTo(...P(...wing.place(q[0], q[1], t))); x.stroke(); }
      x.fillStyle = "#f3f5ff"; x.beginPath(); for (let i = 0; i < 240; i++) x.lineTo(...P(...wing.place(wing.r * Math.cos(i * Math.PI / 120), wing.r * Math.sin(i * Math.PI / 120), t))); x.fill();
    } else {
      const go = (u, v) => { const r = Math.hypot(u, v) ** (1 + t), g = Math.atan2(v, u) * (1 + t); return [r * Math.cos(g), r * Math.sin(g)]; }, L = 1.5;
      for (let i = 0; i <= 10; i++) path(upTo(-L, L, 60).map(v => go(i * .15, v)), `rgba(${tint(.04 + .3 * i / 10)},.95)`, 1.6);
      for (let i = -10; i <= 10; i++) path(upTo(0, L, 40).map(u => go(u, i * .15)), `rgba(${tint(.66 + .3 * Math.abs(i) / 10)},.95)`, 1.6);
    }
  });
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };
  const play = () => { stop(); if (calm) { slide.value = 100; return paint(); } const t0 = performance.now(); const f = () => { const q = Math.min(1, (performance.now() - t0) / 1700); slide.value = Math.round(100 * q * q * (3 - 2 * q)); paint(); raf = q < 1 ? requestAnimationFrame(f) : 0; }; f(); };
  slide.oninput = () => { stop(); paint(); };
  picks.forEach(b => b.onclick = () => { kind = b.dataset.map; press(picks, b); play(); }); $("replay").onclick = () => { M = first(); play(); };
  // drag the arrow heads
  const at = e => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left - O[0]) / S, (O[1] - e.clientY + b.top) / S]; };
  const near = e => { if (kind !== "linear") return -1; const p = at(e), d = now().map(v => Math.hypot(v[0] - p[0], v[1] - p[1]) * S), i = d[0] < d[1] ? 0 : 1; return d[i] < 34 ? i : -1; };
  cv.addEventListener("touchstart", e => { if (near(e.touches[0]) >= 0) e.preventDefault(); }, { passive: false });
  cv.addEventListener("pointerdown", e => { held = near(e); if (held < 0) return; stop(); M = now(); slide.value = 100; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener("pointermove", e => { if (held < 0) { cv.style.cursor = near(e) >= 0 ? "grab" : ""; return; } const lim = [cv.clientWidth / 2 / S - .15, cv.clientHeight / 2 / S - .15]; M[held] = at(e).map((v, i) => Math.max(-lim[i], Math.min(lim[i], v))); paint(); });
  for (const k of ["pointerup", "pointercancel"]) cv.addEventListener(k, () => held = -1);
  const eye = new IntersectionObserver(e => { if (e[0].isIntersecting) { eye.disconnect(); play(); } }, { threshold: .5 }); eye.observe(cv);
}
