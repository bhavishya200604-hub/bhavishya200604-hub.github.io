import { startFlow } from "./flow.js?v=6";
import { startMaths } from "./maths.js?v=6";
const $ = id => document.getElementById(id), calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
const nb = t => t.replace(/(\d) (?=%)/g, "$1\u00a0");
const heat = [[61, 92, 255], [23, 184, 255], [255, 230, 207], [255, 138, 53], [255, 51, 80]];
const tint = x => { x = Math.max(0, Math.min(.9999, x)) * 4; const i = x | 0, f = x - i; return heat[i].map((v, k) => Math.round(v + (heat[i + 1][k] - v) * f)); };

// ---- films: add one line to add a film (file in videos/, still in img/v_NAME.webp)
const films=[
["free_stream","Smoke in a free stream","1:20","About 100,000 particles carried round a cylinder and a stalled aerofoil by the solved flow. The beat of the vortices is within 0.8 % of measurement from Reynolds number 60 to 180, with nothing tuned."],
["every_solver","Every solver in one film","2:22","Turbine blades, a propeller’s wake, burning gas, pressure waves, pumps: scenes from the main solvers in AeroSynapse."],
["engine_air","The air through my turbofan","5:56","The ASF-120 is a 120 kN engine I designed. Its fan and turbine blade rows are solved in 3D, with the software recorded while it works."],
["gravity","Gravity and black holes","1:01","Orbits, colliding worlds and curved space-time, cut to music. The soundtrack contains the calculated waves of two merging black holes at true pitch."],
["solar_system","From the launch pad to the Milky Way","3:26","Rockets climb to orbit, planets travel with a moving Sun, and worlds collide. Paths and impacts are calculated."],
["propeller","A hover propeller starts from rest","1:29","Tip vortices, smoke and the air thrown down by a drone propeller. The 3D wake solver shows the flow; a separate blade model ranks the designs."],
["machines","Gears, pumps and stirrers in liquid","7:54","The flow is solved in time as the parts turn: gear, lobe, vane and centrifugal pumps, a stirrer, a wind rotor and gears splashing in oil."],
["pumps_and_streams","Twenty-one kinds of pump","5:07","Each pump is shaped from the flow and head you ask for. The backflow behind a sudden widening is 4.42 diameters long; the measured value is 4.40."],
["fire_on_body","Fire meets metal","1:48","A flame, a pressure wave and the sound of burning strike a tube. The flame dies about 0.16 mm from the cold metal; the hot gas behind it does the damage."],
["thermoacoustics","Calming a combustor","2:47","Pressure waves can shake a combustor apart. Moving the fuel injectors makes the slowest wave die about twice as fast in this linear model."],
["pinn","Neural networks that obey heat transfer","2:06","How physics-informed networks learn convection and diffusion, where they beat a solver, and where they break down."],
["studio_at_work","AeroSynapse Studio at work","3:33","The software itself, recorded page by page while it computes."]
];
const screen = $("screen"), list = $("flist"); let at = 0;
const show = (i, play) => {
  at = (i + films.length) % films.length; const [f, t, , d] = films[at], still = `img/v_${f}.webp`;
  screen.poster = still; screen.src = `videos/${f}.mp4`; screen.setAttribute("aria-label", t); $("ftitle").textContent = t; $("ftext").textContent = nb(d);
  [...list.children].forEach((b, k) => b.setAttribute("aria-current", k === at));
  const b = list.children[at]; if (play !== undefined) list.scrollTo({ left: b.offsetLeft - list.clientWidth / 2 + b.offsetWidth / 2, behavior: calm ? "auto" : "smooth" });
  if (play) screen.play().catch(() => {});
};
films.forEach(([f, t, len], i) => { const b = document.createElement("button"); b.type = "button"; b.innerHTML = `<span><img loading="lazy" src="img/v_${f}.webp" alt="" width="960" height="540"></span><b>${t}</b><small>${len}${f === "gravity" ? ", with sound" : ""}</small>`; b.onclick = () => { show(i, true); const r = screen.getBoundingClientRect(); if (r.top < 60 || r.bottom > innerHeight) screen.scrollIntoView({ block: "center" }); }; list.append(b); });
show(0); $("back").onclick = () => show(at - 1, true); $("on").onclick = () => show(at + 1, true);
const fromLink = () => { const i = films.findIndex(f => location.hash === "#film-" + f[0]); if (i >= 0) { show(i, false); screen.scrollIntoView({ block: "center" }); } }; addEventListener("hashchange", fromLink); fromLink();

$("tests").innerHTML=[
["Beats the best simple strategy","Higher Sharpe, luck-adjusted above 0.95","0.91 against 0.83; luck-adjusted 0.00",0],
["Return beyond known factors","t of 3 or more","3.13 % a year, t = 1.23",0],
["Honest 80 % ranges","77 to 83 % of outcomes inside","79.5 %",1],
["Forecast shape fits reality","Not rejected at 5 %","p = 0.089",1],
["Works in different markets","3 or more regimes, both halves","3 of 4 regimes, both halves",1],
["Survives double costs","Positive excess return","4.15 % a year",1],
["Largest fall","Within 20 %","15.0 %",1],
["Chance of overfitting","Below 0.2","0.08",1]
].map(r=>r.map(x=>x.replace?nb(x):x)).map(([a,b,c,ok])=>`<tr><td data-l="Test">${a}</td><td data-l="Needed">${b}</td><td data-l="Result">${c}</td><td data-l="Passed"><span class="${ok?"ok":"no"}">${ok?"Yes":"No"}</span></td></tr>`).join("");
// the eight tests as a ring: six passed, two failed
$("ring").innerHTML = Array.from({ length: 8 }, (_, i) => { const a = (i * 45 + 3 - 90) * Math.PI / 180, b = (i * 45 + 42 - 90) * Math.PI / 180, p = q => `${110 + 92 * Math.cos(q)} ${110 + 92 * Math.sin(q)}`; return `<path d="M${p(a)}A92 92 0 0 1 ${p(b)}" fill="none" stroke-width="24" stroke="${i < 6 ? `rgb(${tint(i / 5)})` : "#252b3d"}"/>`; }).join("") + `<text x="110" y="121" text-anchor="middle">6 of 8</text>`;

// ---- projects: field(s), title, dates and tools, text, picture (or big number + words), links
const GH="https://github.com/bhavishya200604-hub/";
const projects=[
["Simulation Design","AeroSynapse Studio","2026 to now. Python, C++, OpenGL","A desktop program to design and analyse aircraft, engines and machines: CAD, 3D flow, finite elements, combustion, optimisation and neural networks in one window. Its solvers are written from the published equations and checked on exact solutions and measurements.","studio",[["Source on GitHub",GH+"-AeroSynapse-Einstein/tree/claude/ecstatic-turing-b9c02v"],["Watch it work","#film-studio_at_work"]]],
["Finance|Machine learning","GTRL-Alpha","November 2026. Python, PyTorch, LightGBM, Stable-Baselines3, DuckDB","Game theory and reinforcement learning for Indian shares: 24,700 lines, 229 tests, 7,003 symbols and a public verdict of “no demonstrated edge”.","g_arch",[["How it works","#gtrl"]]],
["Machine learning|Simulation","Adaptive physics-informed networks and Thermal Lab","June 2026 to now. PyTorch, SciPy, Docker","A 60,000-line study of where neural networks can replace a heat-transfer solver, with 478 tests. The reference solvers were verified first: 68 of 69 convergence checks passed. The network answers a 2D channel query 191 times faster, which pays off after 615 queries.","graetz",[["Thermal Lab on Hugging Face","https://huggingface.co/spaces/Bhavi7shya/Thermal-lab"]]],
["Design|Simulation","ASF-120 turbofan","November to December 2026. AeroSynapse","A 120 kN class turbofan designed and analysed end to end: engine cycle, combustor flow, cooled turbine blades, disk stresses, fan vibration and mounts. A design study that shows its weak points too, such as a bird strike beyond the blade’s yield.","engine",[["Watch the air go through","#film-engine_air"]]],
["Design|Simulation","AeroSynapse Fighter","November 2026. Python, OpenGL, CFD","A geometry kernel, a design editor and a 3D compressible flow solver for fighter-class concepts. Against an F-16-class reference, the best of five families cut take-off weight by 19 % in the model. The 3D solver confirmed an 11 % cruise-drag cut, where the fast model had promised 20 %.","fighter",[]],
["Design","Wing and aircraft shape optimisation","November 2026. CMA-ES, NeuralFoil, XFOIL","Reshaped a NACA 2412 section under 13 constraints and cut its drag by 6.5 % across 311 flow states; XFOIL confirmed 7.0 %. A conceptual airliner study found a layout that burns 38 % less fuel per mission in the model.","airliner",[]],
["Finance|Machine learning","NIFTY-50 forecasting and minimax portfolios","November 2026. LightGBM, SciPy, pandas","Forecasts five-day returns of 47 large Indian shares from 21 years of prices. Its 90 % ranges held 90.0 % of 30,418 unseen outcomes. A portfolio built against the worst case cut the largest fall from 55 % to 42 %.",["90.0 %","of outcomes inside the 90 % range"],[]],
["Finance|Machine learning","Fine-tuned financial research assistant","November 2026. Qwen3.5-2B, QLoRA, llama.cpp","A small language model trained on a 4 GB laptop graphics card to explain GTRL-Alpha’s results. Held-out accuracy rose from 91 % to 93 %, chart reading from 56 % to 100 %, while stock screening fell from 100 % to 78 %. A fact check compares its answers with the tools.","g_assist",[]],
["Finance","Equity dashboard and paper-trading desk","November 2026. Streamlit, FastAPI, Plotly, DuckDB","A 12-page studio for GTRL-Alpha: data upload, live training logs, forecast fan charts, and a paper desk with circuit breakers and a kill switch.","g_forecast",[]],
["Simulation|Design","Fuel placement for a stable combustor","December 2026. Python","Compares moving the fuel injectors, adding resonators and feedback control on one model of an annular combustor, to stop pressure waves from growing.","v_thermoacoustics",[["Watch the film","#film-thermoacoustics"]]],
["Simulation","Solar still model","December 2026. Python, SciPy","An hour-by-hour energy model of four solar stills that turn salt water into drinking water, written as differential equations and checked against exact solutions.","still",[]],
["Design|Machine learning","Lightest safe beam by Bayesian optimisation","October 2026. scikit-learn, SciPy","Finds a minimum-mass steel cantilever under stress, deflection and buckling limits. It came within 0.14 % of the true optimum in 40 evaluations.",["40","evaluations to within 0.14 % of the optimum"],[]],
["Machine learning|Design","Design_AI","January to May 2026. PyTorch, Flask, FastAPI. Team of two, mentor Dr. Sanjeev Goyal","A 48,000-line platform that takes a design through geometry, meshing, flow, structures and optimisation to export, with physics-informed networks and a 3D shape generator.",["10","stages from geometry to export"],[["Repository",GH+"Design_AI"]]],
["Materials|Machine learning","A refractory high-entropy alloy by machine learning","January to May 2025. PyTorch, pymatgen, matminer. Team of four, mentors Prof. Hari Om and Dr. Sanjay Kumar","Screened over a million candidate mixtures for high-temperature use and selected one of molybdenum, tantalum, tungsten and hafnium, with a predicted bulk modulus of 188 GPa. Presented at TAME 2026.",["1M+","candidate alloys screened"],[]],
["Finance","MarketSim","2026 to now. Java","Hundreds of trading agents with four kinds of strategy meet on one order book, each running at the same time as the others.",["4","strategy families on one order book"],[]]
];
// tighter pictures for the cards; a click opens the whole picture
const crop = { studio: "c_studio", fighter: "c_fighter", airliner: "c_airliner", engine: "c_v_engine_air", graetz: "c_graetz", g_assist: "c_g_assist", g_forecast: "c_g_forecast", g_arch: "c_g_arch", v_thermoacoustics: "c_v_thermoacoustics" }, whole = { engine: "v_engine_air" };
const paint = [["#0d1fb8", "#6a2bff", "#ff4a63"], ["#06228f", "#1257ff", "#22c4ff"], ["#8f0f35", "#e0304a", "#ff9a45"], ["#2a119c", "#9a1fc0", "#ff6a4a"], ["#071a66", "#0b4fd0", "#7a5cff"]]; let tin = 0;
const has = (p, f) => p[0].split(/[| ](?=[A-Z])/).includes(f);
$("plist").innerHTML = projects.map(([, t, m, d, pic, links], i) => `<article class="card" style="view-transition-name:card${i}">${Array.isArray(pic) ? `<div class="word" style="${paint[tin++ % 5].map((v, k) => `--k${k + 1}:${v}`).join(";")}"><div class="num">${nb(pic[0])}</div><small>${nb(pic[1])}</small></div>` : `<button class="zoom${/still|thermo/.test(pic) ? " fit" : ""}" type="button" data-big="img/${whole[pic] || pic}.webp" data-say="${t}" aria-label="Enlarge the picture from ${t}"><img loading="lazy" src="img/${crop[pic] || pic}.webp" alt="" width="1280" height="768"></button>`}<div class="text"><h3>${t}</h3><p class="meta">${m}</p><p>${nb(d)}</p>${links.length ? `<div class="links">${links.map(([n, u]) => `<a href="${u}"${u[0] === "#" ? "" : ' target="_blank" rel="noopener"'}>${n}</a>`).join("")}</div>` : ""}</div></article>`).join("");
const cards = [...$("plist").children];
// rows of two wide and three narrow cards in turn, never one card alone
function lay() {
  const on = cards.filter(c => !c.hidden); let n = on.length, i = 0, two = true;
  while (n > 0) { let k = n < 3 ? n : n === 4 ? 2 : two ? 2 : 3; if (n - k === 1) k = k === 2 ? 3 : 2; for (let j = 0; j < k; j++) { const c = on[i++]; c.style.setProperty("--w", Math.min(3, 6 / k)); c.setAttribute("style", c.getAttribute("style").replace(/--w:\s*/, "--w:")); } two = !two; n -= k; }
  cards.forEach(c => c.classList.remove("lone")); if (on.length % 2) on[0].classList.add("lone");
}
["All", "Simulation", "Machine learning", "Finance", "Design", "Materials"].forEach((f, i) => {
  const b = document.createElement("button"); b.type = "button"; b.className = "small"; b.textContent = f; b.setAttribute("aria-pressed", !i);
  b.onclick = () => { const set = () => { [...$("pick").children].forEach(x => x.setAttribute("aria-pressed", x === b)); cards.forEach((c, k) => c.hidden = f !== "All" && !has(projects[k], f)); lay(); }; if (!document.startViewTransition || calm) return set(); const go = document.startViewTransition(set); go.ready.catch(() => {}); go.finished.catch(() => {}); };
  $("pick").append(b);
}); lay();
$("plist").addEventListener("pointermove", e => { const c = e.target.closest(".card"); if (c) { const r = c.getBoundingClientRect(); c.style.setProperty("--x", e.clientX - r.left + "px"); c.style.setProperty("--y", e.clientY - r.top + "px"); } }, { passive: true });

// large pictures
document.addEventListener("click", e => { const z = e.target.closest("[data-big]"); if (z) { $("vimg").src = z.dataset.big; $("vimg").alt = $("vsay").textContent = z.dataset.say; $("view").showModal(); } });
$("view").onclick = e => { if (e.target.id !== "vimg") $("view").close(); };

// opening: the live flow through the name, or a still glow where the graphics chip cannot do it
document.fonts.load("800 100px Archivo", "Bhavishya").catch(() => {}).then(() => {
  const hold = $("hold"), say = on => hold.textContent = on ? "Pause" : "Play", air = startFlow($("air"), $("name"), { still: calm, onstate: say });
  if (!air) { hold.hidden = true; $("airnote").textContent = "Films, projects and resume of a mechanical engineer who computes."; return; }
  window.air = air; $("top").classList.add("live"); say(!calm); hold.onclick = () => air.toggle();
});

// the smoke film in the facts, only while it is on screen
{ const v = $("flow"), b = $("hold2"); let want = !calm; const say = () => b.textContent = v.paused ? "Play" : "Pause"; v.onplay = v.onpause = say; say();
  b.onclick = () => { want = v.paused; want ? v.play() : v.pause(); };
  new IntersectionObserver(e => e[0].isIntersecting && want ? v.play().catch(say) : v.pause()).observe(v); }

// 1,300 tests and 47,548 trials, one dot each
function dots(c, p) {
  const r = Math.min(2, devicePixelRatio || 1), w = c.width = c.clientWidth * r, h = c.height = c.clientHeight * r, x = c.getContext("2d"), n = 1300, s = Math.sqrt(w * h / n), rows = Math.max(1, Math.floor(h / s)), cols = Math.ceil(n / rows), a = w / cols, z = Math.min(a, h / rows) * .3;
  for (let i = 0; i < n; i++) { const u = (i / rows | 0) / cols; x.fillStyle = u <= p ? `rgb(${tint(u)})` : "#20263a"; x.beginPath(); x.arc((i / rows | 0) * a + a / 2, i % rows * h / rows + h / rows / 2, z, 0, 7); x.fill(); }
}
let spots; function cloud(c, p) {
  const w = c.width = c.clientWidth, h = c.height = c.clientHeight, x = c.getContext("2d"), im = x.createImageData(w, h), d = im.data;
  if (!spots) { spots = new Float32Array(47548 * 2); for (let i = 0; i < 47548; i++) { const a = Math.sqrt(-2 * Math.log(1 - Math.random())), b = 6.2832 * Math.random(); spots[2 * i] = a * Math.cos(b); spots[2 * i + 1] = a * Math.sin(b); } }
  for (let i = 0; i < 47548; i++) { const X = w * (.56 + .17 * p * spots[2 * i]) | 0, Y = h * (.44 + .19 * p * spots[2 * i + 1]) | 0; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const k = 4 * (Y * w + X), q = tint(X / w); for (let j = 0; j < 3; j++) d[k + j] = Math.min(255, d[k + j] * .5 + q[j] * .8); d[k + 3] = 255; }
  x.putImageData(im, 0, 0);
}
const ease = t => 1 - (1 - t) ** 4, played = new Set();
function run(ms, f) { if (calm) return f(1); const s = performance.now(); (function go(t) { const p = Math.max(0, Math.min(1, (t - s) / ms)); f(ease(p)); if (p < 1) requestAnimationFrame(go); })(s); }
const seen = new IntersectionObserver(es => es.forEach(({ isIntersecting: on, target: t }) => {
  if (!on || played.has(t)) return; played.add(t);
  if (t.id === "dots") run(1600, p => dots(t, p)); else if (t.id === "cloud") run(1900, p => cloud(t, .02 + .98 * p));
  else { const n = +t.dataset.n, k = t.dataset.n.includes(".") ? 2 : 0; run(1500, p => t.textContent = (n * p).toLocaleString("en-US", { minimumFractionDigits: k, maximumFractionDigits: k }) + t.dataset.end); }
}), { threshold: .3 });
[$("dots"), $("cloud"), ...document.querySelectorAll("[data-n]")].forEach(x => seen.observe(x));
let wait, wide = innerWidth; addEventListener("resize", () => { if (innerWidth === wide) return; wide = innerWidth; clearTimeout(wait); wait = setTimeout(() => { if (played.has($("dots"))) dots($("dots"), 1); if (played.has($("cloud"))) cloud($("cloud"), 1); }, 200); });

startMaths({ calm });

// where the reader is; the small menu closes after a choice
const tabs = [...document.querySelectorAll(".bar nav > a[href^='#']:not(.me)")], parts = tabs.map(a => $(a.hash.slice(1)));
const mark = () => { let k = -1; parts.forEach((p, i) => { if (p.getBoundingClientRect().top < innerHeight * .4) k = i; }); tabs.forEach((a, i) => i === k ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")); };
let due = false; addEventListener("scroll", () => { if (!due) { due = true; requestAnimationFrame(() => { due = false; mark(); }); } }, { passive: true }); mark();
$("sheet").onclick = e => { if (e.target.closest("a")) $("sheet").hidePopover?.(); };
// on paper the numbers and lists are complete whatever has been scrolled
$("paper").onclick = () => print();
