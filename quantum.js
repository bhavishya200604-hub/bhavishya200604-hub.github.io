// The time-dependent Schroedinger equation in two dimensions, i psi_t = -1/2 (psi_xx + psi_yy) + V psi, with h-bar = mass = 1
// and lengths in cells. It runs in a background thread, so the page stays smooth however slow the computer is.
// The real part R and the imaginary part I are stepped in turn, half a step apart (Visscher 1991). The sum of
// R^2 + I(before) I(after) is then conserved exactly: it is the total probability, and the page shows it as a check.
// The edges soak up what reaches them (they lie outside the picture), and that share is counted as well.
class Particle {
  constructor(vx, vy, kind) {
    const rim = 26, cut = rim - 4, nx = vx + 2 * cut, ny = vy + 2 * cut, n = nx * ny, mid = (ny - 1) / 2;
    Object.assign(this, { vx, vy, nx, ny, rim, cut, kind, mid, dt: .36, k: 1.1, high: .8, slit: 11, gap: 36, thick: kind === "through" ? 3 : 4, wall: cut + Math.round(vx * .38), t: 0, steps: 0, lostLeft: 0, lostRight: 0 });
    // double precision: in single precision the faint front of the wave falls into numbers that processors handle very slowly
    this.R = new Float64Array(n); this.I = new Float64Array(n); this.J = new Float64Array(n); this.screen = new Float64Array(ny);
    this.D = new Float64Array(n).fill(2); this.open = new Float64Array(n).fill(1);   // D = 2 + V
    for (let j = 0; j < ny; j++) for (let i = this.wall; i < this.wall + this.thick; i++) {
      const d = Math.abs(j - mid), hole = kind === "two" ? Math.abs(d - this.gap / 2) <= this.slit / 2 : kind === "one" && d <= this.slit / 2;
      if (kind === "through") this.D[j * nx + i] += this.high; else if (kind !== "free" && !hole) this.open[j * nx + i] = 0;
    }
    // a wave packet that travels to the right
    const x0 = cut + vx * .15, sx = Math.min(16, vx * .072), sy = kind === "two" || kind === "one" ? 24 : 16, w = 1 - Math.cos(this.k); this.x0 = x0; this.sx = sx;
    for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const g = Math.exp(-(((i - x0) / sx) ** 2 + ((j - mid) / sy) ** 2) / 4); if (g < 1e-14) continue;
      const q = j * nx + i, a = this.k * (i - x0); if (!this.open[q]) continue; this.R[q] = g * Math.cos(a); this.I[q] = g * Math.sin(a - w * this.dt / 2);
    }
    this.J.set(this.I); this.half(this.J, this.R, this.dt);   // I half a step earlier, from the scheme itself
    const s = this.sum(); this.whole = s[0] + s[1];
    // the share of the wave that each cell near the edge keeps at every third step
    const e = []; for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const d = Math.min(i, j, nx - 1 - i, ny - 1 - j); if (d <= rim) e.push([j * nx + i, 1 - .3 * ((rim - d) / rim) ** 2, i > this.wall]); }
    this.eq = Int32Array.from(e, v => v[0]); this.ek = Float64Array.from(e, v => v[1]); this.er = Uint8Array.from(e, v => v[2]);
  }
  // a <- a + s H b, with H = -1/2 Laplacian + V
  half(a, b, s) {
    const { nx, ny, D, open } = this, h = .5;
    for (let j = 1; j < ny - 1; j++) for (let q = j * nx + 1, e = q + nx - 2; q < e; q++) a[q] = (a[q] + s * (D[q] * b[q] - h * (b[q - 1] + b[q + 1] + b[q - nx] + b[q + nx]))) * open[q];
  }
  step() {
    const { R, I, J, D, dt, eq, ek, er, screen, nx, ny, open } = this;
    this.half(R, I, dt); J.set(I); this.half(I, R, -dt); this.t += dt;
    if (++this.steps % 3 === 0) {
      // take away what the edge soaks up and count exactly that much; I half a step back follows from the scheme itself
      let a = 0, b = 0;
      for (let n = 0; n < eq.length; n++) { const q = eq[n], k = ek[n], p = R[q] * R[q] + I[q] * J[q]; er[n] ? b += p : a += p; R[q] *= k; I[q] *= k; }
      for (let n = 0; n < eq.length; n++) { const q = eq[n]; J[q] = (I[q] + dt * (D[q] * R[q] - .5 * (R[q - 1] + R[q + 1] + R[q - nx] + R[q + nx]))) * open[q]; const p = R[q] * R[q] + I[q] * J[q]; er[n] ? b -= p : a -= p; }
      this.lostLeft += a; this.lostRight += b;
    }
    for (let j = 0, q = nx - this.rim - 2; j < ny; j++, q += nx) screen[j] += R[q] * R[q] + I[q] * I[q];
  }
  // probability on the left and on the right of the wall
  sum() { const { nx, ny, R, I, J, wall } = this; let a = 0, b = 0; for (let j = 0, q = 0; j < ny; j++) for (let i = 0; i < nx; i++, q++) { const p = R[q] * R[q] + I[q] * J[q]; i > wall ? b += p : a += p; } return [a, b]; }
  shares() { const [a, b] = this.sum(); return [(b + this.lostRight) / this.whole, (a + b + this.lostLeft + this.lostRight) / this.whole]; }
  // brightness: chance of finding the particle; colour: phase of the wave
  draw(d, light) {
    const { vx, vy, nx, cut, R, I, D, open } = this;
    for (let j = 0, o = 0; j < vy; j++) for (let i = 0, q = (j + cut) * nx + cut; i < vx; i++, q++, o += 4) {
      d[o + 3] = 255; if (!open[q]) { d[o] = 214; d[o + 1] = 221; d[o + 2] = 238; continue; }
      const r = R[q], m = I[q], a = Math.sqrt(r * r + m * m), b = light * Math.min(1.25, 1.6 * Math.sqrt(a)), c = a > 1e-9 ? .5 + .5 * r / a : 0, s = a > 1e-9 ? Math.max(0, m / a) : 0, w = D[q] > 2 ? 74 : 0;
      d[o] = 7 + w + b * (18 + 237 * c + 40 * s); d[o + 1] = 9 + w + b * (72 + 50 * c + 70 * s * s); d[o + 2] = 17 + w * 1.25 + b * (255 - 205 * c + 60 * s);
    }
  }
}
const END = 430; let p, id;
if (typeof WorkerGlobalScope !== "undefined") onmessage = ({ data: m }) => {
  if (m.start) { p = new Particle(...m.start); id = m.id; }
  if (!m.buf) return;
  if (m.until) while (p.t < m.until) p.step(); else for (let n = m.steps; n--;) p.step();
  const d = new Uint8ClampedArray(m.buf); if (d.length === p.vx * p.vy * 4) p.draw(d, Math.max(0, Math.min(1, (END - p.t) / 40, .25 + p.t / 20)));
  postMessage({ id, buf: m.buf, screen: p.screen.slice(p.cut, p.cut + p.vy), shares: p.shares(), over: p.t > END }, [m.buf]);
};
