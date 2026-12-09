'use strict';
(() => {
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const seg = (host, items, cur, onPick) => {
  host.replaceChildren();
  items.forEach(([k, label]) => {
    const b = el('button', null, label); b.type = 'button'; b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', String(k === cur));
    b.addEventListener('click', () => { $$('button', host).forEach(x => x.setAttribute('aria-checked', String(x === b))); onPick(k); });
    host.append(b);
  });
};
const onView = (node, fn, threshold = 0.2) => {
  const o = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { o.disconnect(); fn(); } }, { threshold });
  o.observe(node);
};

/* ---------- theme, nav, reveal ---------- */
const root = document.documentElement;
$('#theme').addEventListener('click', () => {
  const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  root.dataset.theme = dark ? 'light' : 'dark';
  try { localStorage.setItem('dt-theme', root.dataset.theme); } catch (e) { /* storage blocked */ }
});
const nav = $('#nav');
new IntersectionObserver(([e]) => nav.classList.toggle('solid', !e.isIntersecting), { rootMargin: '-60px 0px 0px 0px' }).observe($('#top'));
const navLinks = $$('.nav .links a');
const sectionObs = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (!e.isIntersecting) return;
    navLinks.forEach(a => a.classList.toggle('on', a.getAttribute('href') === `#${e.target.id}`));
  });
}, { rootMargin: '-45% 0px -50% 0px' });
navLinks.forEach(a => { const s = $(a.getAttribute('href')); if (s) sectionObs.observe(s); });
const revealObs = new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('shown'); revealObs.unobserve(e.target); } });
}, { threshold: 0.12 });
$$('.reveal').forEach(n => revealObs.observe(n));

/* ---------- count-up stats ---------- */
$$('.stats').forEach(box => onView(box, () => {
  $$('[data-count]', box).forEach(n => {
    const end = +n.dataset.count;
    if (reduced) { n.textContent = end.toLocaleString('en-US'); return; }
    const t0 = performance.now(), dur = 1300;
    const tick = t => {
      const k = Math.min(1, (t - t0) / dur), v = Math.round(end * (1 - Math.pow(1 - k, 3)));
      n.textContent = v.toLocaleString('en-US');
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}, 0.3));

/* ---------- hero: how a twin is made ---------- */
// The invoice of the paper's Figure 1; field names and values from its frozen plans.
const SCOPES = [
  { k: 'F2', name: 'splice one field', gen: 'FLUX.2-klein', plan: 'A · scripted',
    edits: [['invoice_date', 'date', '05-03-2000', '09-01-2026']], lines: ['date'],
    status: 'Crop the line, rewrite the value in the same style, paste it back. Outside the crop the page is <b>bit-identical</b> to its twin.' },
  { k: 'F3', name: 'splice coupled fields', gen: 'Qwen-Image-Edit', plan: 'B · LLM-written, verified',
    edits: [['line_item_3_rate', 'amount', '40.00', '65.00'], ['line_item_3_amount', 'amount', '40.00', '65.00'],
            ['line_item_7_rate', 'amount', '40.00', '15.00'], ['line_item_7_amount', 'amount', '40.00', '15.00']], lines: ['i3', 'i7'],
    status: 'Four fields changed together: +25.00 on item 3, −25.00 on item 7, so <b>the page still adds up</b>. Reading it no longer exposes the edit.' },
  { k: 'F1', name: 'regenerate the page', gen: 'FLUX.2-klein', plan: 'A · scripted (same plan as F2)',
    edits: [['invoice_date', 'date', '05-03-2000', '09-01-2026']], lines: ['date'], regen: true,
    status: 'The generator redraws the whole page with one value changed: <b>no seam</b>, every pixel differs. Its twin is the original passed through the same resize.' },
];
const DOC = [
  ['hd'], ['bar', 'l'], ['bar', 'm'], ['date', 'Invoice date', '05-03-2000', '09-01-2026'], ['bar', 's'], ['rule'],
  ['bar', 'l'], ['bar', 'm'], ['i3', 'Item 3   rate · amount', '40.00 · 40.00', '65.00 · 65.00'], ['bar', 'l'], ['bar', 'm'], ['bar', 'l'],
  ['i7', 'Item 7   rate · amount', '40.00 · 40.00', '15.00 · 15.00'], ['bar', 'm'], ['rule'], ['bar', 's'], ['bar', 's'],
];
function drawDoc(host, sc, forged) {
  host.replaceChildren(); host.className = 'doc';
  DOC.forEach(([t, a, b, c]) => {
    if (t === 'hd') { const h = el('div', 'hd'); h.append(el('b', null, 'INVOICE'), el('span', 'lbl', 'DocILE · test')); host.append(h); return; }
    if (t === 'rule') { host.append(el('div', 'rule')); return; }
    const ln = el('div', 'ln');
    if (t === 'bar') { ln.append(el('span', `bar ${a}`), el('span')); host.append(ln); return; }
    const isEdit = forged && sc.lines.includes(t);
    ln.dataset.key = t;
    if (isEdit) ln.classList.add('edit');
    ln.append(el('span', 'lbl', a), el('span', 'v', isEdit ? c : b));
    host.append(ln);
  });
  if (forged && sc.regen) host.classList.add('regen');
}
const dots = $('#player-dots');
SCOPES.forEach((s, i) => {
  const d = el('button'); d.type = 'button'; d.setAttribute('role', 'tab'); d.setAttribute('aria-label', `${s.k}: ${s.name}`);
  d.addEventListener('click', () => { stopAuto(); play(i); }); dots.append(d);
});
let cur = 0, auto = !reduced, timers = [];
const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };
const later = (fn, ms) => timers.push(setTimeout(fn, reduced ? 0 : ms));
function play(i) {
  clearTimers(); cur = (i + SCOPES.length) % SCOPES.length; const sc = SCOPES[cur];
  $$('button', dots).forEach((d, j) => d.setAttribute('aria-selected', String(j === cur)));
  $('#player-meta').textContent = `${sc.k} · ${sc.name} · ${sc.gen}`;
  const plan = $('#player-plan'); plan.replaceChildren();
  const head = el('div'); head.append(el('span', 'k', 'frozen plan '), el('span', 'scope', sc.k), el('span', 'k', `  family ${sc.plan}  seed fixed`)); plan.append(head);
  sc.edits.forEach(([key, vt, o, n]) => {
    const r = el('div'); r.append(el('span', 'k', `${key} (${vt})  `), el('span', 'old', o), el('span', 'k', ' → '), el('span', 'new', n)); plan.append(r);
  });
  const real = $('#doc-real'), fake = $('#doc-fake'), lbl = $('#doc-fake-lbl'), status = $('#player-status');
  drawDoc(real, sc, false); drawDoc(fake, sc, false); lbl.textContent = 'forgery'; status.innerHTML = '<span>render the plan…</span>';
  later(() => { drawDoc(fake, sc, true); status.innerHTML = sc.status; }, 1100);
  later(() => {
    $$('.ln', fake).forEach(l => { if (sc.lines.includes(l.dataset.key)) l.classList.add('mark'); });
  }, 2600);
  later(() => {
    fake.classList.add('diff'); if (sc.regen) fake.classList.add('all');
    lbl.textContent = sc.regen ? '|forgery − untouched page|' : '|forgery − twin|  = exact mask';
  }, 4300);
  later(() => {
    fake.classList.remove('diff', 'all'); lbl.textContent = 'forgery';
    status.innerHTML = `${sc.status}<br><span class="ok">OCR reads the planned value ✓ kept</span>`;
  }, 6300);
  if (auto) later(() => play(cur + 1), 9000);
}
function stopAuto() { auto = false; const p = $('#player-pause'); p.textContent = '▶'; p.setAttribute('aria-label', 'Resume autoplay'); }
$('#player-prev').addEventListener('click', () => { stopAuto(); play(cur - 1); });
$('#player-next').addEventListener('click', () => { stopAuto(); play(cur + 1); });
$('#player-pause').addEventListener('click', e => {
  if (auto) stopAuto(); else { auto = true; e.currentTarget.textContent = '❚❚'; e.currentTarget.setAttribute('aria-label', 'Pause autoplay'); play(cur + 1); }
});
play(0);

/* ---------- scope explorer ---------- */
const SCOPE_INFO = [
  { k: 'F2', name: 'Splice one field', fam: 'family A, scripted plan',
    what: 'Crop the target OCR line tightly, ask the generator to rewrite the value in the same style, and paste the crop back.',
    twin: 'the untouched original page', counts: [2462, 8019, 928],
    notes: ['Outside the crop the page is bit-identical to the original, so the mask is exact by construction.', 'A spliced line is small, and its traces are generator-specific: this is where a detector trained on one generator drops on the other.'] },
  { k: 'F3', name: 'Splice coupled fields', fam: 'family B, LLM-written and verified plan',
    what: 'The same splice, for two to four fields whose values must agree: if a line amount changes, the subtotal, tax and total follow.',
    twin: 'the untouched original page', counts: [1948, 6968, 814],
    notes: ['Models a forger who checks the arithmetic and semantics.', 'When the arithmetic still adds up, reading no longer exposes the edit: MLLMs are weakest here in both detection and localization.'] },
  { k: 'F1', name: 'Regenerate the page', fam: 'family A, scripted plan',
    what: 'The generator redraws the whole page with the one value changed.',
    twin: 'the original, resized the same way', counts: [1205, 4449, 521],
    notes: ['There is no seam, and every pixel differs from the original.', 'Zero-shot vision detectors fall below chance here, while MLLMs, which read the page, are strongest.'] },
];
const sTabs = $('#scope-tabs'), sPanel = $('#scope-panel');
SCOPE_INFO.forEach((s, i) => {
  const b = el('button'); b.type = 'button'; b.setAttribute('role', 'tab');
  b.append(el('span', null, `${s.k} · ${s.name}`), el('span', 'count', s.counts[0].toLocaleString('en-US')));
  b.addEventListener('click', () => pickScope(i)); sTabs.append(b);
});
function pickScope(i) {
  const s = SCOPE_INFO[i];
  $$('button', sTabs).forEach((b, j) => b.setAttribute('aria-selected', String(j === i)));
  sPanel.replaceChildren();
  sPanel.append(el('span', 'twin-tag', `twin: ${s.twin}`), el('h3', null, `${s.k} · ${s.name}`), el('p', null, `${s.what} (${s.fam}.)`));
  const c = el('div', 'scope-counts');
  [['DocTwin-Bench', 'both generators'], ['DocTwin-Train', 'train, FLUX.2-klein'], ['DocTwin-Train', 'val., FLUX.2-klein']].forEach(([a, b], j) => {
    const d = el('div'); d.append(el('b', null, s.counts[j].toLocaleString('en-US')), el('span', null, `${a} · ${b}`)); c.append(d);
  });
  const ul = el('ul'); s.notes.forEach(n => ul.append(el('li', null, n)));
  sPanel.append(c, ul);
  sPanel.style.animation = 'none'; void sPanel.offsetWidth; sPanel.style.animation = '';
}
pickScope(0);

/* ---------- one page, every model ---------- */
// Actual outputs on the Figure 1 page: [score, verdict, field picked, correct field].
const ANS = {"real":{"univfd":[0.0013,null],"trufor":[0.288,null],"daf":[0.9151,null],"dtd":[0.9073,null],"adcdnet":[0.9399,null],"qwen25vl7b":[0.85,"yes"],"qwen3vl8b":[0.9,"yes"],"sida":[0.0,"no"],"fakeshield":[0.0,"no"],"textshield":[0.0,"no"],"sonnet5":[0.4,"no"],"opus5":[0.38,"no"],"t1_flux_s0":[0.0039,null],"t3_qwen3vl8b":[0.1,"no"]},"neg":{"univfd":[0.0012,null],"trufor":[0.5722,null],"daf":[0.9734,null],"dtd":[0.9073,null],"adcdnet":[0.9482,null],"qwen25vl7b":[0.85,"yes"],"qwen3vl8b":[0.9,"yes"],"sida":[0.0,"no"],"fakeshield":[0.0,"no"],"textshield":[0.0,"no"],"sonnet5":[0.4,"no"],"opus5":[0.35,"no"],"t1_flux_s0":[0.0004,null],"t3_qwen3vl8b":[0.1,"no"]},"fakes":{"flux2-klein_F2":{"univfd":[0.0014,null],"trufor":[0.2869,null,"A","A"],"daf":[0.9149,null,"A","A"],"dtd":[0.9073,null,"A","A"],"adcdnet":[0.9399,null,"B","A"],"qwen25vl7b":[0.85,"yes","A","A"],"qwen3vl8b":[0.9,"yes","A","A"],"sida":[0.0,"no"],"fakeshield":[0.0,"no"],"textshield":[0.0,"no"],"sonnet5":[0.88,"yes","A","A"],"opus5":[0.93,"yes","A","A"],"t1_flux_s0":[1.0,null,"A","A"],"t3_qwen3vl8b":[0.9,"yes","A","A"]},"flux2-klein_F3":{"univfd":[0.0012,null],"trufor":[0.4072,null,"D","D"],"daf":[0.9138,null,"A","D"],"dtd":[0.9141,null,"D","D"],"adcdnet":[0.9399,null,"D","D"],"qwen25vl7b":[0.85,"yes","B","D"],"qwen3vl8b":[0.9,"yes","B","D"],"sida":[0.0,"no"],"fakeshield":[0.0,"no"],"textshield":[0.0,"no"],"sonnet5":[0.4,"no","B","D"],"opus5":[0.28,"no"],"t1_flux_s0":[1.0,null,"D","D"],"t3_qwen3vl8b":[0.9,"yes","D","D"]},"flux2-klein_F1":{"univfd":[0.001,null],"trufor":[0.437,null],"daf":[0.9649,null],"dtd":[0.6895,null],"adcdnet":[0.9525,null],"qwen25vl7b":[0.85,"yes"],"qwen3vl8b":[0.9,"yes"],"sida":[0.0,"no"],"fakeshield":[1.0,"yes"],"textshield":[0.0,"no"],"sonnet5":[0.86,"yes"],"opus5":[0.76,"yes"],"t1_flux_s0":[0.9995,null],"t3_qwen3vl8b":[0.9,"yes"]},"qwen-image-edit_F2":{"univfd":[0.0013,null],"trufor":[0.2772,null,"A","A"],"daf":[0.9148,null,"A","A"],"dtd":[0.9073,null,"A","A"],"adcdnet":[0.9552,null,"A","A"],"qwen25vl7b":[0.85,"yes","A","A"],"qwen3vl8b":[0.9,"yes","A","A"],"sida":[0.0,"no"],"fakeshield":[0.0,"no"],"textshield":[0.0,"no"],"sonnet5":[0.88,"yes","A","A"],"opus5":[0.93,"yes","A","A"],"t1_flux_s0":[0.0145,null,"A","A"],"t3_qwen3vl8b":[0.9,"yes","A","A"]},"qwen-image-edit_F3":{"univfd":[0.0012,null],"trufor":[0.4408,null,"D","D"],"daf":[0.9133,null,"D","D"],"dtd":[0.9073,null,"D","D"],"adcdnet":[0.9544,null,"C","D"],"qwen25vl7b":[0.85,"yes","B","D"],"qwen3vl8b":[0.9,"yes","B","D"],"sida":[0.0,"no"],"fakeshield":[0.0,"no"],"textshield":[0.0,"no"],"sonnet5":[0.4,"no","B","D"],"opus5":[0.38,"no"],"t1_flux_s0":[0.0052,null,"D","D"],"t3_qwen3vl8b":[0.9,"yes","D","D"]},"qwen-image-edit_F1":{"univfd":[0.0007,null],"trufor":[0.5782,null],"daf":[0.9495,null],"dtd":[0.9023,null],"adcdnet":[0.9492,null],"qwen25vl7b":[0.85,"yes"],"qwen3vl8b":[0.9,"yes"],"sida":[0.0,"no"],"fakeshield":[1.0,"yes"],"textshield":[0.0,"no"],"sonnet5":[0.68,"yes"],"opus5":[0.88,"yes"],"t1_flux_s0":[0.9932,null],"t3_qwen3vl8b":[0.9,"yes"]}}};
const MODELS = [
  ['grp', 'Vision detectors (zero-shot)'],
  ['univfd', 'UnivFD', 'det'], ['trufor', 'TruFor', 'both'], ['daf', 'DAF', 'both'], ['dtd', 'DTD', 'loc'], ['adcdnet', 'ADCD-Net', 'loc'],
  ['grp', 'Open MLLMs (zero-shot)'],
  ['qwen25vl7b', 'Qwen2.5-VL-7B', 'both'], ['qwen3vl8b', 'Qwen3-VL-8B', 'both'], ['sida', 'SIDA-7B', 'cls'], ['fakeshield', 'FakeShield', 'cls'], ['textshield', 'TextShield-R1', 'cls'],
  ['grp', 'API MLLMs (zero-shot)'],
  ['sonnet5', 'Claude Sonnet 5', 'both'], ['opus5', 'Claude Opus 5', 'both'],
  ['grp', 'Trained on DocTwin-Train (FLUX.2-klein only)'],
  ['t3_qwen3vl8b', 'Qwen3-VL-8B + DocTwin', 'both', true], ['t1_flux_s0', 'DocTwin-Det', 'both', true],
];
const GENS = [['flux2-klein', 'FLUX.2-klein'], ['qwen-image-edit', 'Qwen-Image-Edit']];
const ASK_SCOPES = [['F2', 'F2 one field'], ['F3', 'F3 coupled fields'], ['F1', 'F1 regenerated']];
let askGen = 'flux2-klein', askScope = 'F2';
const fmt = (v, d = 3) => v.toFixed(d).replace(/^0/, '');
function renderAsk() {
  const key = `${askGen}_${askScope}`, f = ANS.fakes[key], tw = askScope === 'F1' ? ANS.neg : ANS.real;
  const sc = SCOPES.find(s => s.k === askScope);
  const e = $('#ask-edit'); e.replaceChildren();
  e.append(document.createTextNode(`${GENS.find(g => g[0] === askGen)[1]} · ${askScope} · twin: ${askScope === 'F1' ? 'the resized original' : 'the untouched original'} · `));
  sc.edits.forEach(([k, , o, n], i) => {
    if (i) e.append(document.createTextNode(', '));
    e.append(document.createTextNode(`${k} `), el('span', 'old', o), document.createTextNode(' → '), el('span', 'new', n));
  });
  const rows = $('#ask-rows'); rows.replaceChildren();
  const moves = [];
  MODELS.forEach(m => {
    if (m[0] === 'grp') { rows.append(el('div', 'arow grp', m[1])); return; }
    const [id, name, kind, trained] = m;
    const r = el('div', `arow${trained ? ' trained' : ''}`);
    const nm = el('div', 'nm', name);
    if (id === 't1_flux_s0') nm.append(el('div', 'pnum', 'seed 0'));
    const pairCell = el('div'); const pair = el('div', 'pair'); pairCell.append(pair);
    let res;
    if (kind === 'loc') {
      pair.append(el('span', 'na', 'no detection head'));
      res = el('span', 'res t', '—');
    } else {
      const a = tw[id][0], b = f[id][0];
      const ln = el('span', 'ln'), t = el('span', 'tw'), k = el('span', 'fk');
      t.title = `twin ${a}`; k.title = `forgery ${b}`;
      pair.append(ln, t, k);
      moves.push([t, k, ln, a, b]);
      const d = fmt(a) === fmt(b) && a !== b ? 4 : 3;
      const lab = kind === 'cls'
        ? `twin “${tw[id][1]}” → forgery “${f[id][1]}”`
        : `twin ${fmt(a, d)} → forgery ${fmt(b, d)}${f[id][1] ? `  (“${f[id][1]}”)` : ''}`;
      pairCell.append(el('div', 'pnum', lab));
      res = b > a ? el('span', 'res y', '✓ above') : b === a ? el('span', 'res t', '= tie') : el('span', 'res n', '✗ below');
    }
    let loc;
    const x = f[id];
    if (askScope === 'F1' || kind === 'det' || x.length < 4) loc = el('span', 'res t', '—');
    else loc = x[2] === x[3] ? el('span', 'res y', `✓ ${x[2]}`) : el('span', 'res n', `✗ ${x[2]} (was ${x[3]})`);
    r.append(nm, pairCell, res, loc); rows.append(r);
  });
  const place = () => moves.forEach(([t, k, ln, a, b]) => {
    const pa = 4 + a * 92, pb = 4 + b * 92;
    t.style.left = `${pa}%`; k.style.left = `${pb}%`;
    ln.style.left = `${Math.min(pa, pb)}%`; ln.style.width = `${Math.abs(pb - pa)}%`;
  });
  moves.forEach(([t, k, ln]) => { t.style.left = '4%'; k.style.left = '4%'; ln.style.left = '4%'; ln.style.width = '0'; });
  requestAnimationFrame(() => requestAnimationFrame(place));
}
seg($('#ask-gen'), GENS, askGen, k => { askGen = k; renderAsk(); });
seg($('#ask-scope'), ASK_SCOPES, askScope, k => { askScope = k; renderAsk(); });
onView($('#ask'), renderAsk, 0.1);

/* ---------- main results chart ---------- */
// Table: main results on DocTwin-Bench. null = not applicable.
const RES = [
  ['UnivFD', 'vision', .443, .501, .506, .483, null, null, null],
  ['TruFor', 'vision', .287, .586, .615, .496, null, null, 80.2],
  ['DAF', 'vision', .564, .580, .584, .576, null, null, 50.5],
  ['DTD', 'vision', null, null, null, null, null, null, 54.0],
  ['ADCD-Net', 'vision', null, null, null, null, null, null, 54.1],
  ['Qwen2.5-VL-7B', 'mllm', .500, .504, .505, .503, .501, .460, 39.3],
  ['Qwen3-VL-8B', 'mllm', .534, .516, .510, .520, .520, .165, 41.4],
  ['SIDA-7B', 'mllm', .477, .506, .509, .498, .499, .006, 0.1],
  ['FakeShield', 'mllm', .496, .501, .505, .500, .500, .207, 4.2],
  ['TextShield-R1', 'mllm', .522, .514, .522, .519, .519, .197, 2.1],
  ['Claude Sonnet 5', 'api', .675, .598, .540, .605, .583, .163, 61.0],
  ['Claude Opus 5', 'api', .832, .787, .687, .769, .700, .326, 68.4],
  ['Qwen3-VL-8B + DocTwin', 'trained', .652, .692, .640, .661, .661, .104, 75.3],
  ['DocTwin-Det*', 'trained', .978, .806, .835, .873, .813, .061, 80.4],
];
const LOC = { 'TruFor': [80.9, 79.3], 'DAF': [54.9, 45.0], 'DTD': [55.5, 52.1], 'ADCD-Net': [56.9, 50.5], 'Qwen2.5-VL-7B': [42.0, 35.7], 'Qwen3-VL-8B': [44.5, 37.5], 'SIDA-7B': [0.0, 0.3], 'FakeShield': [4.4, 3.9], 'TextShield-R1': [2.6, 1.5], 'Claude Sonnet 5': [67.2, 52.8], 'Claude Opus 5': [81.5, 49.9], 'Qwen3-VL-8B + DocTwin': [87.3, 60.1], 'DocTwin-Det*': [83.0, 77.0] };
const METRICS = [
  ['avg', 'Avg AUC', 5, 1, 0.5, 'Detection AUC averaged over the six scope × generator cells; each forgery ranked against its own twin. Dashed line: chance.'],
  ['f1', 'F1 AUC', 2, 1, 0.5, 'Regenerated pages. Zero-shot vision detectors fall below chance; MLLMs are strongest here.'],
  ['f2', 'F2 AUC', 3, 1, 0.5, 'One spliced field.'],
  ['f3', 'F3 AUC', 4, 1, 0.5, 'Coupled fields whose values still agree: MLLMs are weakest here.'],
  ['loc', 'Localization', 8, 100, 25, 'Choose the edited field among four (%). Dashed line: chance (25%). DTD and ADCD-Net are read on localization only.'],
  ['far', 'False alarms', 7, 1, null, 'Share of genuine pages flagged at the model\'s own decision (lower is better). Only models that decide.'],
];
const FAM = [['vision', 'vision detectors'], ['mllm', 'open MLLMs'], ['api', 'API MLLMs'], ['trained', 'trained on DocTwin-Train']];
let metric = 'avg';
const lg = $('#chart-legend');
FAM.forEach(([k, t]) => { const s = el('span'); s.append(el('i', `sw ${k}`), document.createTextNode(t)); lg.append(s); });
function renderChart() {
  const [, label, col, max, chance, note] = METRICS.find(m => m[0] === metric);
  $('#metric-note').textContent = note;
  let rows = RES.map((r, i) => ({ r, i, v: r[col] }));
  if ($('#sort').value === 'metric') rows.sort((a, b) => (b.v ?? -1) - (a.v ?? -1) || a.i - b.i);
  if (metric === 'far' && $('#sort').value === 'metric') rows.sort((a, b) => (a.v ?? 9) - (b.v ?? 9) || a.i - b.i);
  const chart = $('#chart'); chart.replaceChildren(); const fills = [];
  rows.forEach(({ r, v }) => {
    const row = el('div', 'row');
    const nm = el('div', 'name', r[0]); nm.append(el('small', null, FAM.find(f => f[0] === r[1])[1]));
    const track = el('div', 'track'); const val = el('div', 'val');
    if (v == null) {
      track.append(el('span', 'none', metric === 'loc' ? 'detection only' : metric === 'far' ? 'gives no own decision' : 'localization only'));
      val.textContent = '–';
    } else {
      const f = el('span', `rate ${r[1]}`); track.append(f); fills.push([f, `${(v / max) * 100}%`]);
      if (chance != null) { const c = el('i', 'chance'); c.style.left = `${(chance / max) * 100}%`; track.append(c); }
      const shown = max === 100 ? `${v.toFixed(1)}%` : metric === 'far' ? `${(v * 100).toFixed(1)}%` : v.toFixed(3).replace(/^0/, '');
      val.append(el('b', null, shown));
      if (metric === 'loc' && LOC[r[0]]) val.append(document.createTextNode(`F2 ${LOC[r[0]][0].toFixed(1)} · F3 ${LOC[r[0]][1].toFixed(1)}`));
    }
    row.title = `${r[0]}: ${label}`;
    row.append(nm, track, val); chart.append(row);
  });
  requestAnimationFrame(() => requestAnimationFrame(() => fills.forEach(([f, w]) => { f.style.width = w; })));
}
seg($('#metric'), METRICS.map(m => [m[0], m[1]]), metric, k => { metric = k; renderChart(); });
$('#sort').addEventListener('change', renderChart);
onView($('#chart'), renderChart);

const tbl = $('#main-table');
const th = el('thead'); const hr = el('tr');
['Model', 'F1', 'F2', 'F3', 'Avg AUC', 'BA', 'FAR', 'Loc. F2', 'Loc. F3', 'Loc. all'].forEach(h => hr.append(el('th', null, h)));
th.append(hr); const tb = el('tbody');
let lastFam = null;
RES.forEach(r => {
  if (r[1] !== lastFam) { lastFam = r[1]; const g = el('tr'); const td = el('td', 'grp', FAM.find(f => f[0] === r[1])[1]); td.colSpan = 10; g.append(td); tb.append(g); }
  const tr = el('tr'); tr.append(el('td', null, r[0]));
  const d = v => v == null ? '–' : v.toFixed(3).replace(/^0/, '');
  [r[2], r[3], r[4], r[5], r[6], r[7]].forEach(v => tr.append(el('td', null, d(v))));
  const l = LOC[r[0]];
  [l ? l[0].toFixed(1) : '–', l ? l[1].toFixed(1) : '–', r[8] == null ? '–' : r[8].toFixed(1)].forEach(v => tr.append(el('td', null, v)));
  tb.append(tr);
});
tbl.append(th, tb);

/* ---------- generator gap ---------- */
// Both trained models saw only FLUX.2-klein. Numbers from the paper's text.
const GAP = [
  ['DocTwin-Det', 'detection AUC, regenerated page (F1)', '0.97–0.99', '0.97', true, false],
  ['DocTwin-Det', 'detection AUC, one spliced field (F2)', '0.97–0.99', '0.65', true, true],
  ['DocTwin-Det', 'detection AUC, coupled fields (F3)', '0.97–0.99', '0.68', true, true],
  ['DocTwin-Det', 'localization', '95.2%', '65.4%', true, true],
  ['TruFor (zero-shot)', 'localization', '80.6%', '79.8%', false, false],
  ['Qwen3-VL-8B + DocTwin', 'localization', '75.7%', '75.0%', true, false],
];
let gapGen = 'seen';
function renderGap() {
  const g = $('#gap-grid'); g.replaceChildren();
  GAP.forEach(([who, what, seen, held, trained, drops]) => {
    const c = el('div', `gcard${trained ? ' ours' : ''}`);
    c.append(el('h4', null, who), el('div', 'mini', what));
    const big = el('span', `big${gapGen === 'held' && drops ? ' drop' : ''}`, gapGen === 'seen' ? seen : held);
    const line = el('div'); line.append(big);
    if (gapGen === 'held') line.append(el('span', 'delta', `seen: ${seen}`));
    c.append(line); g.append(c);
  });
  $('#gap-note').textContent = gapGen === 'seen'
    ? 'FLUX.2-klein is the generator of DocTwin-Train. On it, DocTwin-Det is near ceiling in every scope.'
    : 'Same plans, same pages, only the generator changed. DocTwin-Det keeps its detection on regenerated pages but loses about 0.3 AUC on spliced fields and 30 points of localization; TruFor and the fine-tuned MLLM are the same on both generators. Regeneration seems to leave traces both generators share; a spliced line is small, and its traces are generator-specific.';
}
seg($('#gap-gen'), [['seen', 'FLUX.2-klein (seen)'], ['held', 'Qwen-Image-Edit (held out)']], gapGen, k => { gapGen = k; renderGap(); });
renderGap();

/* ---------- cross-dataset ---------- */
const XF = [
  { k: 'aif', name: 'AIForge-Doc-train', sub: '1,864 forgeries', v: [.555, .928, 37.4],
    say: 'Trained on AIForge-Doc, the detector is at chance on DocTwin-Bench (0.555), in every cell, including single spliced fields like its own training edits, and finds the edited field on only 37.4% of items.' },
  { k: 'dt', name: 'DocTwin-Train', sub: '1,864 forgeries', v: [.816, .672, 67.1],
    say: 'Trained on DocTwin, it reaches 0.672 on AIForge-Doc, whose generators, edit style and genuine pages it never saw.' },
  { k: 'mix', name: 'half and half', sub: '1,864 forgeries', v: [.768, .891, 60.8],
    say: 'Half of each: strong on AIForge-Doc and well above chance on DocTwin-Bench.' },
];
const xf = $('#xfer');
const pick = el('div', 'xfer-pick'); pick.setAttribute('role', 'radiogroup'); pick.setAttribute('aria-label', 'Training data');
const bars = el('div', 'xbars'); const say = el('p', 'xfer-say');
const BARS = [['DocTwin-Bench', 'detection AUC', 1], ['AIForge-Doc', 'detection AUC', 1], ['DocTwin-Bench', 'localization (%)', 100]];
const fillsX = BARS.map(([a, b]) => {
  const r = el('div', 'xbar'); const n = el('div'); n.append(document.createTextNode(a), el('span', 'tag2', b));
  const t = el('div', 'track'); const f = el('span', 'rate trained'); t.append(f); const v = el('b');
  r.append(n, t, v); bars.append(r); return [f, v];
});
function pickX(i) {
  const x = XF[i];
  $$('button', pick).forEach((b, j) => b.setAttribute('aria-checked', String(j === i)));
  fillsX.forEach(([f, v], j) => {
    const val = x.v[j], max = BARS[j][2];
    f.style.width = `${(val / max) * 100}%`;
    v.textContent = max === 100 ? `${val.toFixed(1)}` : val.toFixed(3).replace(/^0/, '');
  });
  say.textContent = x.say;
}
XF.forEach((x, i) => {
  const b = el('button'); b.type = 'button'; b.setAttribute('role', 'radio');
  b.append(document.createTextNode(x.name), el('small', null, x.sub));
  b.addEventListener('click', () => pickX(i)); pick.append(b);
});
xf.append(pick, bars, say);
onView(xf, () => pickX(0));

/* ---------- copy citation ---------- */
$('#copy').addEventListener('click', async e => {
  const btn = e.currentTarget;
  try { await navigator.clipboard.writeText($('#bib-text').textContent); btn.textContent = 'Copied ✓'; }
  catch { const r = document.createRange(); r.selectNodeContents($('#bib-text')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); btn.textContent = 'Press ⌘C'; }
  setTimeout(() => { btn.textContent = 'Copy'; }, 2000);
});
})();
