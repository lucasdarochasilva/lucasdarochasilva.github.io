// Planta do Ano 2027 · ferramenta de planejamento anual
// Conceitos (mantidos em inglês, como nos livros):
//   The ONE Thing: Focusing Question, Goal Setting to the Now, time blocking
//   The 12 Week Year: 12-week goals, tactics, lead/lag indicators, weekly score (85%), Week 13
//   Atomic Habits: identity, votes, Habits Scorecard, never miss twice, Integrity Report, Annual Review
//   Tiny Habits: B=MAP, recipes (anchor, tiny behavior, celebration), Shine, Swarm of Behaviors, Focus Map
// Dados só em localStorage (chave KEY). Exportar/importar em JSON.
(() => {
'use strict';
const KEY = 'plantaano2027_v1';
const START = new Date(2027, 0, 4); // 1ª segunda-feira de 2027; 52 semanas até 2 jan 2028
const DAY = 864e5;
const AREAS = [['esp','Espiritual'],['sau','Saúde'],['rel','Relações'],['pes','Pessoal e lazer'],['car','Carreira e estudos'],['fin','Finanças'],['com','Comunidade']];
const CELEBS = ['Dizer “Yes!” com um soco no ar','Sorrir e pensar: mandei bem','Polegar para cima','Cantarolar um trecho animado','Respirar fundo e sentir o feito','Imaginar aplausos','Dizer “Vitória!”'];
const MESES = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
const MESES_L = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const SEM = ['dom','seg','ter','qua','qui','sex','sáb'];

// ---------- utilidades ----------
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Math.random().toString(36).slice(2, 9);
const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const addD = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const fmt = d => `${d.getDate()} ${MESES[d.getMonth()]}`;
const today0 = () => { const t = new Date(); return new Date(t.getFullYear(), t.getMonth(), t.getDate()); };
const dOff = d => Math.round((d - START) / DAY);           // dias desde 4 jan 2027
const weekStart = g => addD(START, 7 * g);
const cyc = g => Math.floor(g / 13);
const wk = g => g % 13 + 1;
const G = (c, w) => c * 13 + w - 1;
const curG = () => Math.floor(dOff(today0()) / 7);
const wLabel = g => `Ciclo ${cyc(g)+1} · Semana ${wk(g)} — ${fmt(weekStart(g))} a ${fmt(addD(weekStart(g), 6))}`;
const pct = v => v == null ? '—' : Math.round(v * 100) + '%';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// ---------- estado ----------
function blank() {
  return {
    v: 1,
    purpose: { why: '', values: '', ids: [] },
    vision: {},
    wheel: [{}, {}, {}, {}],
    year: { one: '', theme: '', someday: '', five: '', result: '' },
    cycles: [0, 1, 2, 3].map(() => ({ vision: '', goals: [], tactics: [], review: {} })),
    weeks: {}, days: {}, habits: [], routines: [], celebs: CELEBS.slice(),
    swarms: [], knots: [], annual: {}, integ: {}
  };
}
let S;
try { S = JSON.parse(localStorage.getItem(KEY)) || blank(); } catch (e) { S = blank(); }
S = Object.assign(blank(), S);
let saveT;
// se o navegador recusar salvar (aba anônima, memória cheia), avisa e oferece exportar
const saveOK = ok => { const w = $('#saveWarn'); if (w) w.hidden = ok; };
const save = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(S)); saveOK(true); } catch (e) { saveOK(false); } mini(); drawTL(); }, 250); };
// lembrete de cópia: data da última exportação fica numa chave separada
const EXP = KEY + '_export';
const daysSinceExport = () => { try { const t = +localStorage.getItem(EXP); return t ? Math.floor((Date.now() - t) / 864e5) : null; } catch (e) { return null; } };
const hasData = () => JSON.stringify(S) !== JSON.stringify(Object.assign(blank(), {}));

// caminho "a.b.#id.c": segmento com # procura item por id numa lista
function walk(path, create) {
  const seg = path.split('.'); let o = S;
  for (let i = 0; i < seg.length - 1; i++) {
    const k = seg[i];
    let n = k[0] === '#' ? o.find(x => x.id === k.slice(1)) : o[k];
    if (n == null) { if (!create) return [null]; n = o[k] = {}; }
    o = n;
  }
  return [o, seg[seg.length - 1]];
}
const getP = p => { const [o, k] = walk(p); return o ? o[k] : undefined; };
const setP = (p, v) => { const [o, k] = walk(p, true); o[k] = v; save(); };
const week = g => (S.weeks[g] ||= { one: '', todos: [], blocks: {}, rev: {} });

// ---------- cálculos ----------
const tacticsOf = (c, w) => S.cycles[c].tactics.filter(t => t.week === 0 || t.week === w);
function score(g) {
  const c = cyc(g), w = wk(g); if (w === 13 || g < 0 || g > 51) return null;
  const ts = tacticsOf(c, w); if (!ts.length) return null;
  return ts.filter(t => t.done && t.done[w]).length / ts.length;
}
function cycleAvg(c) { const v = []; for (let w = 1; w <= 12; w++) { const s = score(G(c, w)); if (s != null) v.push(s); } return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; }
const activeHabits = () => S.habits.filter(h => !h.arch);
const votes = idn => S.habits.filter(h => h.idn === idn).reduce((n, h) => n + Object.keys(h.log || {}).length, 0);
function habitRatio(dateIso) {
  const hs = S.habits.filter(h => !h.arch || Object.keys(h.log || {}).length); if (!hs.length) return 0;
  return hs.filter(h => (h.log || {})[dateIso]).length / hs.length;
}

// ---------- estado da interface ----------
const TABS = [['hoje','Hoje'],['purpose','Purpose'],['vision','Vision'],['one','ONE Thing 2027'],['ciclos','12 Week Year'],['semana','Semana'],['habits','Tiny Habits'],['lab','Lab'],['reviews','Reviews e dados']];
const UI = { tab: location.hash.slice(1) || 'hoje', c: 0, g: 0, wc: 0, lab: 'swarm', sw: null, hf: null, diag: null };
{ const g = clamp(curG(), 0, 51); UI.g = g; UI.c = cyc(g); UI.wc = UI.c; }
if (!TABS.some(t => t[0] === UI.tab)) UI.tab = 'hoje';

// =====================================================================
// LINHA DO TEMPO: ano → ciclo (trimestre) → semana → dias, com zoom contínuo
// Domínio em dias desde 4 jan 2027 (0..364). TL.a/TL.b = janela visível.
// =====================================================================
const TL = { a: -3, b: 367, raf: 0 };
const YEAR_V = [-3, 367];
const span = () => TL.b - TL.a;
const level = () => span() > 150 ? 'year' : span() > 24 ? 'cycle' : 'week';
const tgtCycle = c => [c * 91 - 1.5, c * 91 + 92.5];
const tgtWeek = g => [g * 7 - .4, g * 7 + 7.4];
function setView(a, b) {
  let s = clamp(b - a, 5, YEAR_V[1] - YEAR_V[0]);
  a = clamp(a, YEAR_V[0], YEAR_V[1] - s);
  TL.a = a; TL.b = a + s;
}
function tlGo([a, b], ms = 420) {
  cancelAnimationFrame(TL.raf);
  const a0 = TL.a, b0 = TL.b, t0 = performance.now();
  // interpola o centro e o log da largura: o zoom parece contínuo
  const c0 = (a0 + b0) / 2, c1 = (a + b) / 2, l0 = Math.log(b0 - a0), l1 = Math.log(b - a);
  const step = t => {
    let k = Math.min(1, (t - t0) / ms); k = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    const s = Math.exp(l0 + (l1 - l0) * k), c = c0 + (c1 - c0) * k;
    setView(c - s / 2, c + s / 2); drawTL();
    if (k < 1) TL.raf = requestAnimationFrame(step);
  };
  TL.raf = requestAnimationFrame(step);
}
function focusCenter() { return clamp((TL.a + TL.b) / 2, 0, 363.9); }
function tlLanes() {
  const lv = level();
  const nGoals = Math.max(1, ...S.cycles.map(c => c.goals.length));
  const L = [['m', 'Meses', 24], ['c', 'Ciclos', 30], ['w', 'Semanas', 28], ['d', lv === 'week' ? 'Dias' : 'Hábitos', lv === 'week' ? 50 : 22]];
  for (let i = 0; i < nGoals; i++) L.push(['g' + i, 'Meta ' + (i + 1), 42]);
  return L;
}
function drawTL() {
  const plot = $('#tlPlot'); if (!plot) return;
  const W = plot.clientWidth || 600, a = TL.a, s = span(), ppd = W / s, lv = level();
  const X = d => (d - a) * ppd;
  const vis = (d0, d1) => d1 > a - 1 && d0 < TL.b + 1;
  const lanes = tlLanes();
  let y = 0; const Y = {};
  lanes.forEach(([k, , h]) => { Y[k] = [y, h]; y += h; });
  const H = y;
  $('#tlGut').innerHTML = lanes.map(([k, n, h]) => `<div style="height:${h}px" title="${n}">${n}</div>`).join('');
  plot.style.height = H + 'px';
  let o = '';
  lanes.forEach(([k]) => { o += `<div class="ln" style="top:${Y[k][0]}px;height:${Y[k][1]}px"></div>`; });
  const box = (k, d0, d1, cls, inner, attrs = '', style = '') => {
    const x0 = X(d0), x1 = X(d1), w = x1 - x0;
    if (x1 < -2 || x0 > W + 2) return '';
    // rótulo "grudado" na borda esquerda quando o bloco começa fora da tela
    const cut = x0 < 0 ? Math.min(-x0, Math.max(0, w - 60)) : 0, vw = Math.min(x1, W) - Math.max(x0, 0);
    return `<div class="e ${cls}" ${attrs} style="left:${x0}px;width:${w}px;top:${Y[k][0]}px;height:${Y[k][1] - 1}px;${cut ? `padding-left:${cut + 6}px;` : ''}${style}">${w > 14 ? inner(Math.max(vw, 0)) : ''}</div>`;
  };
  // meses
  for (let m = 0; m < 13; m++) {
    const d0 = dOff(new Date(2027, m, 1)), d1 = dOff(new Date(2027, m + 1, 1));
    if (!vis(d0, d1)) continue;
    o += box('m', Math.max(d0, YEAR_V[0]), Math.min(d1, YEAR_V[1]), 'mo', w => w > 110 ? `${MESES_L[m % 12]} ${2027 + Math.floor(m / 12)}` : w > 28 ? MESES[m % 12] : MESES[m % 12][0], `data-tl="month" data-i="${m}"`);
  }
  // ciclos (12 semanas) e semana 13
  const cg = cyc(clamp(Math.floor(focusCenter() / 7), 0, 51));
  for (let c = 0; c < 4; c++) {
    const d0 = c * 91, d1 = d0 + 84;
    const gs = S.cycles[c].goals.filter(x => x.title.trim()).length;
    o += box('c', d0, d1, 'cy' + (lv !== 'year' && c === cg ? ' on' : ''), w => w > 230 ? `<span>Ciclo ${c + 1}</span><span style="color:var(--mut)">${fmt(weekStart(G(c, 1)))} – ${fmt(addD(weekStart(G(c, 12)), 6))}${gs ? ` · ${gs} meta${gs > 1 ? 's' : ''}` : ''}</span>` : w > 60 ? `Ciclo ${c + 1}` : `C${c + 1}`, `data-tl="cycle" data-i="${c}" title="Ciclo ${c + 1}: aproximar"`);
    o += box('c', d1, d1 + 7, 'c13', w => w > 120 ? 'Week 13 · review' : w > 26 ? 'S13' : '', `data-tl="week" data-i="${G(c, 13)}" title="Week 13 do ciclo ${c + 1}"`);
  }
  // semanas
  for (let g = 0; g < 52; g++) {
    const d0 = g * 7; if (!vis(d0, d0 + 7)) continue;
    const sc0 = score(g), w13 = wk(g) === 13, sc = sc0 != null && (sc0 > 0 || g <= curG()) ? sc0 : null; // semana futura sem nada feito fica neutra
    const bg = sc == null || w13 ? '' : `background:color-mix(in srgb,${sc >= .85 ? 'var(--ac)' : 'var(--ink)'} ${Math.round(8 + sc * 62)}%,transparent);`;
    const hit = sc != null && sc >= .5 && !w13;
    o += box('w', d0, d0 + 7, `wk${g === UI.g ? ' sel' : ''}${hit ? ' hit' : ''}`, w => w > 150 ? `S${wk(g)} · ${fmt(weekStart(g))}–${fmt(addD(weekStart(g), 6))}${sc != null ? ' · ' + pct(sc) : ''}` : w > 62 ? `S${wk(g)} · ${weekStart(g).getDate()}/${weekStart(g).getMonth() + 1}` : w > 16 ? wk(g) : '', `data-tl="week" data-i="${g}" title="${wLabel(g)}${sc != null ? ' · weekly score ' + pct(sc) : ''}"`, bg);
  }
  // dias: densidade de hábitos; aproximado, mostra data e a ONE Thing do dia
  if (ppd > .6) {
    const i0 = Math.max(-3, Math.floor(TL.a)), i1 = Math.min(366, Math.ceil(TL.b));
    for (let d = i0; d < i1; d++) {
      const dt = addD(START, d), k = iso(dt), r = habitRatio(k), we = dt.getDay() === 0 || dt.getDay() === 6;
      const one = (S.days[k] && S.days[k].one) || '';
      const bg = r ? `background:color-mix(in srgb,var(--ac) ${lv === 'week' ? Math.round(6 + r * 16) : Math.round(15 + r * 55)}%,transparent);` : '';
      o += box('d', d, d + 1, 'dy' + (we ? ' we' : ''), w => w > 90 ? `<span>${SEM[dt.getDay()]} ${dt.getDate()}</span>${one ? `<small>${esc(one)}</small>` : ''}` : w > 30 ? `${dt.getDate()}` : '', `title="${dt.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}${one ? ' — ' + esc(one) : ''}"`, bg + (ppd < 14 ? 'border-left:0;' : ''));
    }
  }
  // metas: barra no ciclo, com marcadores de execução por semana
  lanes.filter(l => l[0][0] === 'g').forEach(([k]) => {
    const i = +k.slice(1);
    for (let c = 0; c < 4; c++) {
      const goal = S.cycles[c].goals[i], d0 = c * 91, d1 = d0 + 84;
      if (!goal) { if (i === 0 && vis(d0, d1)) o += box(k, d0, d1, 'go empty', w => w > 120 ? 'sem meta · clique para planejar' : '', `data-tl="goal" data-c="${c}"`); continue; }
      const ts = S.cycles[c].tactics.filter(t => t.goal === goal.id);
      const area = AREAS.find(x => x[0] === goal.area);
      o += box(k, d0, d1, 'go', w => `<span>${esc(goal.title || 'Meta sem título')}</span>${w > 220 && lv !== 'week' ? `<i>${[area && area[1], goal.lag && 'lag: ' + esc(goal.lag), goal.lead && 'lead: ' + esc(goal.lead)].filter(Boolean).join(' · ')}</i>` : ''}`, `data-tl="goal" data-c="${c}" title="${esc(goal.title)}"`);
      for (let w = 1; w <= 12; w++) {
        const list = ts.filter(t => t.week === 0 || t.week === w); if (!list.length) continue;
        const dn = list.filter(t => t.done && t.done[w]).length, x0 = X(d0 + (w - 1) * 7) + 3, x1 = X(d0 + w * 7) - 3;
        if (x1 < 0 || x0 > W || x1 - x0 < 2) continue;
        o += `<div class="tk${dn / list.length >= .85 ? ' hit' : ''}" style="left:${x0}px;width:${x1 - x0}px;top:${Y[k][0] + Y[k][1] - 7}px"><b style="width:${dn / list.length * 100}%"></b></div>`;
        // aproximado na semana: as tactics aparecem e podem ser marcadas aqui mesmo
        if (Math.min(x1, W) - Math.max(x0, 0) > 240) o += `<div class="e tt" style="left:${Math.max(x0, 0)}px;width:${Math.min(x1, W) - Math.max(x0, 0)}px;top:${Y[k][0] + 20}px;height:15px">${list.map(t => { const d = t.done && t.done[w]; return `<button data-tl="tac" data-c="${c}" data-id="${t.id}" data-w="${w}" class="${d ? 'ok' : ''}" title="Marcar tactic">${d ? '✓' : '○'} ${esc(t.text || 'tactic')}</button>`; }).join('')}</div>`;
      }
    }
  });
  // hoje
  const td = dOff(today0());
  if (td >= TL.a && td <= TL.b) o += `<div class="now" style="left:${X(td + .5)}px"><span>hoje</span></div>`;

  plot.innerHTML = o;
  // trilha e controles
  const fc = focusCenter(), fg = clamp(Math.floor(fc / 7), 0, 51), fcyc = cyc(fg);
  let cr = `<button data-tl="year" class="${lv === 'year' ? 'cur' : ''}">2027</button>`;
  if (td < 0 && lv === 'year') cr += `<span style="color:var(--ac)">· começa em ${-td} dias</span>`;
  if (lv !== 'year') cr += `<span>›</span><button data-tl="cycle" data-i="${fcyc}" class="${lv === 'cycle' ? 'cur' : ''}">Ciclo ${fcyc + 1} · ${fmt(weekStart(G(fcyc, 1)))} – ${fmt(addD(weekStart(G(fcyc, 13)), 6))}</button>`;
  if (lv === 'week') cr += `<span>›</span><span class="cur">Semana ${wk(fg)}${wk(fg) === 13 ? ' (review)' : ''} · ${fmt(weekStart(fg))} – ${fmt(addD(weekStart(fg), 6))}</span><button class="open" data-tl="openweek" data-i="${fg}">abrir plano da semana →</button>`;
  $('#tlCrumb').innerHTML = cr;
  $('#tlCtl').innerHTML = `<button data-tl="year" aria-pressed="${lv === 'year'}">Ano</button><button data-tl="cycle" data-i="${fcyc}" aria-pressed="${lv === 'cycle'}">Ciclo</button><button data-tl="week" data-i="${fg}" aria-pressed="${lv === 'week'}">Semana</button><button data-tl="prev" ${lv === 'year' ? 'disabled' : ''} aria-label="Anterior">‹</button><button data-tl="next" ${lv === 'year' ? 'disabled' : ''} aria-label="Próximo">›</button><button data-tl="zout" aria-label="Afastar">−</button><button data-tl="zin" aria-label="Aproximar">+</button><button data-tl="today">Hoje</button>`;
}
function zoomAt(f, dAnchor) {
  const s = clamp(span() * f, 5, YEAR_V[1] - YEAR_V[0]), r = (dAnchor - TL.a) / span();
  setView(dAnchor - r * s, dAnchor - r * s + s); drawTL();
}
function tlAction(el) {
  const k = el.dataset.tl, i = +el.dataset.i, fc = focusCenter(), fg = clamp(Math.floor(fc / 7), 0, 51);
  if (k === 'year') tlGo(YEAR_V);
  else if (k === 'cycle') { UI.c = i; tlGo(tgtCycle(i)); syncPane(); }
  else if (k === 'week') { UI.g = i; UI.c = cyc(i); tlGo(tgtWeek(i)); syncPane(); }
  else if (k === 'month') { const d0 = dOff(new Date(2027, i, 1)), d1 = dOff(new Date(2027, i + 1, 1)); tlGo([d0 - 1, d1 + 1]); }
  else if (k === 'goal') { UI.c = +el.dataset.c; go('ciclos'); }
  else if (k === 'openweek') { UI.g = i; go('semana'); }
  else if (k === 'tac') { const t = S.cycles[+el.dataset.c].tactics.find(x => x.id === el.dataset.id), w = +el.dataset.w; t.done ||= {}; if (t.done[w]) delete t.done[w]; else { t.done[w] = 1; celebrate(); } save(); render(); }
  else if (k === 'prev' || k === 'next') {
    const dir = k === 'prev' ? -1 : 1, lv = level();
    if (lv === 'cycle') { const c = clamp(cyc(fg) + dir, 0, 3); UI.c = c; tlGo(tgtCycle(c)); }
    else { const g = clamp(fg + dir, 0, 51); UI.g = g; UI.c = cyc(g); tlGo(tgtWeek(g)); }
    syncPane();
  }
  else if (k === 'zin' || k === 'zout') { const s0 = span(), s = clamp(s0 * (k === 'zin' ? .5 : 2), 5, 370), c = fc; tlGo([c - s / 2, c + s / 2], 260); }
  else if (k === 'today') { const g = clamp(curG(), 0, 51); UI.g = g; UI.c = cyc(g); tlGo(tgtWeek(g)); syncPane(); }
}
// a semana/ciclo escolhidos na linha do tempo alimentam as abas Semana e 12 Week Year
function syncPane() { if (UI.tab === 'semana' || UI.tab === 'ciclos') render(); else drawTL(); }

// arrastar para andar no tempo; pinça/Ctrl+roda para zoom; rolagem horizontal anda
{
  const plot = $('#tlPlot');
  let p = null;
  plot.addEventListener('pointerdown', e => { if (e.button !== 0) return; p = { x: e.clientX, a: TL.a, moved: false, id: e.pointerId }; });
  window.addEventListener('pointermove', e => {
    if (!p) return; const dx = e.clientX - p.x;
    if (!p.moved && Math.abs(dx) < 4) return;
    if (!p.moved) { p.moved = true; plot.setPointerCapture(p.id); plot.classList.add('drag'); cancelAnimationFrame(TL.raf); }
    const s = span(); setView(p.a - dx / plot.clientWidth * s, p.a - dx / plot.clientWidth * s + s); drawTL();
  });
  window.addEventListener('pointerup', () => { if (p && p.moved) { plot.classList.remove('drag'); plot.dataset.dragged = '1'; setTimeout(() => delete plot.dataset.dragged, 0); } p = null; });
  plot.addEventListener('wheel', e => {
    const r = plot.getBoundingClientRect(), d = TL.a + (e.clientX - r.left) / r.width * span();
    if (e.ctrlKey || e.metaKey) { e.preventDefault(); cancelAnimationFrame(TL.raf); zoomAt(Math.exp(e.deltaY * .012), d); }
    else if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { e.preventDefault(); cancelAnimationFrame(TL.raf); const s = span(), dd = e.deltaX / r.width * s; setView(TL.a + dd, TL.b + dd); drawTL(); }
  }, { passive: false });
  plot.addEventListener('dblclick', e => { const r = plot.getBoundingClientRect(); const d = TL.a + (e.clientX - r.left) / r.width * span(); const s = span() / 2.5; tlGo([d - s / 2, d + s / 2], 300); });
  let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(drawTL, 60); });
}

// =====================================================================
// ABAS
// =====================================================================
function tabs() {
  $('#tabs').innerHTML = TABS.map(([k, n], i) => `<li><button role="tab" data-a="tab" data-k="${k}" aria-selected="${UI.tab === k}"><span class="k">0${i + 1}</span><span>${n}</span></button></li>`).join('');
}
function mini() {
  const g = curG(), el = $('#mini'); if (!el) return;
  let s;
  if (g < 0) s = `O ano começa em <b>${-dOff(today0())} dias</b> (seg, 4 jan). Bom momento para montar a base.`;
  else if (g > 51) s = `O ano de 2027 terminou. Hora da Annual Review.`;
  else { const sc = score(g); s = `Agora: <b>ciclo ${cyc(g) + 1}, semana ${wk(g)}</b>.${sc != null ? ` Weekly score: <b>${pct(sc)}</b>.` : ''}`; }
  const de = daysSinceExport(), late = hasData() && (de == null || de >= 30);
  el.innerHTML = s + `<br><br>Tiny habits ativos: <b>${activeHabits().length}</b>` + (late ? `<br><br>Cópia de segurança: <b>${de == null ? 'nenhuma ainda' : 'há ' + de + ' dias'}</b>. <button class="lnk" data-a="export">Exportar agora</button>` : '');
}
function render() {
  tabs(); mini(); drawTL();
  const y = scrollY;
  $('#pane').innerHTML = (V[UI.tab] || V.hoje)();
  labelize($('#pane'));
  scrollTo(0, y);
}
const go = k => { UI.tab = k; history.replaceState(null, '', '#' + k); render(); const top = $('.app').getBoundingClientRect().top + scrollY - 16; if (scrollY > top) scrollTo(0, top); };

// campos sem rótulo ligado recebem aria-label: o rótulo visível antes dele, o rótulo da linha ou o placeholder
function labelize(root) {
  root.querySelectorAll('input:not([type=file]),textarea,select').forEach(el => {
    if (el.getAttribute('aria-label')) return;
    const prev = el.previousElementSibling, row = el.closest('.r,.row,.chk,.habit,.card');
    let t = prev && prev.matches('label.f,.l,.hint') ? prev.textContent : '';
    if (!t && el.type === 'range' && prev) t = 'Nota de 0 a 10: ' + prev.textContent;
    if (!t && el.type === 'checkbox') t = 'Feito';
    if (!t && row) { const l = row.querySelector('.l,label.f'); if (l) t = l.textContent; }
    if (!t) t = el.placeholder || '';
    if (t) el.setAttribute('aria-label', t.trim());
  });
}
const B = k => `<span class="book">${k}</span>`;
const inp = (path, ph = '', cls = '') => `<input type="text" class="${cls}" data-b="${path}" value="${esc(getP(path))}" placeholder="${esc(ph)}">`;
const ta = (path, ph = '', rows = 3) => `<textarea data-b="${path}" rows="${rows}" placeholder="${esc(ph)}">${esc(getP(path))}</textarea>`;
const areaSel = path => `<select data-b="${path}"><option value="">Área…</option>${AREAS.map(([k, n]) => `<option value="${k}" ${getP(path) === k ? 'selected' : ''}>${n}</option>`).join('')}</select>`;

function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 1900);
}
function celebrate(h) {
  const c = (h && h.celeb) || S.celebs[Math.floor(Math.random() * S.celebs.length)] || 'Mandou bem!';
  toast('Feito. Celebrate: ' + c);
}

const V = {};

V.hoje = () => {
  const g = curG(), pre = g < 0, gg = clamp(g, 0, 51), c = cyc(gg), t = iso(today0());
  const steps = [
    ['purpose', 'Escrever seu Purpose (o grande porquê)', !!S.purpose.why.trim()],
    ['purpose', 'Declarar pelo menos uma Identity', S.purpose.ids.some(i => i.t.trim())],
    ['vision', 'Vision “someday” em 3 áreas ou mais', AREAS.filter(([k]) => (S.vision[k]?.someday || '').trim()).length >= 3],
    ['vision', 'Dar notas à roda da vida do ciclo 1', Object.keys(S.wheel[0]).length > 0],
    ['one', 'Definir a ONE Thing de 2027', !!S.year.one.trim()],
    ['ciclos', 'Definir 1 a 3 12-week goals do ciclo 1', S.cycles[0].goals.some(x => x.title.trim())],
    ['ciclos', 'Desdobrar as metas em tactics (3 ou mais)', S.cycles[0].tactics.filter(x => x.text.trim()).length >= 3],
    ['habits', 'Criar 1 a 3 tiny habits', activeHabits().length >= 1],
    ['semana', 'Planejar a semana 1 (ONE Thing da semana)', !!(S.weeks[0]?.one || '').trim()]
  ];
  const done = steps.filter(s => s[2]).length;
  const goals = S.cycles[c].goals.filter(x => x.title.trim());
  const ts = tacticsOf(c, wk(gg));
  const hs = activeHabits();
  const yest = iso(addD(today0(), -1));
  return `
  ${pre ? `<div class="tip"><b>Faltam ${-dOff(today0())} dias para o ano começar</b> (segunda, 4 de janeiro de 2027). Os quatro ciclos de 12 semanas, cada um seguido da Week 13 de revisão, vão até 2 de janeiro de 2028. Use estes dias para montar a base, de cima para baixo.</div>` :
  g > 51 ? `<div class="tip">O ano de planejamento terminou. Vá em <b>Reviews</b> e faça a Annual Review.</div>` :
  `<div class="tip">Hoje: <b>ciclo ${c + 1}, semana ${wk(g)}</b>${wk(g) === 13 ? ' — Week 13: sem tactics novas; revise o ciclo e celebre.' : ''}</div>`}

  ${done < steps.length ? `<h2>Primeiros passos · ${done} de ${steps.length}</h2>
  <ol class="steps">${steps.map(([k, n, ok], i) => `<li class="${ok ? 'ok' : ''}"><span class="ck num">${ok ? '✓' : String(i + 1).padStart(2, '0')}</span><span class="t">${n}</span><button class="btn sm ghost" data-a="tab" data-k="${k}">abrir →</button></li>`).join('')}</ol>` : ''}

  <h2>Goal Setting to the Now</h2>
  <p class="lead">${B('The ONE Thing')}<b>Focusing Question:</b> <i>What’s the ONE Thing I can do such that by doing it everything else will be easier or unnecessary?</i></p>
  <div class="ladder">
    ${lad('Someday', S.year.someday)}
    ${lad('5 years', S.year.five)}
    ${lad('This year', S.year.one)}
    <div class="r"><span class="l">This 12 weeks</span><span class="v ${goals.length ? '' : 'none'}">${goals.length ? goals.map(x => esc(x.title)).join(' · ') : 'Defina as metas em 12 Week Year'}</span></div>
    <div class="r ${pre ? '' : 'now'}"><span class="l">This week</span>${inp(`weeks.${gg}.one`, 'ONE Thing desta semana…')}</div>
    <div class="r now"><span class="l">Today</span>${inp(`days.${t}.one`, 'ONE Thing de hoje (faça cedo, no time block)…')}</div>
  </div>

  <div class="grid2" style="margin-top:12px">
    <div>
      <h2>Tiny habits de hoje</h2>
      ${hs.length ? hs.map(h => {
        const l = (h.log || {})[t] || 0, missY = !(h.log || {})[yest] && h.created < yest;
        return `<div class="chk ${l ? 'done' : ''}" style="grid-template-columns:1fr auto">
          <div><div class="anc">${esc(h.anchor)} → <b>${esc(h.tiny)}</b></div>
          ${missY && !l ? `<div class="meta">Ontem ficou em branco. <b>Never miss twice</b>: hoje vale a versão tiny.</div>` : ''}</div>
          <div class="dobtn"><button class="btn sm ${l === 1 ? 'on' : ''}" data-a="log" data-id="${h.id}" data-d="${t}" data-l="1" title="Fiz a versão tiny">Tiny</button><button class="btn sm ${l === 2 ? 'on' : ''}" data-a="log" data-id="${h.id}" data-d="${t}" data-l="2" title="Fiz mais que a versão tiny">Extra credit</button></div>
        </div>`;
      }).join('') : `<div class="empty">Nenhum hábito ainda. <button class="btn sm" data-a="tab" data-k="habits">Criar recipe</button></div>`}
      <p class="hint">${B('Tiny Habits')}A versão tiny conta como sucesso completo. Extra credit é bônus.</p>
    </div>
    <div>
      <h2>Tactics da semana ${pre ? '1' : wk(gg)}</h2>
      ${wk(gg) === 13 ? `<div class="empty">Week 13: review e celebração.</div>` : ts.length ? tacList(c, wk(gg), ts) + scoreBox(gg) : `<div class="empty">Sem tactics nesta semana. <button class="btn sm" data-a="tab" data-k="ciclos">Planejar ciclo</button></div>`}
    </div>
  </div>
  <p class="note" style="margin-top:40px">${B('Tiny Habits')}<b>People change best by feeling good, not by feeling bad.</b> Se algo não aconteceu, ajuste o design; não se culpe.</p>`;
};
const lad = (l, v) => `<div class="r"><span class="l">${l}</span><span class="v ${v ? '' : 'none'}">${v ? esc(v) : 'Ainda em branco'}</span></div>`;

function tacList(c, w, ts) {
  const byGoal = {};
  ts.forEach(t => (byGoal[t.goal || ''] ||= []).push(t));
  return Object.entries(byGoal).map(([gid, list]) => {
    const goal = S.cycles[c].goals.find(x => x.id === gid);
    return `<div class="goalhdr">${goal ? esc(goal.title || 'Meta sem título') : 'Sem meta'}</div>` + list.map(t => {
      const d = !!(t.done && t.done[w]);
      return `<label class="chk ${d ? 'done' : ''}"><input type="checkbox" data-a="tac" data-c="${c}" data-id="${t.id}" data-w="${w}" ${d ? 'checked' : ''}><span class="tx">${esc(t.text || '(tactic sem texto)')}</span><span class="meta">${t.week === 0 ? 'toda semana' : ''}</span></label>`;
    }).join('');
  }).join('');
}
function scoreBox(g) {
  const s = score(g); if (s == null) return '';
  const hit = s >= .85;
  return `<div style="margin-top:18px"><div class="score ${hit ? 'hit' : ''}"><b>${pct(s)}</b><span class="hint" style="margin:0">Weekly score. ${hit ? 'Semana vencida: celebre.' : 'Alvo: 85% das tactics.'}</span></div><div class="bar85 ${hit ? 'hit' : ''}"><i style="width:${s * 100}%"></i><s></s></div></div>`;
}

V.purpose = () => `
  <h2>Purpose</h2>
  <p class="lead">${B('The ONE Thing')}Purpose é a bússola: mostra para onde ir quando não se sabe o que fazer. ${B('12 Week Year')}Sem conexão emocional com a vision, o plano não resiste à primeira semana difícil.</p>
  <div class="card ink"><label class="f">Meu grande porquê</label>${ta('purpose.why', 'O que dá sentido à minha vida? Por que acordo para fazer o que faço?', 4)}
  <label class="f">Values · um por linha</label>${ta('purpose.values', 'Ex.: Honestidade\nCuriosidade\nCuidado', 4)}</div>

  <h2>Identity</h2>
  <p class="lead">${B('Atomic Habits')}<b>Every action is a vote for the type of person you wish to become.</b> Cada registro de hábito ligado a uma identidade conta um vote. ${B('Tiny Habits')}Pequenos sucessos mudam como você se vê.</p>
  ${S.purpose.ids.map(i => `<div class="row" style="margin-bottom:6px"><span class="hint" style="margin:0;white-space:nowrap">Sou o tipo de pessoa que</span>${inp(`purpose.ids.#${i.id}.t`, 'cuida do corpo todos os dias')}<span class="pill ${votes(i.id) ? 'ac' : ''} num" title="Registros de hábitos ligados a esta identidade">${votes(i.id)} votes</span><button class="x" data-a="del" data-p="purpose.ids" data-id="${i.id}" title="Remover">×</button></div>`).join('') || '<div class="empty">Nenhuma identity declarada.</div>'}
  <p style="margin-top:14px"><button class="btn" data-a="addId">+ Identity</button></p>
  <p class="hint">Mantenha as identidades pequenas e flexíveis (<i>keep your identity small</i>): “alguém que encara desafios” resiste melhor a mudanças do que um rótulo rígido.</p>`;

V.vision = () => {
  const w = S.wheel[UI.wc] || {};
  const vals = AREAS.map(([k]) => +w[k] || 0);
  const low = AREAS.filter(([k]) => w[k] && +w[k] <= 4).map(([, n]) => n);
  return `
  <h2>Vision por área da vida</h2>
  <p class="lead">${B('12 Week Year')}Comece pela vida que você quer, não pelo trabalho. ${B('Tiny Habits')}Aqui ficam as <b>aspirations</b>: podem ser abstratas. Os behaviors vêm depois, no Lab.</p>
  <div class="grid2">${AREAS.map(([k, n]) => `<div class="card"><h3>${n}</h3>
    <label class="f">Someday · aspiration</label>${ta(`vision.${k}.someday`, 'Como seria o ideal nesta área?', 2)}
    <label class="f">3 a 5 anos</label>${ta(`vision.${k}.five`, 'O que precisa estar verdadeiro até lá?', 2)}
    <p class="hint">Focusing Question: qual a ONE Thing em ${n.toLowerCase()} que torna o resto mais fácil?</p></div>`).join('')}</div>

  <h2>Roda da vida</h2>
  <p class="lead">${B('The ONE Thing')}<b>Counterbalance:</b> no trabalho, vá longe; na vida pessoal, não deixe nenhuma área parada por muito tempo. Dê uma nota no início de cada ciclo.</p>
  <div class="seg" style="margin-bottom:18px">${[0, 1, 2, 3].map(c => `<button data-a="wc" data-c="${c}" aria-pressed="${UI.wc === c}">Ciclo ${c + 1}<small>${fmt(weekStart(G(c, 1)))}</small></button>`).join('')}</div>
  <div class="wheel"><div>${AREAS.map(([k, n]) => `<div class="sl"><span>${n}</span><input type="range" min="0" max="10" value="${+w[k] || 0}" data-a="wheel" data-k="${k}"><b id="wv-${k}">${+w[k] || '—'}</b></div>`).join('')}
  ${low.length ? `<p class="tip" style="margin-top:16px">Áreas pedindo atenção neste ciclo: <b>${low.join(', ')}</b>. Não precisa virar meta; um tiny habit já contrabalança.</p>` : ''}</div>
  <div id="radar">${radar(vals)}</div></div>`;
};
function radar(vals) {
  const n = vals.length, R = 112, cx = 150, cy = 150;
  const pt = (i, r) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
  let s = `<svg viewBox="0 0 300 300" role="img" aria-label="Roda da vida">`;
  [2, 4, 6, 8, 10].forEach(l => { s += `<polygon points="${vals.map((_, i) => pt(i, R * l / 10).join(',')).join(' ')}" fill="none" stroke="var(--line)"/>`; });
  vals.forEach((_, i) => { const [x, y] = pt(i, R); s += `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="var(--line)"/>`; const [lx, ly] = pt(i, R + 20); s += `<text x="${lx}" y="${ly}" font-size="9" letter-spacing=".08em" text-anchor="middle" dominant-baseline="middle" fill="var(--mut)">${AREAS[i][1].split(' ')[0].toUpperCase()}</text>`; });
  s += `<polygon points="${vals.map((v, i) => pt(i, R * v / 10).join(',')).join(' ')}" fill="color-mix(in srgb,var(--ac) 14%,transparent)" stroke="var(--ac)" stroke-width="1.2"/>`;
  return s + '</svg>';
}

V.one = () => {
  const g = curG();
  return `
  <h2>ONE Thing de 2027</h2>
  <p class="lead">${B('The ONE Thing')}<b>Think big, act small.</b> Goal Setting to the Now: do someday até agora, cada nível tem <b>uma</b> prioridade, encadeada à de cima.</p>
  <div class="card ink">
    <label class="f">Someday · a ONE Thing que quero é…</label>${inp('year.someday', 'O alvo mais distante, ligado ao seu Purpose')}
    <label class="f">5 years · para ficar no rumo, a ONE Thing é…</label>${inp('year.five', '')}
    <label class="f">This year · a ONE Thing de 2027 é…</label>${inp('year.one', 'Ex.: concluir o TFG com um projeto publicável')}
    <div class="grid2"><div><label class="f">Resultado mensurável do ano</label>${inp('year.result', 'Número e prazo')}</div><div><label class="f">Palavra ou tema do ano</label>${inp('year.theme', 'Ex.: profundidade')}</div></div>
    <p class="hint">Teste: tem número e prazo? E se você dobrasse a meta (<i>what if I doubled it?</i>), o que mudaria no plano?</p>
  </div>

  <h2>Os quatro ciclos</h2>
  <p class="lead">${B('12 Week Year')}<b>A year is not 12 months, it is 12 weeks.</b> Cada ciclo funciona como um “ano”, mais a Week 13 para revisar e celebrar. A linha do tempo acima mostra tudo no calendário.</p>
  <div class="cyc">${[0, 1, 2, 3].map(c => {
    const gs = S.cycles[c].goals.filter(x => x.title.trim()), a = cycleAvg(c);
    return `<div class="card ${g >= 0 && cyc(g) === c ? 'now' : ''}" data-a="openCyc" data-c="${c}" role="button" tabindex="0"><h3>Ciclo ${c + 1}</h3><small>${fmt(weekStart(G(c, 1)))} – ${fmt(addD(weekStart(G(c, 13)), 6))}</small><small>Execução média: <b>${pct(a)}</b></small>${gs.length ? `<ul>${gs.map(x => `<li>${esc(x.title)}</li>`).join('')}</ul>` : '<small style="margin-top:10px">Sem metas ainda</small>'}</div>`;
  }).join('')}</div>`;
};

V.ciclos = () => {
  const c = UI.c, C = S.cycles[c];
  return `
  <div class="seg" style="margin-bottom:28px">${[0, 1, 2, 3].map(i => `<button data-a="selCyc" data-c="${i}" aria-pressed="${c === i}">Ciclo ${i + 1}<small>${fmt(weekStart(G(i, 1)))} – ${fmt(addD(weekStart(G(i, 13)), 6))}</small></button>`).join('')}</div>
  <h2>12-week vision · ciclo ${c + 1}</h2>
  <p class="lead">${B('12 Week Year')}O que precisa estar verdadeiro na semana 12 para você estar no rumo da vision de longo prazo?</p>
  ${ta(`cycles.${c}.vision`, 'Ao fim destas 12 semanas…', 3)}

  <h2>12-week goals · ${C.goals.length} de 3</h2>
  <p class="lead">${B('12 Week Year')}No máximo três metas: foco desproporcional no que importa. ${B('Atomic Habits')}<b>You do not rise to the level of your goals; you fall to the level of your systems.</b> Tactics e habits são o system.</p>
  ${C.goals.map((x, i) => goalCard(c, x, i)).join('') || '<div class="empty">Nenhuma meta neste ciclo.</div>'}
  <p style="margin-top:14px"><button class="btn pri" data-a="addGoal" ${C.goals.length >= 3 ? 'disabled' : ''}>+ Meta</button> ${C.goals.length >= 3 ? '<span class="hint">Três metas é o limite: escolher também é dizer não.</span>' : ''}</p>

  ${(() => { const loose = C.tactics.filter(t => !t.goal); return loose.length ? `<h2>Tactics sem meta</h2>${loose.map(t => tacRow(c, t)).join('')}` : ''; })()}`;
};
function goalCard(c, x, i) {
  const p = `cycles.${c}.goals.#${x.id}`;
  const ts = S.cycles[c].tactics.filter(t => t.goal === x.id);
  return `<div class="card ink">
    <div class="row" style="justify-content:space-between"><h3 style="margin:0">Meta ${i + 1}</h3><button class="x" data-a="delGoal" data-c="${c}" data-id="${x.id}" title="Remover meta">×</button></div>
    <label class="f">Resultado · específico, mensurável, até a semana 12</label>${inp(p + '.title', 'Ex.: entregar o portfólio com 6 projetos revisados')}
    <div class="grid3"><div><label class="f">Área</label>${areaSel(p + '.area')}</div>
    <div><label class="f">Lag indicator</label>${inp(p + '.lag', 'O que mede o resultado')}</div>
    <div><label class="f">Lead indicator</label>${inp(p + '.lead', 'O que mede a execução')}</div></div>
    <label class="f">Why · por que importa</label>${inp(p + '.why', 'Ligação com a vision e o purpose')}
    <details style="margin-top:14px"><summary class="hint" style="cursor:pointer;display:list-item">Commitment: custos e aceite</summary>
      <label class="f">Que custos (tempo, conforto, dinheiro) esta meta exige?</label>${ta(p + '.costs', '', 2)}
      <label class="row" style="margin-top:10px;font-size:13.5px"><input type="checkbox" data-b="${p}.accept" ${x.accept ? 'checked' : ''}> Aceito esses custos e me comprometo</label>
    </details>
    <div class="goalhdr">Tactics</div>
    ${ts.map(t => tacRow(c, t)).join('') || '<p class="hint">Nenhuma tactic. Quais ações, com verbo e semana, garantem a meta?</p>'}
    <div class="row" style="margin-top:10px"><button class="btn sm" data-a="addTac" data-c="${c}" data-goal="${x.id}">+ Tactic</button><button class="btn sm ghost" data-a="swarmFrom" data-c="${c}" data-id="${x.id}" title="Gerar ideias no Lab">Swarm of Behaviors →</button></div>
  </div>`;
}
function tacRow(c, t) {
  const p = `cycles.${c}.tactics.#${t.id}`;
  const goals = S.cycles[c].goals;
  return `<div class="row" style="margin-bottom:2px">${inp(p + '.text', 'Verbo + ação (ex.: Desenhar 2 pranchas)')}
    <select data-b="${p}.week" data-num style="width:auto"><option value="0" ${t.week === 0 ? 'selected' : ''}>Toda semana</option>${Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}" ${t.week === i + 1 ? 'selected' : ''}>Semana ${i + 1}</option>`).join('')}</select>
    ${!t.goal && goals.length ? `<select data-b="${p}.goal" style="width:auto"><option value="">Ligar a meta…</option>${goals.map(x => `<option value="${x.id}">${esc(x.title || 'Meta')}</option>`).join('')}</select>` : ''}
    <button class="x" data-a="del" data-p="cycles.${c}.tactics" data-id="${t.id}" title="Remover tactic">×</button></div>`;
}

V.semana = () => {
  const g = UI.g, c = cyc(g), w = wk(g), W = week(g), ts = tacticsOf(c, w);
  const scores = Array.from({ length: 12 }, (_, i) => score(G(c, i + 1)));
  return `
  <div class="weeknav"><button class="btn sm" data-a="wkStep" data-d="-1" ${g <= 0 ? 'disabled' : ''}>‹</button>
  <select data-a="wkSel" aria-label="Escolher a semana">${Array.from({ length: 52 }, (_, i) => `<option value="${i}" ${i === g ? 'selected' : ''}>${wLabel(i)}</option>`).join('')}</select>
  <button class="btn sm" data-a="wkStep" data-d="1" ${g >= 51 ? 'disabled' : ''}>›</button>
  ${curG() >= 0 && curG() <= 51 && curG() !== g ? `<button class="btn sm ghost" data-a="wkNow">esta semana</button>` : ''}</div>

  ${w === 13 ? `<div class="tip"><b>Week 13.</b> Sem tactics: revise o ciclo ${c + 1}, celebre o que funcionou e planeje o próximo. <button class="btn sm" data-a="tab" data-k="reviews">Abrir review do ciclo</button></div>` : ''}

  <div class="grid2">
    <div>
      <h2>ONE Thing da semana</h2>
      ${inp(`weeks.${g}.one`, 'Se eu fizer só isto, a semana valeu')}
      <h2>Tactics</h2>
      ${w === 13 ? '<div class="empty">—</div>' : ts.length ? tacList(c, w, ts) + scoreBox(g) : `<div class="empty">Nenhuma tactic para a semana ${w}. <button class="btn sm" data-a="openCyc" data-c="${c}">Planejar ciclo</button></div>`}
      <p class="hint">${B('12 Week Year')}O weekly score mede o que você controla: tactics feitas. 85% ou mais costuma bastar para atingir a meta.</p>
      <h2>Outros afazeres</h2>
      ${W.todos.map(t => `<div class="chk ${t.done ? 'done' : ''}" style="grid-template-columns:22px 1fr auto"><input type="checkbox" data-b="weeks.${g}.todos.#${t.id}.done" data-re ${t.done ? 'checked' : ''}>${inp(`weeks.${g}.todos.#${t.id}.t`, 'Afazer')}<button class="x" data-a="del" data-p="weeks.${g}.todos" data-id="${t.id}">×</button></div>`).join('')}
      <p style="margin-top:10px"><button class="btn sm" data-a="addTodo">+ Afazer</button> <span class="hint">Não entram no score.</span></p>
    </div>
    <div>
      <h2>Time blocking</h2>
      <p class="hint" style="margin:0 0 8px">${B('12 Week Year')}${B('The ONE Thing')}Marque na agenda antes que a semana marque você.</p>
      ${[['e', 'Strategic block', '3 h sem interrupções para a tactic mais importante'], ['b', 'Buffer blocks', '30–60 min por dia para e-mails e imprevistos'], ['x', 'Breakout block', '3 h livres para descansar e recarregar']].map(([k, n, d]) => `<label class="chk ${W.blocks[k] ? 'done' : ''}"><input type="checkbox" data-b="weeks.${g}.blocks.${k}" data-re ${W.blocks[k] ? 'checked' : ''}><span class="tx">${n}<br><span class="meta">${d}</span></span><span></span></label>`).join('')}
      <h2>Weekly review</h2>
      <p class="hint" style="margin:0 0 8px">15 a 30 min no fim da semana: score, aprender, planejar a próxima.</p>
      <label class="f">O que funcionou?</label>${ta(`weeks.${g}.rev.good`, '', 2)}
      <label class="f">O que travou? · prompt, ability ou motivation?</label>${ta(`weeks.${g}.rev.bad`, '', 2)}
      <label class="f">O que ajusto na próxima semana?</label>${ta(`weeks.${g}.rev.adj`, '', 2)}
      <h2>Ciclo ${c + 1} até agora</h2>
      ${bars(scores, w)}
    </div>
  </div>`;
};
function bars(sc, cur) {
  const W = 300, H = 100, bw = W / 12;
  let s = `<svg viewBox="0 0 ${W} ${H + 18}" style="width:100%;height:auto" role="img" aria-label="Weekly score por semana do ciclo">`;
  s += `<line x1="0" x2="${W}" y1="${H - H * .85}" y2="${H - H * .85}" stroke="var(--mut)" stroke-width=".6" stroke-dasharray="2 3"/><text x="${W - 2}" y="${H - H * .85 - 4}" font-size="8.5" text-anchor="end" fill="var(--mut)">85%</text>`;
  s += `<line x1="0" x2="${W}" y1="${H}" y2="${H}" stroke="var(--line)"/>`;
  sc.forEach((v, i) => {
    const h = v == null ? 0 : Math.max(1.5, H * v);
    s += `<rect x="${i * bw + 7}" y="${H - h}" width="${bw - 14}" height="${h}" fill="${v != null && v >= .85 ? 'var(--ac)' : 'var(--ink)'}" opacity="${v == null ? 0 : 1}"/>`;
    s += `<text x="${i * bw + bw / 2}" y="${H + 13}" font-size="8.5" text-anchor="middle" fill="${i + 1 === cur ? 'var(--ink)' : 'var(--mut)'}">${i + 1}</text>`;
  });
  return s + '</svg>';
}

V.habits = () => {
  const hs = activeHabits(), arch = S.habits.filter(h => h.arch);
  const recent = hs.filter(h => (today0() - new Date(h.created)) / DAY < 30).length;
  return `
  <h2>Tiny Habits recipes</h2>
  <p class="lead">${B('Tiny Habits')}<b>B = MAP</b>: Behavior acontece quando Motivation, Ability e Prompt convergem no mesmo momento. A recipe resolve os três: um <b>anchor</b> que já acontece, um <b>tiny behavior</b> (menos de 30 s) e uma <b>celebration</b> logo depois, para gerar <b>Shine</b>. ${B('Atomic Habits')}Cada registro é um vote na sua identity.</p>
  ${recent > 3 ? `<div class="tip">Você começou <b>${recent} hábitos</b> nos últimos 30 dias. O padrão é começar com 3 e acrescentar aos poucos, quando os primeiros já forem automáticos.</div>` : ''}
  ${UI.hf ? habitForm() : `<p><button class="btn pri" data-a="newHabit">+ Nova recipe</button></p>`}
  ${hs.map(habitCard).join('') || (UI.hf ? '' : '<div class="empty">Nenhum hábito ainda. Comece com algo ridiculamente pequeno.</div>')}
  ${arch.length ? `<h2>Pausados</h2>${arch.map(h => `<div class="row" style="padding:8px 0;border-bottom:1px solid var(--line);font-size:13.5px"><span style="flex:1">${esc(h.anchor)} → ${esc(h.tiny)}</span><button class="btn sm" data-a="unarch" data-id="${h.id}">Retomar</button><button class="x" data-a="delHabit" data-id="${h.id}" title="Excluir">×</button></div>`).join('')}` : ''}`;
};
function habitForm() {
  const f = UI.hf;
  const anchors = S.routines.filter(r => r.anchor);
  return `<div class="card ink" id="hform"><h3>${f.id ? 'Editar recipe' : 'Nova recipe'}</h3>
    <label class="f">Anchor · After I… (algo que você já faz todo dia)</label>
    <input type="text" data-hf="anchor" value="${esc(f.anchor)}" placeholder="ex.: puser a xícara de café na mesa" list="anc">
    <datalist id="anc">${anchors.map(r => `<option value="${esc(r.t)}">`).join('')}</datalist>
    <p class="hint">Use o <b>trailing edge</b> da rotina: em vez de “depois do café da manhã”, “depois de pôr a xícara na pia”. Prompts vagos (“quando der”) não funcionam.</p>
    <label class="f">Tiny behavior · I will…</label>
    <input type="text" data-hf="tiny" value="${esc(f.tiny)}" placeholder="ex.: abrir o caderno de croquis">
    <div class="row" style="margin-top:10px"><span class="hint" style="margin:0">Tipo:</span><div class="seg">${[['start', 'Starter step'], ['scale', 'Scaling back']].map(([k, n]) => `<button type="button" data-a="hfKind" data-k="${k}" aria-pressed="${f.kind === k}">${n}</button>`).join('')}</div></div>
    <label class="f">Celebration · to wire it in, I will…</label>
    <input type="text" data-hf="celeb" value="${esc(f.celeb)}" placeholder="ex.: dizer “Yes!” e sorrir" list="cel">
    <datalist id="cel">${S.celebs.map(c => `<option value="${esc(c)}">`).join('')}</datalist>
    <div class="grid2">
      <div><label class="f">Versão completa · onde quero chegar</label><input type="text" data-hf="full" value="${esc(f.full)}" placeholder="ex.: desenhar 20 min por dia"></div>
      <div><label class="f">Identity · vote para</label><select data-hf="idn"><option value="">—</option>${S.purpose.ids.filter(i => i.t.trim()).map(i => `<option value="${i.id}" ${f.idn === i.id ? 'selected' : ''}>${esc(i.t)}</option>`).join('')}</select></div>
    </div>
    <label class="f">Environment design · deixar à vista, tirar atrito</label>
    <input type="text" data-hf="env" value="${esc(f.env)}" placeholder="ex.: deixar o caderno aberto ao lado da cafeteira">
    <div class="row" style="margin-top:14px;font-size:13px">${[['loc', 'Mesmo lugar do anchor'], ['freq', 'Mesma frequência'], ['theme', 'Combina com o anchor']].map(([k, n]) => `<label class="row" style="gap:6px"><input type="checkbox" data-hf="${k}" ${f[k] ? 'checked' : ''}>${n}</label>`).join('')}</div>
    <p class="hint">Teste do dia mais difícil: você faria isto num dia cansado e corrido? Se não, encolha mais.</p>
    <div class="row" style="margin-top:16px"><button class="btn pri" data-a="saveHabit">Salvar recipe</button><button class="btn ghost" data-a="cancelHabit">Cancelar</button><span class="hint" style="margin:0">Dica: ensaie anchor → behavior → celebration 7 a 10 vezes agora.</span></div>
  </div>`;
}
function habitCard(h) {
  const t = today0(), days = Array.from({ length: 21 }, (_, i) => addD(t, i - 20));
  const n7 = days.slice(-7).filter(d => (h.log || {})[iso(d)]).length;
  const idn = S.purpose.ids.find(i => i.id === h.idn);
  return `<div class="habit">
    <div class="rec"><div><span>Anchor</span>${esc(h.anchor)}</div><div><span>Tiny behavior</span>${esc(h.tiny)}</div><div><span>Celebration</span>${esc(h.celeb || '—')}</div></div>
    <div class="ft">${h.full ? `<span class="pill">rumo a: ${esc(h.full)}</span>` : ''}${idn ? `<span class="pill ac">vote: ${esc(idn.t)}</span>` : ''}<span class="pill num">${n7}/7 nos últimos 7 dias</span></div>
    <div class="days">${days.map(d => { const k = iso(d), l = (h.log || {})[k] || 0; return `<button class="${l ? 'l' + l : ''} ${k === iso(t) ? 'today' : ''}" data-a="cyc" data-id="${h.id}" data-d="${k}" title="${d.toLocaleDateString('pt-BR')}: ${['vazio', 'tiny', 'extra credit'][l]}">${d.getDate()}</button>`; }).join('')}</div>
    <div class="ft"><button class="btn sm" data-a="editHabit" data-id="${h.id}">Editar</button><button class="btn sm" data-a="diag" data-id="${h.id}">${UI.diag === h.id ? 'Fechar troubleshooting' : 'Não está pegando?'}</button><button class="btn sm ghost" data-a="arch" data-id="${h.id}">Pausar</button></div>
    ${UI.diag === h.id ? diag(h) : ''}
  </div>`;
}
function diag(h) {
  return `<div class="diag">${B('Tiny Habits')}<b>Troubleshooting sem culpa</b>, nesta ordem (<i>prompt → ability → motivation</i>):
  <ol>
    <li><b>Prompt.</b> O anchor acontece todo dia, no mesmo lugar? Está preciso (trailing edge)? Experimente outro anchor ou ensaie 7–10 vezes com celebration.</li>
    <li><b>Ability.</b> Qual elo da <i>Ability Chain</i> pesa: tempo, dinheiro, esforço físico, esforço mental ou rotina? Faça scaling back, troque por um starter step, ou ajuste ferramenta e ambiente.</li>
    <li><b>Motivation</b> (por último). Você <i>quer</i> isto ou acha que <i>deveria</i>? Se for “should”, troque por outro golden behavior no Lab.</li>
  </ol>
  <label class="f">O que aprendi · o que vou mudar</label>${ta(`habits.#${h.id}.notes`, '', 2)}</div>`;
}

V.lab = () => `
  <div class="sub">${[['swarm', 'Swarm of Behaviors e Focus Map'], ['knot', 'Untangle a bad habit'], ['rout', 'Habits Scorecard'], ['cel', 'Celebrations']].map(([k, n]) => `<button data-a="lab" data-k="${k}" aria-pressed="${UI.lab === k}">${n}</button>`).join('')}</div>
  ${({ swarm: labSwarm, knot: labKnot, rout: labRout, cel: labCel })[UI.lab]()}`;

function labSwarm() {
  let sw = S.swarms.find(s => s.id === UI.sw) || S.swarms[S.swarms.length - 1];
  if (sw) UI.sw = sw.id;
  const TY = { u: 'one-time', h: 'new habit', s: 'stop' };
  return `<p class="lead">${B('Tiny Habits')}Da aspiration ao behavior. <b>1.</b> Escreva a aspiration. <b>2.</b> <i>Magic wand</i>: liste muitos behaviors (“ótimo, e o que mais?”). <b>3.</b> <b>Focus Map</b>: para cima = mais impacto; para a direita = “consigo me fazer fazer”. O canto azul são os <b>golden behaviors</b>.</p>
  <div class="row" style="margin-bottom:14px">${S.swarms.length ? `<select data-a="swSel" style="width:auto;max-width:340px">${S.swarms.map(s => `<option value="${s.id}" ${s.id === UI.sw ? 'selected' : ''}>${esc(s.asp || 'Swarm sem título')}</option>`).join('')}</select>` : ''}<button class="btn" data-a="newSwarm">+ Novo swarm</button>${sw ? `<button class="btn ghost" data-a="delSwarm">excluir este</button>` : ''}</div>
  ${!sw ? '<div class="empty">Crie um swarm a partir de uma aspiration (ex.: “dormir melhor”, “dominar o Rhino”).</div>' : `
  <label class="f">Aspiration</label>${inp(`swarms.#${sw.id}.asp`, 'Ex.: reduzir o estresse na faculdade')}
  <div class="row" style="margin:16px 0"><input type="text" id="swIn" placeholder="Um behavior específico (ex.: deixar o celular na cozinha às 23 h)"><select id="swTy" style="width:auto"><option value="h">new habit</option><option value="u">one-time</option><option value="s">stop</option></select><button class="btn pri" data-a="addSw">Adicionar</button></div>
  <div class="fmapw">
    <div class="fmap" id="fmap"><div class="gold"></div>
      <span class="ax" style="left:8px;top:6px">↑ more impact</span><span class="ax" style="left:8px;bottom:6px">less impact</span>
      <span class="ax" style="right:8px;bottom:6px">can do →</span><span class="ax" style="right:8px;top:6px;color:var(--ac)">golden</span>
      ${sw.items.filter(i => i.x != null).map(i => `<div class="chip ${i.x >= .5 && i.y >= .5 ? 'g' : ''}" data-chip="${i.id}" style="left:${i.x * 100}%;top:${(1 - i.y) * 100}%"><span class="ty">${TY[i.type]}</span>${esc(i.t)}</div>`).join('')}
    </div>
    <div class="tray">
      <div class="goalhdr" style="margin-top:0">Fora do mapa</div>
      ${sw.items.filter(i => i.x == null).map(i => `<div class="it"><span><span class="ty">${TY[i.type]}</span>${esc(i.t)}</span><span><button class="btn sm" data-a="place" data-id="${i.id}">No mapa</button><button class="x" data-a="del" data-p="swarms.#${sw.id}.items" data-id="${i.id}">×</button></span></div>`).join('') || '<p class="hint">Tudo posicionado.</p>'}
      <div class="goalhdr">Golden behaviors</div>
      ${sw.items.filter(i => i.x != null && i.x >= .5 && i.y >= .5).map(i => `<div class="it"><span>${esc(i.t)}</span><span><button class="btn sm" data-a="toHabit" data-id="${i.id}" title="Criar recipe">Habit</button><button class="btn sm" data-a="toTac" data-id="${i.id}" title="Virar tactic no ciclo atual">Tactic</button></span></div>`).join('') || '<p class="hint">Arraste para o canto superior direito.</p>'}
      <p class="hint">Fique com 2 ou 3 e esqueça o resto por enquanto. Arraste para fora do quadro para tirar do mapa.</p>
    </div>
  </div>`}`;
}
function labKnot() {
  const ST = [['', 'Estratégia…'], ['rem', 'Remover o prompt'], ['evi', 'Evitar o prompt'], ['dif', 'Dificultar (ability: tempo, esforço, dinheiro)'], ['mot', 'Reduzir a motivation'], ['red', 'Reduzir a ambição (3 dias, menos vezes)'], ['tro', 'Swap por um golden behavior']];
  return `<p class="lead">${B('Tiny Habits')}<b>Behavior Change Masterplan:</b> hábito ruim não se “quebra”, se desata, nó por nó, começando pelo <b>mais fácil</b>. Ordem: prompt → ability → motivation → reduzir a ambição → swap. ${B('Atomic Habits')}<i>Make it invisible, unattractive, difficult, unsatisfying.</i></p>
  ${S.knots.map(k => `<div class="card">
    <div class="row"><span class="hint" style="margin:0">Quero parar de</span>${inp(`knots.#${k.id}.g`, 'hábito geral (ex.: rolar o celular à noite)')}<button class="x" data-a="del" data-p="knots" data-id="${k.id}">×</button></div>
    <div class="goalhdr">Specific behaviors · comece pelo mais fácil</div>
    ${k.items.map(i => `<div class="chk ${i.done ? 'done' : ''}" style="grid-template-columns:22px 1fr 220px auto"><input type="checkbox" data-b="knots.#${k.id}.items.#${i.id}.done" data-re ${i.done ? 'checked' : ''}>${inp(`knots.#${k.id}.items.#${i.id}.t`, 'ex.: abrir o Instagram ao deitar')}<select data-b="knots.#${k.id}.items.#${i.id}.s">${ST.map(([v, n]) => `<option value="${v}" ${i.s === v ? 'selected' : ''}>${n}</option>`).join('')}</select><button class="x" data-a="del" data-p="knots.#${k.id}.items" data-id="${i.id}">×</button></div>`).join('')}
    <p style="margin-top:10px"><button class="btn sm" data-a="addKnotIt" data-id="${k.id}">+ Behavior</button></p>
  </div>`).join('') || '<div class="empty">Nada para desatar. Dica: antes, crie alguns hábitos bons em áreas tranquilas; muitos hábitos ruins perdem espaço sozinhos.</div>'}
  <p style="margin-top:14px"><button class="btn" data-a="addKnot">+ Hábito a desatar</button></p>`;
}
function labRout() {
  const W = [['m', 'Manhã'], ['d', 'Durante o dia'], ['n', 'Noite']];
  return `<p class="lead">${B('Atomic Habits')}<b>Habits Scorecard:</b> liste o que você já faz e marque se ajuda (+), atrapalha (−) ou é neutro (=). ${B('Tiny Habits')}Rotinas confiáveis viram <b>anchors</b> para novas recipes; marque-as.</p>
  ${W.map(([w, n]) => `<h2>${n}</h2>${S.routines.filter(r => r.w === w).map(r => `<div class="chk" style="grid-template-columns:1fr auto auto auto;align-items:center">${inp(`routines.#${r.id}.t`, 'ex.: escovar os dentes')}<div class="seg">${['+', '=', '−'].map(s => `<button data-a="rsc" data-id="${r.id}" data-s="${s}" aria-pressed="${r.s === s}">${s}</button>`).join('')}</div><label class="row" style="gap:4px;font-size:12px"><input type="checkbox" data-b="routines.#${r.id}.anchor" ${r.anchor ? 'checked' : ''}>anchor</label><button class="x" data-a="del" data-p="routines" data-id="${r.id}">×</button></div>`).join('')}<p style="margin-top:10px"><button class="btn sm" data-a="addRout" data-w="${w}">+ Rotina</button></p>`).join('')}`;
}
function labCel() {
  return `<p class="lead">${B('Tiny Habits')}<b>Emotions create habits.</b> A celebration precisa ser imediata e sentida, para gerar <b>Shine</b>. Descubra a sua: o que você faz quando recebe uma ótima notícia ou acerta uma bolinha de papel no lixo de longe?</p>
  ${S.celebs.map((c, i) => `<div class="row" style="margin-bottom:2px"><input type="text" data-cel="${i}" value="${esc(c)}"><button class="x" data-a="delCel" data-i="${i}">×</button></div>`).join('')}
  <p style="margin-top:12px"><button class="btn sm" data-a="addCel">+ Celebration</button> <button class="btn sm ghost" data-a="testCel">testar</button></p>
  <div class="tip" style="margin-top:22px"><b>Celebration Blitz:</b> 3 minutos arrumando o canto mais bagunçado, celebrando cada item guardado. No fim, perceba o que mudou no seu humor.</div>`;
}

V.reviews = () => `
  <h2>12-week review · Week 13</h2>
  <p class="lead">${B('12 Week Year')}Pausa antes do próximo ciclo: o que foi alcançado, o que aprendi, o que muda. E celebrar.</p>
  <div class="seg" style="margin-bottom:16px">${[0, 1, 2, 3].map(c => `<button data-a="selCyc" data-c="${c}" aria-pressed="${UI.c === c}">Ciclo ${c + 1}<small>execução ${pct(cycleAvg(c))}</small></button>`).join('')}</div>
  <div class="card ink">${[['got', 'O que alcancei? · metas, lag e lead indicators'], ['work', 'O que funcionou no meu system?'], ['learn', 'O que aprendi sobre mim?'], ['next', 'O que muda no próximo ciclo?'], ['party', 'Como vou celebrar?']].map(([k, n]) => `<label class="f">${n}</label>${ta(`cycles.${UI.c}.review.${k}`, '', 2)}`).join('')}</div>

  <h2>Annual Review</h2>
  <p class="lead">${B('Atomic Habits')}Três perguntas para fechar o ano.</p>
  <div class="card">${[['well', 'What went well this year?'], ['not', 'What didn’t go so well?'], ['learn', 'What did I learn?']].map(([k, n]) => `<label class="f">${n}</label>${ta(`annual.${k}`, '', 2)}`).join('')}</div>

  <h2>Integrity Report</h2>
  <p class="lead">${B('Atomic Habits')}No meio do ano: estou vivendo de acordo com meus values?</p>
  <div class="card">${[['vals', 'What are the core values that drive my life and work?'], ['live', 'How am I living and working with integrity right now?'], ['raise', 'How can I set a higher standard in the future?']].map(([k, n]) => `<label class="f">${n}</label>${ta(`integ.${k}`, '', 2)}`).join('')}</div>

  <h2>Seus dados</h2>
  <p class="lead">Tudo fica salvo apenas neste navegador, neste aparelho. Nada é enviado a servidor nenhum. Exporte um arquivo de vez em quando como cópia de segurança, ou para levar a outro aparelho. Limpar os dados do navegador apaga tudo, e o Safari pode apagar sozinho depois de 7 dias sem abrir o site.</p>
  <div class="row"><button class="btn pri" data-a="export">Exportar .json</button><button class="btn" data-a="import">Importar…</button><button class="btn" data-a="ics">Weekly reviews na agenda .ics</button><button class="btn" data-a="print">Imprimir</button><button class="btn ghost" data-a="reset">apagar tudo</button></div>
  <input type="file" id="file" accept="application/json,.json" hidden>
  <p class="hint">O arquivo .ics cria um lembrete de weekly review (domingo, 19 h) nas 52 semanas e marca as Week 13. Importe no Google Agenda ou no Calendário.</p>`;

// ---------- interações ----------
const A = {
  tab: e => go(e.dataset.k),
  log: e => { const h = S.habits.find(x => x.id === e.dataset.id), d = e.dataset.d, l = +e.dataset.l; h.log ||= {}; if (h.log[d] === l) delete h.log[d]; else { h.log[d] = l; celebrate(h); } save(); render(); },
  cyc: e => { const h = S.habits.find(x => x.id === e.dataset.id), d = e.dataset.d; h.log ||= {}; const n = ((h.log[d] || 0) + 1) % 3; if (n) { h.log[d] = n; if (n === 1) celebrate(h); } else delete h.log[d]; save(); render(); },
  tac: e => { const t = S.cycles[+e.dataset.c].tactics.find(x => x.id === e.dataset.id), w = +e.dataset.w; t.done ||= {}; if (e.checked) { t.done[w] = 1; celebrate(); } else delete t.done[w]; save(); render(); },
  del: e => { const arr = getP(e.dataset.p); const i = arr.findIndex(x => x.id === e.dataset.id); if (i >= 0) arr.splice(i, 1); save(); render(); },
  addId: () => { S.purpose.ids.push({ id: uid(), t: '' }); save(); render(); },
  wc: e => { UI.wc = +e.dataset.c; render(); },
  openCyc: e => { UI.c = +e.dataset.c; tlGo(tgtCycle(UI.c)); go('ciclos'); },
  selCyc: e => { UI.c = +e.dataset.c; if (UI.tab === 'ciclos') tlGo(tgtCycle(UI.c)); render(); },
  addGoal: () => { const C = S.cycles[UI.c]; if (C.goals.length < 3) C.goals.push({ id: uid(), title: '', area: '', lag: '', lead: '', why: '', costs: '', accept: false }); save(); render(); },
  delGoal: e => { const C = S.cycles[+e.dataset.c], id = e.dataset.id, g = C.goals.find(x => x.id === id); if (g.title && !confirm('Remover a meta “' + g.title + '” e as tactics dela?')) return; C.goals = C.goals.filter(x => x.id !== id); C.tactics = C.tactics.filter(t => t.goal !== id); save(); render(); },
  addTac: e => { S.cycles[+e.dataset.c].tactics.push({ id: uid(), goal: e.dataset.goal || '', text: '', week: 0, done: {} }); save(); render(); },
  swarmFrom: e => { const g = S.cycles[+e.dataset.c].goals.find(x => x.id === e.dataset.id); const s = { id: uid(), asp: g.title, items: [] }; S.swarms.push(s); UI.sw = s.id; UI.lab = 'swarm'; save(); go('lab'); },
  wkStep: e => { UI.g = clamp(UI.g + +e.dataset.d, 0, 51); UI.c = cyc(UI.g); if (level() === 'week') tlGo(tgtWeek(UI.g), 300); render(); },
  wkNow: () => { UI.g = curG(); UI.c = cyc(UI.g); tlGo(tgtWeek(UI.g)); render(); },
  addTodo: () => { week(UI.g).todos.push({ id: uid(), t: '', done: false }); save(); render(); },
  newHabit: () => { UI.hf = { anchor: '', tiny: '', celeb: '', full: '', idn: '', env: '', kind: 'scale' }; render(); },
  editHabit: e => { UI.hf = Object.assign({}, S.habits.find(x => x.id === e.dataset.id)); render(); $('#hform').scrollIntoView({ block: 'start' }); },
  hfKind: e => { UI.hf.kind = e.dataset.k; render(); },
  cancelHabit: () => { UI.hf = null; render(); },
  saveHabit: () => {
    const f = UI.hf; if (!f.anchor.trim() || !f.tiny.trim()) { toast('Preencha o anchor e o tiny behavior'); return; }
    if (f.id) Object.assign(S.habits.find(x => x.id === f.id), f);
    else S.habits.push(Object.assign({ id: uid(), created: iso(today0()), log: {}, arch: false, notes: '' }, f));
    UI.hf = null; save(); render(); toast('Recipe salva. Ensaie agora 7 a 10 vezes.');
  },
  diag: e => { UI.diag = UI.diag === e.dataset.id ? null : e.dataset.id; render(); },
  arch: e => { S.habits.find(x => x.id === e.dataset.id).arch = true; save(); render(); },
  unarch: e => { S.habits.find(x => x.id === e.dataset.id).arch = false; save(); render(); },
  delHabit: e => { if (!confirm('Excluir este hábito e o histórico dele?')) return; S.habits = S.habits.filter(x => x.id !== e.dataset.id); save(); render(); },
  lab: e => { UI.lab = e.dataset.k; render(); },
  newSwarm: () => { const s = { id: uid(), asp: '', items: [] }; S.swarms.push(s); UI.sw = s.id; save(); render(); },
  delSwarm: () => { if (!confirm('Excluir este swarm?')) return; S.swarms = S.swarms.filter(s => s.id !== UI.sw); UI.sw = null; save(); render(); },
  addSw: () => { const t = $('#swIn').value.trim(); if (!t) return; S.swarms.find(s => s.id === UI.sw).items.push({ id: uid(), t, type: $('#swTy').value, x: null, y: null }); save(); render(); $('#swIn').focus(); },
  place: e => { const it = S.swarms.find(s => s.id === UI.sw).items.find(i => i.id === e.dataset.id); it.x = .25 + Math.random() * .5; it.y = .25 + Math.random() * .5; save(); render(); },
  toHabit: e => { const it = S.swarms.find(s => s.id === UI.sw).items.find(i => i.id === e.dataset.id); UI.hf = { anchor: '', tiny: it.t, celeb: '', full: it.t, idn: '', env: '', kind: 'scale' }; go('habits'); },
  toTac: e => { const it = S.swarms.find(s => s.id === UI.sw).items.find(i => i.id === e.dataset.id); const c = clamp(cyc(Math.max(0, curG())), 0, 3); S.cycles[c].tactics.push({ id: uid(), goal: '', text: it.t, week: 0, done: {} }); save(); toast(`Tactic criada no ciclo ${c + 1}`); },
  addKnot: () => { S.knots.push({ id: uid(), g: '', items: [] }); save(); render(); },
  addKnotIt: e => { S.knots.find(k => k.id === e.dataset.id).items.push({ id: uid(), t: '', s: '', done: false }); save(); render(); },
  addRout: e => { S.routines.push({ id: uid(), t: '', w: e.dataset.w, s: '=', anchor: false }); save(); render(); },
  rsc: e => { S.routines.find(r => r.id === e.dataset.id).s = e.dataset.s; save(); render(); },
  addCel: () => { S.celebs.push(''); save(); render(); },
  delCel: e => { S.celebs.splice(+e.dataset.i, 1); save(); render(); },
  testCel: () => celebrate(),
  export: () => { dl(new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' }), `planta-do-ano-2027-${iso(today0())}.json`); try { localStorage.setItem(EXP, String(Date.now())); } catch (e) {} mini(); },
  import: () => $('#file').click(),
  ics: () => dl(new Blob([ics()], { type: 'text/calendar' }), 'planta-do-ano-2027-weekly-reviews.ics'),
  print: () => print(),
  reset: () => { if (confirm('Apagar todos os dados desta ferramenta neste navegador? Exporte antes se quiser guardar.') && confirm('Tem certeza? Não dá para desfazer.')) { S = blank(); try { localStorage.removeItem(KEY); } catch (e) {} render(); } }
};
function dl(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
function ics() {
  const p = n => String(n).padStart(2, '0'), d8 = d => `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`;
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Planta do Ano//2027//PT', 'CALSCALE:GREGORIAN'];
  for (let g = 0; g < 52; g++) {
    const sun = addD(weekStart(g), 6), c = cyc(g) + 1, w = wk(g);
    L.push('BEGIN:VEVENT', `UID:pa2027-rev-${g}@lucasdarochasilva.github.io`, `DTSTAMP:${stamp}`, `DTSTART:${d8(sun)}T190000`, `DTEND:${d8(sun)}T193000`,
      `SUMMARY:${w === 13 ? `12-week review · ciclo ${c} (Week 13)` : `Weekly review · C${c} S${w}`}`, `DESCRIPTION:Weekly score\\, o que aprendi e o plano da próxima semana.`, 'END:VEVENT');
  }
  L.push('END:VCALENDAR');
  return L.join('\r\n');
}

// eventos gerais
document.addEventListener('click', e => {
  const tl = e.target.closest('[data-tl]');
  if (tl) { if ($('#tlPlot').dataset.dragged) return; e.preventDefault(); return tlAction(tl); }
  const t = e.target.closest('[data-a]'); if (!t || t.tagName === 'SELECT' || t.type === 'range' || t.type === 'checkbox') return;
  const f = A[t.dataset.a]; if (f) { e.preventDefault(); f(t); }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.matches('input[type=checkbox][data-a]')) return A[t.dataset.a](t);
  if (t.dataset.a === 'wkSel') { UI.g = +t.value; UI.c = cyc(UI.g); if (level() === 'week') tlGo(tgtWeek(UI.g)); render(); return; }
  if (t.dataset.a === 'swSel') { UI.sw = t.value; render(); return; }
  if (t.dataset.a === 'wheel') { render(); return; }
  if (t.id === 'file' && t.files[0]) {
    t.files[0].text().then(txt => { const d = JSON.parse(txt); if (!d || d.v !== 1 || !d.cycles) throw 0; if (confirm('Substituir os dados atuais pelos do arquivo?')) { S = Object.assign(blank(), d); save(); render(); toast('Dados importados'); } }).catch(() => toast('Arquivo inválido'));
    t.value = ''; return;
  }
  if (t.dataset.b && (t.type === 'checkbox' || t.tagName === 'SELECT')) {
    setP(t.dataset.b, t.type === 'checkbox' ? t.checked : t.dataset.num != null ? +t.value : t.value);
    if (t.type === 'checkbox' && t.checked && t.dataset.re != null) celebrate();
    render();
  }
  if (t.dataset.hf != null && t.type === 'checkbox') UI.hf[t.dataset.hf] = t.checked;
  if (t.dataset.hf != null && t.tagName === 'SELECT') UI.hf[t.dataset.hf] = t.value;
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.b && (t.tagName === 'TEXTAREA' || t.type === 'text')) setP(t.dataset.b, t.value);
  if (t.dataset.hf != null && t.type === 'text') UI.hf[t.dataset.hf] = t.value;
  if (t.dataset.cel != null) { S.celebs[+t.dataset.cel] = t.value; save(); }
  if (t.dataset.a === 'wheel') {
    (S.wheel[UI.wc] ||= {})[t.dataset.k] = +t.value; save();
    $('#wv-' + t.dataset.k).textContent = +t.value || '—';
    $('#radar').innerHTML = radar(AREAS.map(([k]) => +S.wheel[UI.wc][k] || 0));
  }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.id === 'swIn') A.addSw();
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role=button][data-a]')) { e.preventDefault(); A[e.target.dataset.a](e.target); }
});

// arrastar no Focus Map
let drag = null;
document.addEventListener('pointerdown', e => {
  const c = e.target.closest('.chip'); if (!c) return;
  drag = { el: c, id: c.dataset.chip }; c.setPointerCapture(e.pointerId); e.preventDefault();
});
document.addEventListener('pointermove', e => {
  if (!drag) return; const r = $('#fmap').getBoundingClientRect();
  drag.el.style.left = (e.clientX - r.left) + 'px'; drag.el.style.top = (e.clientY - r.top) + 'px';
  const x = (e.clientX - r.left) / r.width, y = 1 - (e.clientY - r.top) / r.height;
  drag.el.classList.toggle('g', x >= .5 && y >= .5);
});
document.addEventListener('pointerup', e => {
  if (!drag) return; const r = $('#fmap').getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width, y = 1 - (e.clientY - r.top) / r.height;
  const it = S.swarms.find(s => s.id === UI.sw).items.find(i => i.id === drag.id);
  if (x < -.04 || x > 1.04 || y < -.04 || y > 1.04) { it.x = it.y = null; }
  else { it.x = clamp(x, .03, .97); it.y = clamp(y, .03, .97); }
  drag = null; save(); render();
});

render();
})();
