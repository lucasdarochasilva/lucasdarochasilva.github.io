// Year Map 2027 (em PT: Mapa do Ano 2027) · ferramenta de planejamento anual (antes "Planta do Ano")
// Conceitos dos livros: em PT aparecem traduzidos; em EN, com os nomes originais:
//   The ONE Thing: Focusing Question, Goal Setting to the Now, time blocking
//   The 12 Week Year: 12-week goals, tactics, lead/lag indicators, weekly score (85%), Week 13
//   Atomic Habits: identity, votes, Habits Scorecard, never miss twice, Integrity Report, Annual Review
//   Tiny Habits: B=MAP, recipes (anchor, tiny behavior, celebration), Shine, Swarm of Behaviors, Focus Map
// Idioma: segue o seletor PT/EN do site (assets/lang.js). Todo texto passa por L('português', 'English').
// Dados só em localStorage (chave KEY, a mesma desde a primeira versão). Exportar/importar em JSON.
(() => {
'use strict';
const KEY = 'plantaano2027_v1';
const START = new Date(2027, 0, 4); // 1ª segunda-feira de 2027; 52 semanas até 2 jan 2028
const DAY = 864e5;
const EN = () => !!window.siteLang && siteLang() === 'en';
const L = (pt, en) => EN() ? en : pt;
const AREAS = [['esp','Espiritual','Spiritual'],['sau','Saúde','Health'],['rel','Relações','Relationships'],['pes','Pessoal e lazer','Personal and leisure'],['car','Carreira e estudos','Career and studies'],['fin','Finanças','Finances'],['com','Comunidade','Community']];
const AN = a => L(a[1], a[2]);
const CELEBS_PT = ['Dizer “Yes!” com um soco no ar','Sorrir e pensar: mandei bem','Polegar para cima','Cantarolar um trecho animado','Respirar fundo e sentir o feito','Imaginar aplausos','Dizer “Vitória!”'];
const CELEBS_EN = ['Say “Yes!” with a fist pump','Smile and think: I nailed it','Thumbs up','Hum an upbeat tune','Take a deep breath and feel it','Imagine applause','Say “Victory!”'];
const MES = () => L('jan fev mar abr mai jun jul ago set out nov dez', 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec').split(' ');
const MES_L = () => L('janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro', 'January February March April May June July August September October November December').split(' ');
const SEM = () => L('dom seg ter qua qui sex sáb', 'Sun Mon Tue Wed Thu Fri Sat').split(' ');
const LOC = () => L('pt-BR', 'en-US');

// ---------- utilidades ----------
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Math.random().toString(36).slice(2, 9);
const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const addD = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const fmt = d => EN() ? `${MES()[d.getMonth()]} ${d.getDate()}` : `${d.getDate()} ${MES()[d.getMonth()]}`;
const today0 = () => { const t = new Date(); return new Date(t.getFullYear(), t.getMonth(), t.getDate()); };
const dOff = d => Math.round((d - START) / DAY);           // dias desde 4 jan 2027
const weekStart = g => addD(START, 7 * g);
const cyc = g => Math.floor(g / 13);
const wk = g => g % 13 + 1;
const G = (c, w) => c * 13 + w - 1;
const curG = () => Math.floor(dOff(today0()) / 7);
const CY = n => L('Ciclo ', 'Cycle ') + n;
const WK = n => L('Semana ', 'Week ') + n;
const wLabel = g => `${CY(cyc(g)+1)} · ${WK(wk(g))} — ${fmt(weekStart(g))} ${L('a', 'to')} ${fmt(addD(weekStart(g), 6))}`;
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
    weeks: {}, days: {}, habits: [], routines: [], celebs: (EN() ? CELEBS_EN : CELEBS_PT).slice(),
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
// há dados de verdade? (abrir uma aba cria registros vazios; a lista de celebrations já vem preenchida)
const filled = o => o == null ? false : typeof o === 'string' ? !!o.trim() : typeof o === 'number' ? o !== 0 : typeof o === 'boolean' ? o : Object.values(o).some(filled);
const hasData = () => Object.entries(S).some(([k, v]) => k !== 'v' && k !== 'celebs' && filled(v));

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
const TABS = () => [['hoje', L('Hoje', 'Today')], ['purpose', L('Propósito', 'Purpose')], ['vision', L('Visão', 'Vision')], ['one', L('Única Coisa 2027', 'ONE Thing 2027')], ['ciclos', L('Ano de 12 Semanas', '12 Week Year')], ['semana', L('Semana', 'Week')], ['habits', L('Micro-hábitos', 'Tiny Habits')], ['lab', L('Laboratório', 'Lab')], ['reviews', L('Revisões e dados', 'Reviews & data')]];
const UI = { tab: location.hash.slice(1) || 'hoje', c: 0, g: 0, wc: 0, lab: 'swarm', sw: null, hf: null, diag: null };
{ const g = clamp(curG(), 0, 51); UI.g = g; UI.c = cyc(g); UI.wc = UI.c; }
if (!TABS().some(t => t[0] === UI.tab)) UI.tab = 'hoje';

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
  const ln = [['m', L('Meses', 'Months'), 24], ['c', L('Ciclos', 'Cycles'), 30], ['w', L('Semanas', 'Weeks'), 28], ['d', lv === 'week' ? L('Dias', 'Days') : L('Hábitos', 'Habits'), lv === 'week' ? 50 : 22]];
  for (let i = 0; i < nGoals; i++) ln.push(['g' + i, L('Meta ', 'Goal ') + (i + 1), 42]);
  return ln;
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
  const SW = L('S', 'W'); // letra curta de "semana"
  // meses
  for (let m = 0; m < 13; m++) {
    const d0 = dOff(new Date(2027, m, 1)), d1 = dOff(new Date(2027, m + 1, 1));
    if (!vis(d0, d1)) continue;
    o += box('m', Math.max(d0, YEAR_V[0]), Math.min(d1, YEAR_V[1]), 'mo', w => w > 110 ? `${MES_L()[m % 12]} ${2027 + Math.floor(m / 12)}` : w > 28 ? MES()[m % 12] : MES()[m % 12][0], `data-tl="month" data-i="${m}"`);
  }
  // ciclos (12 semanas) e semana 13
  const cg = cyc(clamp(Math.floor(focusCenter() / 7), 0, 51));
  for (let c = 0; c < 4; c++) {
    const d0 = c * 91, d1 = d0 + 84;
    const gs = S.cycles[c].goals.filter(x => x.title.trim()).length;
    o += box('c', d0, d1, 'cy' + (lv !== 'year' && c === cg ? ' on' : ''), w => w > 230 ? `<span>${CY(c + 1)}</span><span style="color:var(--mut)">${fmt(weekStart(G(c, 1)))} – ${fmt(addD(weekStart(G(c, 12)), 6))}${gs ? ` · ${gs} ${L('meta', 'goal')}${gs > 1 ? 's' : ''}` : ''}</span>` : w > 60 ? CY(c + 1) : `C${c + 1}`, `data-tl="cycle" data-i="${c}" title="${CY(c + 1)}: ${L('aproximar', 'zoom in')}"`);
    o += box('c', d1, d1 + 7, 'c13', w => w > 120 ? L('Semana 13 · revisão', 'Week 13 · review') : w > 26 ? SW + '13' : '', `data-tl="week" data-i="${G(c, 13)}" title="${L('Semana 13 do ciclo ', 'Week 13 of cycle ')}${c + 1}"`);
  }
  // semanas
  for (let g = 0; g < 52; g++) {
    const d0 = g * 7; if (!vis(d0, d0 + 7)) continue;
    const sc0 = score(g), w13 = wk(g) === 13, sc = sc0 != null && (sc0 > 0 || g <= curG()) ? sc0 : null; // semana futura sem nada feito fica neutra
    const bg = sc == null || w13 ? '' : `background:color-mix(in srgb,${sc >= .85 ? 'var(--ac)' : 'var(--ink)'} ${Math.round(8 + sc * 62)}%,transparent);`;
    const hit = sc != null && sc >= .5 && !w13;
    const dm = d => EN() ? `${d.getMonth() + 1}/${d.getDate()}` : `${d.getDate()}/${d.getMonth() + 1}`;
    o += box('w', d0, d0 + 7, `wk${g === UI.g ? ' sel' : ''}${hit ? ' hit' : ''}`, w => w > 150 ? `${SW}${wk(g)} · ${fmt(weekStart(g))}–${fmt(addD(weekStart(g), 6))}${sc != null ? ' · ' + pct(sc) : ''}` : w > 62 ? `${SW}${wk(g)} · ${dm(weekStart(g))}` : w > 16 ? wk(g) : '', `data-tl="week" data-i="${g}" title="${wLabel(g)}${sc != null ? L(' · nota semanal ', ' · weekly score ') + pct(sc) : ''}"`, bg);
  }
  // dias: densidade de hábitos; aproximado, mostra data e a ONE Thing do dia
  if (ppd > .6) {
    const i0 = Math.max(-3, Math.floor(TL.a)), i1 = Math.min(366, Math.ceil(TL.b));
    for (let d = i0; d < i1; d++) {
      const dt = addD(START, d), k = iso(dt), r = habitRatio(k), we = dt.getDay() === 0 || dt.getDay() === 6;
      const one = (S.days[k] && S.days[k].one) || '';
      const bg = r ? `background:color-mix(in srgb,var(--ac) ${lv === 'week' ? Math.round(6 + r * 16) : Math.round(15 + r * 55)}%,transparent);` : '';
      o += box('d', d, d + 1, 'dy' + (we ? ' we' : ''), w => w > 90 ? `<span>${SEM()[dt.getDay()]} ${dt.getDate()}</span>${one ? `<small>${esc(one)}</small>` : ''}` : w > 30 ? `${dt.getDate()}` : '', `title="${dt.toLocaleDateString(LOC(), { weekday: 'long', day: 'numeric', month: 'long' })}${one ? ' — ' + esc(one) : ''}"`, bg + (ppd < 14 ? 'border-left:0;' : ''));
    }
  }
  // metas: barra no ciclo, com marcadores de execução por semana
  lanes.filter(l => l[0][0] === 'g').forEach(([k]) => {
    const i = +k.slice(1);
    for (let c = 0; c < 4; c++) {
      const goal = S.cycles[c].goals[i], d0 = c * 91, d1 = d0 + 84;
      if (!goal) { if (i === 0 && vis(d0, d1)) o += box(k, d0, d1, 'go empty', w => w > 120 ? L('sem meta · clique para planejar', 'no goal · click to plan') : '', `data-tl="goal" data-c="${c}"`); continue; }
      const ts = S.cycles[c].tactics.filter(t => t.goal === goal.id);
      const area = AREAS.find(x => x[0] === goal.area);
      o += box(k, d0, d1, 'go', w => `<span>${esc(goal.title || L('Meta sem título', 'Untitled goal'))}</span>${w > 220 && lv !== 'week' ? `<i>${[area && AN(area), goal.lag && L('resultado: ', 'lag: ') + esc(goal.lag), goal.lead && L('execução: ', 'lead: ') + esc(goal.lead)].filter(Boolean).join(' · ')}</i>` : ''}`, `data-tl="goal" data-c="${c}" title="${esc(goal.title)}"`);
      for (let w = 1; w <= 12; w++) {
        const list = ts.filter(t => t.week === 0 || t.week === w); if (!list.length) continue;
        const dn = list.filter(t => t.done && t.done[w]).length, x0 = X(d0 + (w - 1) * 7) + 3, x1 = X(d0 + w * 7) - 3;
        if (x1 < 0 || x0 > W || x1 - x0 < 2) continue;
        o += `<div class="tk${dn / list.length >= .85 ? ' hit' : ''}" style="left:${x0}px;width:${x1 - x0}px;top:${Y[k][0] + Y[k][1] - 7}px"><b style="width:${dn / list.length * 100}%"></b></div>`;
        // aproximado na semana: as tactics aparecem e podem ser marcadas aqui mesmo
        if (Math.min(x1, W) - Math.max(x0, 0) > 240) o += `<div class="e tt" style="left:${Math.max(x0, 0)}px;width:${Math.min(x1, W) - Math.max(x0, 0)}px;top:${Y[k][0] + 20}px;height:15px">${list.map(t => { const d = t.done && t.done[w]; return `<button data-tl="tac" data-c="${c}" data-id="${t.id}" data-w="${w}" class="${d ? 'ok' : ''}" title="${L('Marcar tática', 'Check tactic')}">${d ? '✓' : '○'} ${esc(t.text || L('tática', 'tactic'))}</button>`; }).join('')}</div>`;
      }
    }
  });
  // hoje
  const td = dOff(today0());
  if (td >= TL.a && td <= TL.b) o += `<div class="now" style="left:${X(td + .5)}px"><span>${L('hoje', 'today')}</span></div>`;

  plot.innerHTML = o;
  // trilha e controles
  const fc = focusCenter(), fg = clamp(Math.floor(fc / 7), 0, 51), fcyc = cyc(fg);
  let cr = `<button data-tl="year" class="${lv === 'year' ? 'cur' : ''}">2027</button>`;
  if (td < 0 && lv === 'year') cr += `<span style="color:var(--ac)">· ${L(`começa em ${-td} dias`, `starts in ${-td} days`)}</span>`;
  if (lv !== 'year') cr += `<span>›</span><button data-tl="cycle" data-i="${fcyc}" class="${lv === 'cycle' ? 'cur' : ''}">${CY(fcyc + 1)} · ${fmt(weekStart(G(fcyc, 1)))} – ${fmt(addD(weekStart(G(fcyc, 13)), 6))}</button>`;
  if (lv === 'week') cr += `<span>›</span><span class="cur">${WK(wk(fg))}${wk(fg) === 13 ? L(' (revisão)', ' (review)') : ''} · ${fmt(weekStart(fg))} – ${fmt(addD(weekStart(fg), 6))}</span><button class="open" data-tl="openweek" data-i="${fg}">${L('abrir plano da semana →', 'open week plan →')}</button>`;
  $('#tlCrumb').innerHTML = cr;
  $('#tlCtl').innerHTML = `<button data-tl="year" aria-pressed="${lv === 'year'}">${L('Ano', 'Year')}</button><button data-tl="cycle" data-i="${fcyc}" aria-pressed="${lv === 'cycle'}">${L('Ciclo', 'Cycle')}</button><button data-tl="week" data-i="${fg}" aria-pressed="${lv === 'week'}">${L('Semana', 'Week')}</button><button data-tl="prev" ${lv === 'year' ? 'disabled' : ''} aria-label="${L('Anterior', 'Previous')}">‹</button><button data-tl="next" ${lv === 'year' ? 'disabled' : ''} aria-label="${L('Próximo', 'Next')}">›</button><button data-tl="zout" aria-label="${L('Afastar', 'Zoom out')}">−</button><button data-tl="zin" aria-label="${L('Aproximar', 'Zoom in')}">+</button><button data-tl="today">${L('Hoje', 'Today')}</button>`;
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
  $('#tabs').innerHTML = TABS().map(([k, n], i) => `<li><button role="tab" data-a="tab" data-k="${k}" aria-selected="${UI.tab === k}"><span class="k">0${i + 1}</span><span>${n}</span></button></li>`).join('');
}
function mini() {
  const g = curG(), el = $('#mini'); if (!el) return;
  let s;
  if (g < 0) s = L(`O ano começa em <b>${-dOff(today0())} dias</b> (seg, 4 jan). Bom momento para montar a base.`, `The year starts in <b>${-dOff(today0())} days</b> (Mon, Jan 4). A good time to build the base.`);
  else if (g > 51) s = L('O ano de 2027 terminou. Hora da revisão anual.', 'The 2027 year is over. Time for the Annual Review.');
  else { const sc = score(g); s = `${L('Agora', 'Now')}: <b>${L('ciclo', 'cycle')} ${cyc(g) + 1}, ${L('semana', 'week')} ${wk(g)}</b>.${sc != null ? ` ${L('Nota semanal', 'Weekly score')}: <b>${pct(sc)}</b>.` : ''}`; }
  const de = daysSinceExport(), late = hasData() && (de == null || de >= 30);
  el.innerHTML = s + `<br><br>${L('Micro-hábitos ativos', 'Active tiny habits')}: <b>${activeHabits().length}</b>` + (late ? `<br><br>${L('Cópia de segurança', 'Backup')}: <b>${de == null ? L('nenhuma ainda', 'none yet') : L(`há ${de} dias`, `${de} days ago`)}</b>. <button class="lnk" data-a="export">${L('Exportar agora', 'Export now')}</button>` : '');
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
    if (!t && el.type === 'range' && prev) t = L('Nota de 0 a 10: ', 'Score from 0 to 10: ') + prev.textContent;
    if (!t && el.type === 'checkbox') t = L('Feito', 'Done');
    if (!t && row) { const l = row.querySelector('.l,label.f'); if (l) t = l.textContent; }
    if (!t) t = el.placeholder || '';
    if (t) el.setAttribute('aria-label', t.trim());
  });
}
const BK = { 'The ONE Thing': 'A Única Coisa', '12 Week Year': 'O Ano de 12 Semanas', 'Atomic Habits': 'Hábitos Atômicos', 'Tiny Habits': 'Micro-hábitos' };
const B = k => `<span class="book">${L(BK[k] || k, k)}</span>`;
const inp = (path, ph = '', cls = '') => `<input type="text" class="${cls}" data-b="${path}" value="${esc(getP(path))}" placeholder="${esc(ph)}">`;
const ta = (path, ph = '', rows = 3) => `<textarea data-b="${path}" rows="${rows}" placeholder="${esc(ph)}">${esc(getP(path))}</textarea>`;
const areaSel = path => `<select data-b="${path}"><option value="">${L('Área…', 'Area…')}</option>${AREAS.map(a => `<option value="${a[0]}" ${getP(path) === a[0] ? 'selected' : ''}>${AN(a)}</option>`).join('')}</select>`;

function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 1900);
}
function celebrate(h) {
  const c = (h && h.celeb) || S.celebs[Math.floor(Math.random() * S.celebs.length)] || L('Mandou bem!', 'Well done!');
  toast(L('Feito. Celebre: ', 'Done. Celebrate: ') + c);
}

const V = {};

V.hoje = () => {
  const g = curG(), pre = g < 0, gg = clamp(g, 0, 51), c = cyc(gg), t = iso(today0());
  const steps = [
    ['purpose', L('Escrever seu propósito (o grande porquê)', 'Write your Purpose (your big why)'), !!S.purpose.why.trim()],
    ['purpose', L('Declarar pelo menos uma identidade', 'Declare at least one Identity'), S.purpose.ids.some(i => i.t.trim())],
    ['vision', L('Visão “um dia” em 3 áreas ou mais', '“Someday” vision in 3 or more areas'), AREAS.filter(([k]) => (S.vision[k]?.someday || '').trim()).length >= 3],
    ['vision', L('Dar notas à roda da vida do ciclo 1', 'Score the wheel of life for cycle 1'), Object.keys(S.wheel[0]).length > 0],
    ['one', L('Definir a Única Coisa de 2027', 'Set your ONE Thing for 2027'), !!S.year.one.trim()],
    ['ciclos', L('Definir 1 a 3 metas de 12 semanas do ciclo 1', 'Set 1 to 3 12-week goals for cycle 1'), S.cycles[0].goals.some(x => x.title.trim())],
    ['ciclos', L('Desdobrar as metas em táticas (3 ou mais)', 'Break the goals into tactics (3 or more)'), S.cycles[0].tactics.filter(x => x.text.trim()).length >= 3],
    ['habits', L('Criar 1 a 3 micro-hábitos', 'Create 1 to 3 tiny habits'), activeHabits().length >= 1],
    ['semana', L('Planejar a semana 1 (Única Coisa da semana)', 'Plan week 1 (the week’s ONE Thing)'), !!(S.weeks[0]?.one || '').trim()]
  ];
  const done = steps.filter(s => s[2]).length;
  const goals = S.cycles[c].goals.filter(x => x.title.trim());
  const ts = tacticsOf(c, wk(gg));
  const hs = activeHabits();
  const yest = iso(addD(today0(), -1));
  const n = -dOff(today0());
  return `
  ${pre ? `<div class="tip">${L(`<b>Faltam ${n} dias para o ano começar</b> (segunda, 4 de janeiro de 2027). Os quatro ciclos de 12 semanas, cada um seguido da Semana 13 de revisão, vão até 2 de janeiro de 2028. Use estes dias para montar a base, de cima para baixo.`,
    `<b>${n} days until the year starts</b> (Monday, January 4, 2027). The four 12-week cycles, each followed by a Week 13 for review, run until January 2, 2028. Use these days to build the base, from the top down.`)}</div>` :
  g > 51 ? `<div class="tip">${L('O ano de planejamento terminou. Vá em <b>Revisões</b> e faça a revisão anual.', 'The planning year is over. Go to <b>Reviews</b> and do the Annual Review.')}</div>` :
  `<div class="tip">${L('Hoje', 'Today')}: <b>${L('ciclo', 'cycle')} ${c + 1}, ${L('semana', 'week')} ${wk(g)}</b>${wk(g) === 13 ? L(' — Semana 13: sem táticas novas; revise o ciclo e celebre.', ' — Week 13: no new tactics; review the cycle and celebrate.') : ''}</div>`}

  ${done < steps.length ? `<h2>${L('Primeiros passos', 'First steps')} · ${done} ${L('de', 'of')} ${steps.length}</h2>
  <ol class="steps">${steps.map(([k, nm, ok], i) => `<li class="${ok ? 'ok' : ''}"><span class="ck num">${ok ? '✓' : String(i + 1).padStart(2, '0')}</span><span class="t">${nm}</span><button class="btn sm ghost" data-a="tab" data-k="${k}">${L('abrir →', 'open →')}</button></li>`).join('')}</ol>` : ''}

  <h2>${L('Metas até o agora', 'Goal Setting to the Now')}</h2>
  <p class="lead">${B('The ONE Thing')}${L('<b>Pergunta Foco:</b> <i>Qual é a única coisa que eu posso fazer que, ao fazê-la, torna todo o resto mais fácil ou desnecessário?</i>', '<b>Focusing Question:</b> <i>What’s the ONE Thing I can do such that by doing it everything else will be easier or unnecessary?</i>')}</p>
  <div class="ladder">
    ${lad(L('Um dia', 'Someday'), S.year.someday)}
    ${lad(L('Em 5 anos', '5 years'), S.year.five)}
    ${lad(L('Este ano', 'This year'), S.year.one)}
    <div class="r"><span class="l">${L('Estas 12 semanas', 'This 12 weeks')}</span><span class="v ${goals.length ? '' : 'none'}">${goals.length ? goals.map(x => esc(x.title)).join(' · ') : L('Defina as metas no Ano de 12 Semanas', 'Set the goals in 12 Week Year')}</span></div>
    <div class="r ${pre ? '' : 'now'}"><span class="l">${L('Esta semana', 'This week')}</span>${inp(`weeks.${gg}.one`, L('Única Coisa desta semana…', 'This week’s ONE Thing…'))}</div>
    <div class="r now"><span class="l">${L('Hoje', 'Today')}</span>${inp(`days.${t}.one`, L('Única Coisa de hoje (faça cedo, num bloco de tempo)…', 'Today’s ONE Thing (do it early, in a time block)…'))}</div>
  </div>

  <div class="grid2" style="margin-top:12px">
    <div>
      <h2>${L('Micro-hábitos de hoje', 'Today’s tiny habits')}</h2>
      ${hs.length ? hs.map(h => {
        const l = (h.log || {})[t] || 0, missY = !(h.log || {})[yest] && h.created < yest;
        return `<div class="chk ${l ? 'done' : ''}" style="grid-template-columns:1fr auto">
          <div><div class="anc">${esc(h.anchor)} → <b>${esc(h.tiny)}</b></div>
          ${missY && !l ? `<div class="meta">${L('Ontem ficou em branco. <b>Nunca falhe duas vezes</b>: hoje vale a versão mínima.', 'Yesterday was blank. <b>Never miss twice</b>: today the tiny version counts.')}</div>` : ''}</div>
          <div class="dobtn"><button class="btn sm ${l === 1 ? 'on' : ''}" data-a="log" data-id="${h.id}" data-d="${t}" data-l="1" title="${L('Fiz a versão mínima', 'I did the tiny version')}">${L('Mínimo', 'Tiny')}</button><button class="btn sm ${l === 2 ? 'on' : ''}" data-a="log" data-id="${h.id}" data-d="${t}" data-l="2" title="${L('Fiz mais que a versão mínima', 'I did more than the tiny version')}">${L('Extra', 'Extra credit')}</button></div>
        </div>`;
      }).join('') : `<div class="empty">${L('Nenhum hábito ainda.', 'No habits yet.')} <button class="btn sm" data-a="tab" data-k="habits">${L('Criar receita', 'Create recipe')}</button></div>`}
      <p class="hint">${B('Tiny Habits')}${L('A versão mínima conta como sucesso completo. Fazer mais é bônus.', 'The tiny version counts as full success. Extra credit is a bonus.')}</p>
    </div>
    <div>
      <h2>${L('Táticas da semana', 'Tactics for week')} ${pre ? '1' : wk(gg)}</h2>
      ${wk(gg) === 13 ? `<div class="empty">${L('Semana 13: revisão e celebração.', 'Week 13: review and celebration.')}</div>` : ts.length ? tacList(c, wk(gg), ts) + scoreBox(gg) : `<div class="empty">${L('Sem táticas nesta semana.', 'No tactics this week.')} <button class="btn sm" data-a="tab" data-k="ciclos">${L('Planejar ciclo', 'Plan cycle')}</button></div>`}
    </div>
  </div>
  <p class="note" style="margin-top:40px">${B('Tiny Habits')}<b>${L('As pessoas mudam melhor se sentindo bem, não se sentindo mal.', 'People change best by feeling good, not by feeling bad.')}</b> ${L('Se algo não aconteceu, ajuste o design; não se culpe.', 'If something didn’t happen, adjust the design; don’t blame yourself.')}</p>`;
};
const lad = (l, v) => `<div class="r"><span class="l">${l}</span><span class="v ${v ? '' : 'none'}">${v ? esc(v) : L('Ainda em branco', 'Still blank')}</span></div>`;

function tacList(c, w, ts) {
  const byGoal = {};
  ts.forEach(t => (byGoal[t.goal || ''] ||= []).push(t));
  return Object.entries(byGoal).map(([gid, list]) => {
    const goal = S.cycles[c].goals.find(x => x.id === gid);
    return `<div class="goalhdr">${goal ? esc(goal.title || L('Meta sem título', 'Untitled goal')) : L('Sem meta', 'No goal')}</div>` + list.map(t => {
      const d = !!(t.done && t.done[w]);
      return `<label class="chk ${d ? 'done' : ''}"><input type="checkbox" data-a="tac" data-c="${c}" data-id="${t.id}" data-w="${w}" ${d ? 'checked' : ''}><span class="tx">${esc(t.text || L('(tática sem texto)', '(tactic without text)'))}</span><span class="meta">${t.week === 0 ? L('toda semana', 'every week') : ''}</span></label>`;
    }).join('');
  }).join('');
}
function scoreBox(g) {
  const s = score(g); if (s == null) return '';
  const hit = s >= .85;
  return `<div style="margin-top:18px"><div class="score ${hit ? 'hit' : ''}"><b>${pct(s)}</b><span class="hint" style="margin:0">${L('Nota semanal.', 'Weekly score.')} ${hit ? L('Semana vencida: celebre.', 'Week won: celebrate.') : L('Alvo: 85% das táticas.', 'Target: 85% of tactics.')}</span></div><div class="bar85 ${hit ? 'hit' : ''}"><i style="width:${s * 100}%"></i><s></s></div></div>`;
}

V.purpose = () => `
  <h2>${L('Propósito', 'Purpose')}</h2>
  <p class="lead">${B('The ONE Thing')}${L('O propósito é a bússola: mostra para onde ir quando não se sabe o que fazer.', 'Purpose is the compass: it shows where to go when you don’t know what to do.')} ${B('12 Week Year')}${L('Sem conexão emocional com a visão, o plano não resiste à primeira semana difícil.', 'Without an emotional connection to the vision, the plan won’t survive the first hard week.')}</p>
  <div class="card ink"><label class="f">${L('Meu grande porquê', 'My big why')}</label>${ta('purpose.why', L('O que dá sentido à minha vida? Por que acordo para fazer o que faço?', 'What gives my life meaning? Why do I get up to do what I do?'), 4)}
  <label class="f">${L('Valores · um por linha', 'Values · one per line')}</label>${ta('purpose.values', L('Ex.: Honestidade\nCuriosidade\nCuidado', 'E.g. Honesty\nCuriosity\nCare'), 4)}</div>

  <h2>${L('Identidade', 'Identity')}</h2>
  <p class="lead">${B('Atomic Habits')}<b>${L('Cada ação é um voto no tipo de pessoa que você quer se tornar.', 'Every action is a vote for the type of person you wish to become.')}</b> ${L('Cada registro de hábito ligado a uma identidade conta um voto.', 'Each habit log tied to an identity counts as a vote.')} ${B('Tiny Habits')}${L('Pequenos sucessos mudam como você se vê.', 'Small successes change how you see yourself.')}</p>
  ${S.purpose.ids.map(i => `<div class="row" style="margin-bottom:6px"><span class="hint" style="margin:0;white-space:nowrap">${L('Sou o tipo de pessoa que', 'I am the type of person who')}</span>${inp(`purpose.ids.#${i.id}.t`, L('cuida do corpo todos os dias', 'takes care of my body every day'))}<span class="pill ${votes(i.id) ? 'ac' : ''} num" title="${L('Registros de hábitos ligados a esta identidade', 'Habit logs tied to this identity')}">${votes(i.id)} ${L('votos', 'votes')}</span><button class="x" data-a="del" data-p="purpose.ids" data-id="${i.id}" title="${L('Remover', 'Remove')}">×</button></div>`).join('') || `<div class="empty">${L('Nenhuma identidade declarada.', 'No identity declared.')}</div>`}
  <p style="margin-top:14px"><button class="btn" data-a="addId">+ ${L('Identidade', 'Identity')}</button></p>
  <p class="hint">${L('Mantenha as identidades pequenas e flexíveis: “alguém que encara desafios” resiste melhor a mudanças do que um rótulo rígido.', '<i>Keep your identity small</i> and flexible: “someone who takes on challenges” holds up to change better than a rigid label.')}</p>`;

V.vision = () => {
  const w = S.wheel[UI.wc] || {};
  const vals = AREAS.map(([k]) => +w[k] || 0);
  const low = AREAS.filter(([k]) => w[k] && +w[k] <= 4).map(AN);
  return `
  <h2>${L('Visão por área da vida', 'Vision by life area')}</h2>
  <p class="lead">${B('12 Week Year')}${L('Comece pela vida que você quer, não pelo trabalho.', 'Start with the life you want, not with work.')} ${B('Tiny Habits')}${L('Aqui ficam as <b>aspirações</b>: podem ser abstratas. Os comportamentos vêm depois, no Laboratório.', 'This is where <b>aspirations</b> go: they can be abstract. Behaviors come later, in the Lab.')}</p>
  <div class="grid2">${AREAS.map(a => { const k = a[0], n = AN(a); return `<div class="card"><h3>${n}</h3>
    <label class="f">${L('Um dia · aspiração', 'Someday · aspiration')}</label>${ta(`vision.${k}.someday`, L('Como seria o ideal nesta área?', 'What would the ideal look like in this area?'), 2)}
    <label class="f">${L('3 a 5 anos', '3 to 5 years')}</label>${ta(`vision.${k}.five`, L('O que precisa estar verdadeiro até lá?', 'What needs to be true by then?'), 2)}
    <p class="hint">${L(`Pergunta Foco: qual a única coisa em ${n.toLowerCase()} que torna o resto mais fácil?`, `Focusing Question: what’s the ONE Thing in ${n.toLowerCase()} that makes everything else easier?`)}</p></div>`; }).join('')}</div>

  <h2>${L('Roda da vida', 'Wheel of life')}</h2>
  <p class="lead">${B('The ONE Thing')}<b>${L('Contrapeso', 'Counterbalance')}:</b> ${L('no trabalho, vá longe; na vida pessoal, não deixe nenhuma área parada por muito tempo. Dê uma nota no início de cada ciclo.', 'at work, go long; in your personal life, don’t leave any area untended for too long. Score it at the start of each cycle.')}</p>
  <div class="seg" style="margin-bottom:18px">${[0, 1, 2, 3].map(c => `<button data-a="wc" data-c="${c}" aria-pressed="${UI.wc === c}">${CY(c + 1)}<small>${fmt(weekStart(G(c, 1)))}</small></button>`).join('')}</div>
  <div class="wheel"><div>${AREAS.map(a => { const k = a[0]; return `<div class="sl"><span>${AN(a)}</span><input type="range" min="0" max="10" value="${+w[k] || 0}" data-a="wheel" data-k="${k}"><b id="wv-${k}">${+w[k] || '—'}</b></div>`; }).join('')}
  ${low.length ? `<p class="tip" style="margin-top:16px">${L('Áreas pedindo atenção neste ciclo', 'Areas asking for attention this cycle')}: <b>${low.join(', ')}</b>. ${L('Não precisa virar meta; um tiny habit já contrabalança.', 'It doesn’t need to become a goal; a tiny habit already counterbalances.')}</p>` : ''}</div>
  <div id="radar">${radar(vals)}</div></div>`;
};
function radar(vals) {
  const n = vals.length, R = 112, cx = 150, cy = 150;
  const pt = (i, r) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
  let s = `<svg viewBox="0 0 300 300" role="img" aria-label="${L('Roda da vida', 'Wheel of life')}">`;
  [2, 4, 6, 8, 10].forEach(l => { s += `<polygon points="${vals.map((_, i) => pt(i, R * l / 10).join(',')).join(' ')}" fill="none" stroke="var(--line)"/>`; });
  vals.forEach((_, i) => { const [x, y] = pt(i, R); s += `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="var(--line)"/>`; const [lx, ly] = pt(i, R + 20); s += `<text x="${lx}" y="${ly}" font-size="9" letter-spacing=".08em" text-anchor="middle" dominant-baseline="middle" fill="var(--mut)">${AN(AREAS[i]).split(' ')[0].toUpperCase()}</text>`; });
  s += `<polygon points="${vals.map((v, i) => pt(i, R * v / 10).join(',')).join(' ')}" fill="color-mix(in srgb,var(--ac) 14%,transparent)" stroke="var(--ac)" stroke-width="1.2"/>`;
  return s + '</svg>';
}

V.one = () => {
  const g = curG();
  return `
  <h2>${L('Única Coisa de 2027', 'ONE Thing for 2027')}</h2>
  <p class="lead">${B('The ONE Thing')}<b>${L('Pense grande, aja pequeno.', 'Think big, act small.')}</b> ${L('Metas até o agora: de “um dia” até agora, cada nível tem <b>uma</b> prioridade, encadeada à de cima.', 'Goal Setting to the Now: from someday to right now, each level has <b>one</b> priority, linked to the one above.')}</p>
  <div class="card ink">
    <label class="f">${L('Um dia · a única coisa que quero é…', 'Someday · the ONE Thing I want is…')}</label>${inp('year.someday', L('O alvo mais distante, ligado ao seu propósito', 'The furthest target, tied to your Purpose'))}
    <label class="f">${L('Em 5 anos · para ficar no rumo, a única coisa é…', '5 years · to stay on track, the ONE Thing is…')}</label>${inp('year.five', '')}
    <label class="f">${L('Este ano · a única coisa de 2027 é…', 'This year · the ONE Thing for 2027 is…')}</label>${inp('year.one', L('Ex.: concluir o TFG com um projeto publicável', 'E.g. finish my thesis project at a publishable level'))}
    <div class="grid2"><div><label class="f">${L('Resultado mensurável do ano', 'Measurable result for the year')}</label>${inp('year.result', L('Número e prazo', 'Number and deadline'))}</div><div><label class="f">${L('Palavra ou tema do ano', 'Word or theme of the year')}</label>${inp('year.theme', L('Ex.: profundidade', 'E.g. depth'))}</div></div>
    <p class="hint">${L('Teste: tem número e prazo? E se você dobrasse a meta, o que mudaria no plano?', 'Test: does it have a number and a deadline? <i>What if I doubled it?</i> What would change in the plan?')}</p>
  </div>

  <h2>${L('Os quatro ciclos', 'The four cycles')}</h2>
  <p class="lead">${B('12 Week Year')}<b>${L('Um ano não tem 12 meses, tem 12 semanas.', 'A year is not 12 months, it is 12 weeks.')}</b> ${L('Cada ciclo funciona como um “ano”, mais a Semana 13 para revisar e celebrar. A linha do tempo acima mostra tudo no calendário.', 'Each cycle works as a “year”, plus Week 13 to review and celebrate. The timeline above shows everything on the calendar.')}</p>
  <div class="cyc">${[0, 1, 2, 3].map(c => {
    const gs = S.cycles[c].goals.filter(x => x.title.trim()), a = cycleAvg(c);
    return `<div class="card ${g >= 0 && cyc(g) === c ? 'now' : ''}" data-a="openCyc" data-c="${c}" role="button" tabindex="0"><h3>${CY(c + 1)}</h3><small>${fmt(weekStart(G(c, 1)))} – ${fmt(addD(weekStart(G(c, 13)), 6))}</small><small>${L('Execução média', 'Average execution')}: <b>${pct(a)}</b></small>${gs.length ? `<ul>${gs.map(x => `<li>${esc(x.title)}</li>`).join('')}</ul>` : `<small style="margin-top:10px">${L('Sem metas ainda', 'No goals yet')}</small>`}</div>`;
  }).join('')}</div>`;
};

V.ciclos = () => {
  const c = UI.c, C = S.cycles[c];
  return `
  <div class="seg" style="margin-bottom:28px">${[0, 1, 2, 3].map(i => `<button data-a="selCyc" data-c="${i}" aria-pressed="${c === i}">${CY(i + 1)}<small>${fmt(weekStart(G(i, 1)))} – ${fmt(addD(weekStart(G(i, 13)), 6))}</small></button>`).join('')}</div>
  <h2>${L('Visão de 12 semanas', '12-week vision')} · ${L('ciclo', 'cycle')} ${c + 1}</h2>
  <p class="lead">${B('12 Week Year')}${L('O que precisa estar verdadeiro na semana 12 para você estar no rumo da vision de longo prazo?', 'What needs to be true in week 12 for you to be on track toward your long-term vision?')}</p>
  ${ta(`cycles.${c}.vision`, L('Ao fim destas 12 semanas…', 'At the end of these 12 weeks…'), 3)}

  <h2>${L('Metas de 12 semanas', '12-week goals')} · ${C.goals.length} ${L('de', 'of')} 3</h2>
  <p class="lead">${B('12 Week Year')}${L('No máximo três metas: foco desproporcional no que importa.', 'Three goals at most: disproportionate focus on what matters.')} ${B('Atomic Habits')}<b>${L('Você não sobe ao nível das suas metas; cai ao nível dos seus sistemas.', 'You do not rise to the level of your goals; you fall to the level of your systems.')}</b> ${L('Táticas e hábitos são o sistema.', 'Tactics and habits are the system.')}</p>
  ${C.goals.map((x, i) => goalCard(c, x, i)).join('') || `<div class="empty">${L('Nenhuma meta neste ciclo.', 'No goals in this cycle.')}</div>`}
  <p style="margin-top:14px"><button class="btn pri" data-a="addGoal" ${C.goals.length >= 3 ? 'disabled' : ''}>+ ${L('Meta', 'Goal')}</button> ${C.goals.length >= 3 ? `<span class="hint">${L('Três metas é o limite: escolher também é dizer não.', 'Three goals is the limit: choosing also means saying no.')}</span>` : ''}</p>

  ${(() => { const loose = C.tactics.filter(t => !t.goal); return loose.length ? `<h2>${L('Táticas sem meta', 'Tactics without a goal')}</h2>${loose.map(t => tacRow(c, t)).join('')}` : ''; })()}`;
};
function goalCard(c, x, i) {
  const p = `cycles.${c}.goals.#${x.id}`;
  const ts = S.cycles[c].tactics.filter(t => t.goal === x.id);
  return `<div class="card ink">
    <div class="row" style="justify-content:space-between"><h3 style="margin:0">${L('Meta', 'Goal')} ${i + 1}</h3><button class="x" data-a="delGoal" data-c="${c}" data-id="${x.id}" title="${L('Remover meta', 'Remove goal')}">×</button></div>
    <label class="f">${L('Resultado · específico, mensurável, até a semana 12', 'Result · specific, measurable, by week 12')}</label>${inp(p + '.title', L('Ex.: entregar o portfólio com 6 projetos revisados', 'E.g. deliver my portfolio with 6 revised projects'))}
    <div class="grid3"><div><label class="f">${L('Área', 'Area')}</label>${areaSel(p + '.area')}</div>
    <div><label class="f">${L('Indicador de resultado (lag)', 'Lag indicator')}</label>${inp(p + '.lag', L('O que mede o resultado', 'What measures the result'))}</div>
    <div><label class="f">${L('Indicador de execução (lead)', 'Lead indicator')}</label>${inp(p + '.lead', L('O que mede a execução', 'What measures execution'))}</div></div>
    <label class="f">${L('Why · por que importa', 'Why · why it matters')}</label>${inp(p + '.why', L('Ligação com a visão e o propósito', 'Link to the vision and purpose'))}
    <details style="margin-top:14px"><summary class="hint" style="cursor:pointer;display:list-item">${L('Compromisso: custos e aceite', 'Commitment: costs and acceptance')}</summary>
      <label class="f">${L('Que custos (tempo, conforto, dinheiro) esta meta exige?', 'What costs (time, comfort, money) does this goal require?')}</label>${ta(p + '.costs', '', 2)}
      <label class="row" style="margin-top:10px;font-size:13.5px"><input type="checkbox" data-b="${p}.accept" ${x.accept ? 'checked' : ''}> ${L('Aceito esses custos e me comprometo', 'I accept these costs and commit')}</label>
    </details>
    <div class="goalhdr">${L('Táticas', 'Tactics')}</div>
    ${ts.map(t => tacRow(c, t)).join('') || `<p class="hint">${L('Nenhuma tática. Quais ações, com verbo e semana, garantem a meta?', 'No tactics. Which actions, with a verb and a week, will secure the goal?')}</p>`}
    <div class="row" style="margin-top:10px"><button class="btn sm" data-a="addTac" data-c="${c}" data-goal="${x.id}">+ ${L('Tática', 'Tactic')}</button><button class="btn sm ghost" data-a="swarmFrom" data-c="${c}" data-id="${x.id}" title="${L('Gerar ideias no Laboratório', 'Generate ideas in the Lab')}">${L('Enxame de comportamentos', 'Swarm of Behaviors')} →</button></div>
  </div>`;
}
function tacRow(c, t) {
  const p = `cycles.${c}.tactics.#${t.id}`;
  const goals = S.cycles[c].goals;
  return `<div class="row" style="margin-bottom:2px">${inp(p + '.text', L('Verbo + ação (ex.: Desenhar 2 pranchas)', 'Verb + action (e.g. Draw 2 boards)'))}
    <select data-b="${p}.week" data-num style="width:auto"><option value="0" ${t.week === 0 ? 'selected' : ''}>${L('Toda semana', 'Every week')}</option>${Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}" ${t.week === i + 1 ? 'selected' : ''}>${WK(i + 1)}</option>`).join('')}</select>
    ${!t.goal && goals.length ? `<select data-b="${p}.goal" style="width:auto"><option value="">${L('Ligar a meta…', 'Link to goal…')}</option>${goals.map(x => `<option value="${x.id}">${esc(x.title || L('Meta', 'Goal'))}</option>`).join('')}</select>` : ''}
    <button class="x" data-a="del" data-p="cycles.${c}.tactics" data-id="${t.id}" title="${L('Remover tática', 'Remove tactic')}">×</button></div>`;
}

V.semana = () => {
  const g = UI.g, c = cyc(g), w = wk(g), W = week(g), ts = tacticsOf(c, w);
  const scores = Array.from({ length: 12 }, (_, i) => score(G(c, i + 1)));
  return `
  <div class="weeknav"><button class="btn sm" data-a="wkStep" data-d="-1" ${g <= 0 ? 'disabled' : ''} aria-label="${L('Semana anterior', 'Previous week')}">‹</button>
  <select data-a="wkSel" aria-label="${L('Escolher a semana', 'Choose the week')}">${Array.from({ length: 52 }, (_, i) => `<option value="${i}" ${i === g ? 'selected' : ''}>${wLabel(i)}</option>`).join('')}</select>
  <button class="btn sm" data-a="wkStep" data-d="1" ${g >= 51 ? 'disabled' : ''} aria-label="${L('Próxima semana', 'Next week')}">›</button>
  ${curG() >= 0 && curG() <= 51 && curG() !== g ? `<button class="btn sm ghost" data-a="wkNow">${L('esta semana', 'this week')}</button>` : ''}</div>

  ${w === 13 ? `<div class="tip">${L(`<b>Semana 13.</b> Sem táticas: revise o ciclo ${c + 1}, celebre o que funcionou e planeje o próximo.`, `<b>Week 13.</b> No tactics: review cycle ${c + 1}, celebrate what worked and plan the next one.`)} <button class="btn sm" data-a="tab" data-k="reviews">${L('Abrir review do ciclo', 'Open cycle review')}</button></div>` : ''}

  <div class="grid2">
    <div>
      <h2>${L('Única Coisa da semana', 'The week’s ONE Thing')}</h2>
      ${inp(`weeks.${g}.one`, L('Se eu fizer só isto, a semana valeu', 'If I only do this, the week was worth it'))}
      <h2>${L('Táticas', 'Tactics')}</h2>
      ${w === 13 ? '<div class="empty">—</div>' : ts.length ? tacList(c, w, ts) + scoreBox(g) : `<div class="empty">${L(`Nenhuma tática para a semana ${w}.`, `No tactics for week ${w}.`)} <button class="btn sm" data-a="openCyc" data-c="${c}">${L('Planejar ciclo', 'Plan cycle')}</button></div>`}
      <p class="hint">${B('12 Week Year')}${L('A nota semanal mede o que você controla: táticas feitas. 85% ou mais costuma bastar para atingir a meta.', 'The weekly score measures what you control: tactics done. 85% or more is usually enough to reach the goal.')}</p>
      <h2>${L('Outros afazeres', 'Other to-dos')}</h2>
      ${W.todos.map(t => `<div class="chk ${t.done ? 'done' : ''}" style="grid-template-columns:22px 1fr auto"><input type="checkbox" data-b="weeks.${g}.todos.#${t.id}.done" data-re ${t.done ? 'checked' : ''}>${inp(`weeks.${g}.todos.#${t.id}.t`, L('Afazer', 'To-do'))}<button class="x" data-a="del" data-p="weeks.${g}.todos" data-id="${t.id}" aria-label="${L('Remover', 'Remove')}">×</button></div>`).join('')}
      <p style="margin-top:10px"><button class="btn sm" data-a="addTodo">+ ${L('Afazer', 'To-do')}</button> <span class="hint">${L('Não entram no score.', 'They don’t count toward the score.')}</span></p>
    </div>
    <div>
      <h2>${L('Blocos de tempo', 'Time blocking')}</h2>
      <p class="hint" style="margin:0 0 8px">${B('12 Week Year')}${B('The ONE Thing')}${L('Marque na agenda antes que a semana marque você.', 'Block your calendar before the week blocks you.')}</p>
      ${[['e', L('Bloco estratégico', 'Strategic block'), L('3 h sem interrupções para a tática mais importante', '3 h without interruptions for the most important tactic')], ['b', L('Blocos de folga', 'Buffer blocks'), L('30–60 min por dia para e-mails e imprevistos', '30–60 min a day for e-mail and the unexpected')], ['x', L('Bloco livre', 'Breakout block'), L('3 h livres para descansar e recarregar', '3 free hours to rest and recharge')]].map(([k, n, d]) => `<label class="chk ${W.blocks[k] ? 'done' : ''}"><input type="checkbox" data-b="weeks.${g}.blocks.${k}" data-re ${W.blocks[k] ? 'checked' : ''}><span class="tx">${n}<br><span class="meta">${d}</span></span><span></span></label>`).join('')}
      <h2>${L('Revisão semanal', 'Weekly review')}</h2>
      <p class="hint" style="margin:0 0 8px">${L('15 a 30 min no fim da semana: score, aprender, planejar a próxima.', '15 to 30 min at the end of the week: score, learn, plan the next one.')}</p>
      <label class="f">${L('O que funcionou?', 'What worked?')}</label>${ta(`weeks.${g}.rev.good`, '', 2)}
      <label class="f">${L('O que travou? · gatilho, capacidade ou motivação?', 'What got stuck? · prompt, ability or motivation?')}</label>${ta(`weeks.${g}.rev.bad`, '', 2)}
      <label class="f">${L('O que ajusto na próxima semana?', 'What do I adjust next week?')}</label>${ta(`weeks.${g}.rev.adj`, '', 2)}
      <h2>${L(`Ciclo ${c + 1} até agora`, `Cycle ${c + 1} so far`)}</h2>
      ${bars(scores, w)}
    </div>
  </div>`;
};
function bars(sc, cur) {
  const W = 300, H = 100, bw = W / 12;
  let s = `<svg viewBox="0 0 ${W} ${H + 18}" style="width:100%;height:auto" role="img" aria-label="${L('Nota semanal por semana do ciclo', 'Weekly score per week of the cycle')}">`;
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
  <h2>${L('Receitas de micro-hábitos', 'Tiny Habits recipes')}</h2>
  <p class="lead">${B('Tiny Habits')}${L('<b>Comportamento = motivação + capacidade + gatilho</b>: um comportamento acontece quando os três se encontram no mesmo momento. A receita resolve os três: uma <b>âncora</b> que já acontece, um <b>micro-comportamento</b> (menos de 30 s) e uma <b>celebração</b> logo depois, para gerar <b>brilho</b>, a sensação boa de sucesso.', '<b>B = MAP</b>: Behavior happens when Motivation, Ability and Prompt come together at the same moment. A recipe handles all three: an <b>anchor</b> that already happens, a <b>tiny behavior</b> (under 30 s) and a <b>celebration</b> right after, to create <b>Shine</b>.')} ${B('Atomic Habits')}${L('Cada registro é um voto na sua identidade.', 'Each log is a vote for your identity.')}</p>
  ${recent > 3 ? `<div class="tip">${L(`Você começou <b>${recent} hábitos</b> nos últimos 30 dias. O padrão é começar com 3 e acrescentar aos poucos, quando os primeiros já forem automáticos.`, `You started <b>${recent} habits</b> in the last 30 days. The usual advice is to start with 3 and add slowly, once the first ones are automatic.`)}</div>` : ''}
  ${UI.hf ? habitForm() : `<p><button class="btn pri" data-a="newHabit">+ ${L('Nova receita', 'New recipe')}</button></p>`}
  ${hs.map(habitCard).join('') || (UI.hf ? '' : `<div class="empty">${L('Nenhum hábito ainda. Comece com algo ridiculamente pequeno.', 'No habits yet. Start with something ridiculously small.')}</div>`)}
  ${arch.length ? `<h2>${L('Pausados', 'Paused')}</h2>${arch.map(h => `<div class="row" style="padding:8px 0;border-bottom:1px solid var(--line);font-size:13.5px"><span style="flex:1">${esc(h.anchor)} → ${esc(h.tiny)}</span><button class="btn sm" data-a="unarch" data-id="${h.id}">${L('Retomar', 'Resume')}</button><button class="x" data-a="delHabit" data-id="${h.id}" title="${L('Excluir', 'Delete')}">×</button></div>`).join('')}` : ''}`;
};
function habitForm() {
  const f = UI.hf;
  const anchors = S.routines.filter(r => r.anchor);
  return `<div class="card ink" id="hform"><h3>${f.id ? L('Editar receita', 'Edit recipe') : L('Nova receita', 'New recipe')}</h3>
    <label class="f">${L('Âncora · Depois que eu… (algo que você já faz todo dia)', 'Anchor · After I… (something you already do every day)')}</label>
    <input type="text" data-hf="anchor" value="${esc(f.anchor)}" placeholder="${L('ex.: puser a xícara de café na mesa', 'e.g. put my coffee mug on the table')}" list="anc">
    <datalist id="anc">${anchors.map(r => `<option value="${esc(r.t)}">`).join('')}</datalist>
    <p class="hint">${L('Use o <b>fim exato</b> da rotina: em vez de “depois do café da manhã”, “depois de pôr a xícara na pia”. Prompts vagos (“quando der”) não funcionam.', 'Use the routine’s <b>trailing edge</b>: instead of “after breakfast”, “after I put the mug in the sink”. Vague prompts (“when I can”) don’t work.')}</p>
    <label class="f">${L('Micro-comportamento · eu vou…', 'Tiny behavior · I will…')}</label>
    <input type="text" data-hf="tiny" value="${esc(f.tiny)}" placeholder="${L('ex.: abrir o caderno de croquis', 'e.g. open my sketchbook')}">
    <div class="row" style="margin-top:10px"><span class="hint" style="margin:0">${L('Tipo', 'Type')}:</span><div class="seg">${[['start', L('Passo inicial', 'Starter step')], ['scale', L('Versão reduzida', 'Scaling back')]].map(([k, n]) => `<button type="button" data-a="hfKind" data-k="${k}" aria-pressed="${f.kind === k}">${n}</button>`).join('')}</div></div>
    <label class="f">${L('Celebração · para fixar, eu vou…', 'Celebration · to wire it in, I will…')}</label>
    <input type="text" data-hf="celeb" value="${esc(f.celeb)}" placeholder="${L('ex.: dizer “Yes!” e sorrir', 'e.g. say “Yes!” and smile')}" list="cel">
    <datalist id="cel">${S.celebs.map(c => `<option value="${esc(c)}">`).join('')}</datalist>
    <div class="grid2">
      <div><label class="f">${L('Versão completa · onde quero chegar', 'Full version · where I want to get')}</label><input type="text" data-hf="full" value="${esc(f.full)}" placeholder="${L('ex.: desenhar 20 min por dia', 'e.g. draw 20 min a day')}"></div>
      <div><label class="f">${L('Identidade · voto para', 'Identity · vote for')}</label><select data-hf="idn"><option value="">—</option>${S.purpose.ids.filter(i => i.t.trim()).map(i => `<option value="${i.id}" ${f.idn === i.id ? 'selected' : ''}>${esc(i.t)}</option>`).join('')}</select></div>
    </div>
    <label class="f">${L('Environment design · deixar à vista, tirar atrito', 'Environment design · make it visible, remove friction')}</label>
    <input type="text" data-hf="env" value="${esc(f.env)}" placeholder="${L('ex.: deixar o caderno aberto ao lado da cafeteira', 'e.g. leave the sketchbook open next to the coffee maker')}">
    <div class="row" style="margin-top:14px;font-size:13px">${[['loc', L('Mesmo lugar da âncora', 'Same place as the anchor')], ['freq', L('Mesma frequência', 'Same frequency')], ['theme', L('Combina com a âncora', 'Fits the anchor')]].map(([k, n]) => `<label class="row" style="gap:6px"><input type="checkbox" data-hf="${k}" ${f[k] ? 'checked' : ''}>${n}</label>`).join('')}</div>
    <p class="hint">${L('Teste do dia mais difícil: você faria isto num dia cansado e corrido? Se não, encolha mais.', 'Hardest-day test: would you do this on a tired, rushed day? If not, make it smaller.')}</p>
    <div class="row" style="margin-top:16px"><button class="btn pri" data-a="saveHabit">${L('Salvar receita', 'Save recipe')}</button><button class="btn ghost" data-a="cancelHabit">${L('Cancelar', 'Cancel')}</button><span class="hint" style="margin:0">${L('Dica: ensaie âncora → comportamento → celebração 7 a 10 vezes agora.', 'Tip: rehearse anchor → behavior → celebration 7 to 10 times now.')}</span></div>
  </div>`;
}
function habitCard(h) {
  const t = today0(), days = Array.from({ length: 21 }, (_, i) => addD(t, i - 20));
  const n7 = days.slice(-7).filter(d => (h.log || {})[iso(d)]).length;
  const idn = S.purpose.ids.find(i => i.id === h.idn);
  return `<div class="habit">
    <div class="rec"><div><span>${L('Âncora', 'Anchor')}</span>${esc(h.anchor)}</div><div><span>${L('Micro-comportamento', 'Tiny behavior')}</span>${esc(h.tiny)}</div><div><span>${L('Celebração', 'Celebration')}</span>${esc(h.celeb || '—')}</div></div>
    <div class="ft">${h.full ? `<span class="pill">${L('rumo a', 'toward')}: ${esc(h.full)}</span>` : ''}${idn ? `<span class="pill ac">${L('voto', 'vote')}: ${esc(idn.t)}</span>` : ''}<span class="pill num">${n7}/7 ${L('nos últimos 7 dias', 'in the last 7 days')}</span></div>
    <div class="days">${days.map(d => { const k = iso(d), l = (h.log || {})[k] || 0; return `<button class="${l ? 'l' + l : ''} ${k === iso(t) ? 'today' : ''}" data-a="cyc" data-id="${h.id}" data-d="${k}" title="${d.toLocaleDateString(LOC())}: ${[L('vazio', 'empty'), L('mínimo', 'tiny'), L('extra', 'extra credit')][l]}">${d.getDate()}</button>`; }).join('')}</div>
    <div class="ft"><button class="btn sm" data-a="editHabit" data-id="${h.id}">${L('Editar', 'Edit')}</button><button class="btn sm" data-a="diag" data-id="${h.id}">${UI.diag === h.id ? L('Fechar diagnóstico', 'Close troubleshooting') : L('Não está pegando?', 'Not sticking?')}</button><button class="btn sm ghost" data-a="arch" data-id="${h.id}">${L('Pausar', 'Pause')}</button></div>
    ${UI.diag === h.id ? diag(h) : ''}
  </div>`;
}
function diag(h) {
  return `<div class="diag">${B('Tiny Habits')}${L('<b>Diagnóstico sem culpa</b>, nesta ordem', '<b>Troubleshooting without blame</b>, in this order')} (<i>${L('gatilho → capacidade → motivação', 'prompt → ability → motivation')}</i>):
  <ol>
    <li>${L('<b>Gatilho.</b> A âncora acontece todo dia, no mesmo lugar? Está precisa (o fim exato da rotina)? Experimente outra âncora ou ensaie 7–10 vezes com celebração.', '<b>Prompt.</b> Does the anchor happen every day, in the same place? Is it precise (trailing edge)? Try another anchor or rehearse 7–10 times with a celebration.')}</li>
    <li>${L('<b>Capacidade.</b> Qual elo da <i>cadeia da capacidade</i> pesa: tempo, dinheiro, esforço físico, esforço mental ou rotina? Reduza o comportamento, troque por um passo inicial, ou ajuste ferramenta e ambiente.', '<b>Ability.</b> Which link of the <i>Ability Chain</i> is heavy: time, money, physical effort, mental effort or routine? Scale back, switch to a starter step, or adjust tools and environment.')}</li>
    <li>${L('<b>Motivação</b> (por último). Você <i>quer</i> isto ou acha que <i>deveria</i>? Se for “deveria”, troque por outro comportamento de ouro no Laboratório.', '<b>Motivation</b> (last). Do you <i>want</i> this or think you <i>should</i>? If it’s a “should”, swap it for another golden behavior in the Lab.')}</li>
  </ol>
  <label class="f">${L('O que aprendi · o que vou mudar', 'What I learned · what I’ll change')}</label>${ta(`habits.#${h.id}.notes`, '', 2)}</div>`;
}

V.lab = () => `
  <div class="sub">${[['swarm', L('Enxame de comportamentos e Mapa de foco', 'Swarm of Behaviors and Focus Map')], ['knot', L('Desatar um mau hábito', 'Untangle a bad habit')], ['rout', L('Placar de hábitos', 'Habits Scorecard')], ['cel', L('Celebrações', 'Celebrations')]].map(([k, n]) => `<button data-a="lab" data-k="${k}" aria-pressed="${UI.lab === k}">${n}</button>`).join('')}</div>
  ${({ swarm: labSwarm, knot: labKnot, rout: labRout, cel: labCel })[UI.lab]()}`;

function labSwarm() {
  let sw = S.swarms.find(s => s.id === UI.sw) || S.swarms[S.swarms.length - 1];
  if (sw) UI.sw = sw.id;
  const TY = { u: L('única vez', 'one-time'), h: L('novo hábito', 'new habit'), s: L('parar', 'stop') };
  return `<p class="lead">${B('Tiny Habits')}${L('Da aspiração ao comportamento. <b>1.</b> Escreva a aspiração. <b>2.</b> <i>Varinha mágica</i>: liste muitos comportamentos (“ótimo, e o que mais?”). <b>3.</b> <b>Mapa de foco</b>: para cima = mais impacto; para a direita = “consigo me fazer fazer”. O canto azul são os <b>comportamentos de ouro</b>.', 'From aspiration to behavior. <b>1.</b> Write the aspiration. <b>2.</b> <i>Magic wand</i>: list many behaviors (“great, what else?”). <b>3.</b> <b>Focus Map</b>: up = more impact; right = “I can get myself to do it”. The blue corner holds the <b>golden behaviors</b>.')}</p>
  <div class="row" style="margin-bottom:14px">${S.swarms.length ? `<select data-a="swSel" style="width:auto;max-width:340px" aria-label="${L('Escolher enxame', 'Choose swarm')}">${S.swarms.map(s => `<option value="${s.id}" ${s.id === UI.sw ? 'selected' : ''}>${esc(s.asp || L('Enxame sem título', 'Untitled swarm'))}</option>`).join('')}</select>` : ''}<button class="btn" data-a="newSwarm">+ ${L('Novo enxame', 'New swarm')}</button>${sw ? `<button class="btn ghost" data-a="delSwarm">${L('excluir este', 'delete this one')}</button>` : ''}</div>
  ${!sw ? `<div class="empty">${L('Crie um enxame a partir de uma aspiração (ex.: “dormir melhor”, “dominar o Rhino”).', 'Create a swarm from an aspiration (e.g. “sleep better”, “master Rhino”).')}</div>` : `
  <label class="f">${L('Aspiração', 'Aspiration')}</label>${inp(`swarms.#${sw.id}.asp`, L('Ex.: reduzir o estresse na faculdade', 'E.g. reduce stress at university'))}
  <div class="row" style="margin:16px 0"><input type="text" id="swIn" placeholder="${L('Um comportamento específico (ex.: deixar o celular na cozinha às 23 h)', 'A specific behavior (e.g. leave my phone in the kitchen at 11 pm)')}"><select id="swTy" style="width:auto" aria-label="${L('Tipo de comportamento', 'Behavior type')}"><option value="h">${TY.h}</option><option value="u">${TY.u}</option><option value="s">${TY.s}</option></select><button class="btn pri" data-a="addSw">${L('Adicionar', 'Add')}</button></div>
  <div class="fmapw">
    <div class="fmap" id="fmap"><div class="gold"></div>
      <span class="ax" style="left:8px;top:6px">↑ ${L('mais impacto', 'more impact')}</span><span class="ax" style="left:8px;bottom:6px">${L('menos impacto', 'less impact')}</span>
      <span class="ax" style="right:8px;bottom:6px">${L('consigo fazer →', 'can do →')}</span><span class="ax" style="right:8px;top:6px;color:var(--ac)">${L('ouro', 'golden')}</span>
      ${sw.items.filter(i => i.x != null).map(i => `<div class="chip ${i.x >= .5 && i.y >= .5 ? 'g' : ''}" data-chip="${i.id}" style="left:${i.x * 100}%;top:${(1 - i.y) * 100}%"><span class="ty">${TY[i.type]}</span>${esc(i.t)}</div>`).join('')}
    </div>
    <div class="tray">
      <div class="goalhdr" style="margin-top:0">${L('Fora do mapa', 'Off the map')}</div>
      ${sw.items.filter(i => i.x == null).map(i => `<div class="it"><span><span class="ty">${TY[i.type]}</span>${esc(i.t)}</span><span><button class="btn sm" data-a="place" data-id="${i.id}">${L('No mapa', 'To map')}</button><button class="x" data-a="del" data-p="swarms.#${sw.id}.items" data-id="${i.id}" aria-label="${L('Remover', 'Remove')}">×</button></span></div>`).join('') || `<p class="hint">${L('Tudo posicionado.', 'Everything placed.')}</p>`}
      <div class="goalhdr">${L('Comportamentos de ouro', 'Golden behaviors')}</div>
      ${sw.items.filter(i => i.x != null && i.x >= .5 && i.y >= .5).map(i => `<div class="it"><span>${esc(i.t)}</span><span><button class="btn sm" data-a="toHabit" data-id="${i.id}" title="${L('Criar receita', 'Create recipe')}">${L('Hábito', 'Habit')}</button><button class="btn sm" data-a="toTac" data-id="${i.id}" title="${L('Virar tática no ciclo atual', 'Turn into a tactic in the current cycle')}">${L('Tática', 'Tactic')}</button></span></div>`).join('') || `<p class="hint">${L('Arraste para o canto superior direito.', 'Drag to the top-right corner.')}</p>`}
      <p class="hint">${L('Fique com 2 ou 3 e esqueça o resto por enquanto. Arraste para fora do quadro para tirar do mapa.', 'Keep 2 or 3 and forget the rest for now. Drag off the board to remove from the map.')}</p>
    </div>
  </div>`}`;
}
function labKnot() {
  const ST = [['', L('Estratégia…', 'Strategy…')], ['rem', L('Remover o gatilho', 'Remove the prompt')], ['evi', L('Evitar o gatilho', 'Avoid the prompt')], ['dif', L('Dificultar (capacidade: tempo, esforço, dinheiro)', 'Make it harder (ability: time, effort, money)')], ['mot', L('Reduzir a motivação', 'Reduce motivation')], ['red', L('Reduzir a ambição (3 dias, menos vezes)', 'Reduce the ambition (3 days, fewer times)')], ['tro', L('Trocar por um comportamento de ouro', 'Swap for a golden behavior')]];
  return `<p class="lead">${B('Tiny Habits')}${L('<b>Plano mestre de mudança:</b> hábito ruim não se “quebra”, se desata, nó por nó, começando pelo <b>mais fácil</b>. Ordem: gatilho → capacidade → motivação → reduzir a ambição → trocar.', '<b>Behavior Change Masterplan:</b> you don’t “break” a bad habit, you untangle it, knot by knot, starting with the <b>easiest</b>. Order: prompt → ability → motivation → reduce the ambition → swap.')} ${B('Atomic Habits')}<i>${L('Torne invisível, sem graça, difícil e insatisfatório.', 'Make it invisible, unattractive, difficult, unsatisfying.')}</i></p>
  ${S.knots.map(k => `<div class="card">
    <div class="row"><span class="hint" style="margin:0">${L('Quero parar de', 'I want to stop')}</span>${inp(`knots.#${k.id}.g`, L('hábito geral (ex.: rolar o celular à noite)', 'general habit (e.g. scrolling my phone at night)'))}<button class="x" data-a="del" data-p="knots" data-id="${k.id}" aria-label="${L('Remover', 'Remove')}">×</button></div>
    <div class="goalhdr">${L('Comportamentos específicos', 'Specific behaviors')} · ${L('comece pelo mais fácil', 'start with the easiest')}</div>
    ${k.items.map(i => `<div class="chk ${i.done ? 'done' : ''}" style="grid-template-columns:22px 1fr 220px auto"><input type="checkbox" data-b="knots.#${k.id}.items.#${i.id}.done" data-re ${i.done ? 'checked' : ''}>${inp(`knots.#${k.id}.items.#${i.id}.t`, L('ex.: abrir o Instagram ao deitar', 'e.g. opening Instagram in bed'))}<select data-b="knots.#${k.id}.items.#${i.id}.s">${ST.map(([v, n]) => `<option value="${v}" ${i.s === v ? 'selected' : ''}>${n}</option>`).join('')}</select><button class="x" data-a="del" data-p="knots.#${k.id}.items" data-id="${i.id}" aria-label="${L('Remover', 'Remove')}">×</button></div>`).join('')}
    <p style="margin-top:10px"><button class="btn sm" data-a="addKnotIt" data-id="${k.id}">+ ${L('Comportamento', 'Behavior')}</button></p>
  </div>`).join('') || `<div class="empty">${L('Nada para desatar. Dica: antes, crie alguns hábitos bons em áreas tranquilas; muitos hábitos ruins perdem espaço sozinhos.', 'Nothing to untangle. Tip: first build some good habits in easy areas; many bad habits lose ground on their own.')}</div>`}
  <p style="margin-top:14px"><button class="btn" data-a="addKnot">+ ${L('Hábito a desatar', 'Habit to untangle')}</button></p>`;
}
function labRout() {
  const W = [['m', L('Manhã', 'Morning')], ['d', L('Durante o dia', 'During the day')], ['n', L('Noite', 'Evening')]];
  return `<p class="lead">${B('Atomic Habits')}${L('<b>Placar de hábitos:</b> liste o que você já faz e marque se ajuda (+), atrapalha (−) ou é neutro (=).', '<b>Habits Scorecard:</b> list what you already do and mark whether it helps (+), hurts (−) or is neutral (=).')} ${B('Tiny Habits')}${L('Rotinas confiáveis viram <b>âncoras</b> para novas receitas; marque-as.', 'Reliable routines become <b>anchors</b> for new recipes; mark them.')}</p>
  ${W.map(([w, n]) => `<h2>${n}</h2>${S.routines.filter(r => r.w === w).map(r => `<div class="chk" style="grid-template-columns:1fr auto auto auto;align-items:center">${inp(`routines.#${r.id}.t`, L('ex.: escovar os dentes', 'e.g. brush my teeth'))}<div class="seg">${['+', '=', '−'].map(s => `<button data-a="rsc" data-id="${r.id}" data-s="${s}" aria-pressed="${r.s === s}">${s}</button>`).join('')}</div><label class="row" style="gap:4px;font-size:12px"><input type="checkbox" data-b="routines.#${r.id}.anchor" ${r.anchor ? 'checked' : ''}>${L('âncora', 'anchor')}</label><button class="x" data-a="del" data-p="routines" data-id="${r.id}" aria-label="${L('Remover', 'Remove')}">×</button></div>`).join('')}<p style="margin-top:10px"><button class="btn sm" data-a="addRout" data-w="${w}">+ ${L('Rotina', 'Routine')}</button></p>`).join('')}`;
}
function labCel() {
  return `<p class="lead">${B('Tiny Habits')}<b>${L('Emoções criam hábitos.', 'Emotions create habits.')}</b> ${L('A celebração precisa ser imediata e sentida, para gerar <b>brilho</b>. Descubra a sua: o que você faz quando recebe uma ótima notícia ou acerta uma bolinha de papel no lixo de longe?', 'A celebration has to be immediate and felt, to create <b>Shine</b>. Find yours: what do you do when you get great news or land a paper ball in the bin from far away?')}</p>
  ${S.celebs.map((c, i) => `<div class="row" style="margin-bottom:2px"><input type="text" data-cel="${i}" value="${esc(c)}" aria-label="${L('Celebração', 'Celebration')} ${i + 1}"><button class="x" data-a="delCel" data-i="${i}" aria-label="${L('Remover', 'Remove')}">×</button></div>`).join('')}
  <p style="margin-top:12px"><button class="btn sm" data-a="addCel">+ ${L('Celebração', 'Celebration')}</button> <button class="btn sm ghost" data-a="testCel">${L('testar', 'try it')}</button></p>
  <div class="tip" style="margin-top:22px">${L('<b>Blitz de celebração:</b> 3 minutos arrumando o canto mais bagunçado, celebrando cada item guardado. No fim, perceba o que mudou no seu humor.', '<b>Celebration Blitz:</b> 3 minutes tidying the messiest corner, celebrating each item put away. At the end, notice how your mood changed.')}</div>`;
}

V.reviews = () => `
  <h2>${L('Revisão de 12 semanas · Semana 13', '12-week review · Week 13')}</h2>
  <p class="lead">${B('12 Week Year')}${L('Pausa antes do próximo ciclo: o que foi alcançado, o que aprendi, o que muda. E celebrar.', 'A pause before the next cycle: what was achieved, what I learned, what changes. And celebrate.')}</p>
  <div class="seg" style="margin-bottom:16px">${[0, 1, 2, 3].map(c => `<button data-a="selCyc" data-c="${c}" aria-pressed="${UI.c === c}">${CY(c + 1)}<small>${L('execução', 'execution')} ${pct(cycleAvg(c))}</small></button>`).join('')}</div>
  <div class="card ink">${[['got', L('O que alcancei? · metas e indicadores de resultado e de execução', 'What did I achieve? · goals, lag and lead indicators')], ['work', L('O que funcionou no meu sistema?', 'What worked in my system?')], ['learn', L('O que aprendi sobre mim?', 'What did I learn about myself?')], ['next', L('O que muda no próximo ciclo?', 'What changes in the next cycle?')], ['party', L('Como vou celebrar?', 'How will I celebrate?')]].map(([k, n]) => `<label class="f">${n}</label>${ta(`cycles.${UI.c}.review.${k}`, '', 2)}`).join('')}</div>

  <h2>${L('Revisão anual', 'Annual Review')}</h2>
  <p class="lead">${B('Atomic Habits')}${L('Três perguntas para fechar o ano.', 'Three questions to close the year.')}</p>
  <div class="card">${[['well', L('O que deu certo este ano?', 'What went well this year?')], ['not', L('O que não deu tão certo?', 'What didn’t go so well?')], ['learn', L('O que eu aprendi?', 'What did I learn?')]].map(([k, n]) => `<label class="f">${n}</label>${ta(`annual.${k}`, '', 2)}`).join('')}</div>

  <h2>${L('Relatório de integridade', 'Integrity Report')}</h2>
  <p class="lead">${B('Atomic Habits')}${L('No meio do ano: estou vivendo de acordo com meus valores?', 'Mid-year: am I living according to my values?')}</p>
  <div class="card">${[['vals', L('Quais são os valores centrais que guiam minha vida e meu trabalho?', 'What are the core values that drive my life and work?')], ['live', L('Como estou vivendo e trabalhando com integridade agora?', 'How am I living and working with integrity right now?')], ['raise', L('Como posso elevar o padrão daqui para frente?', 'How can I set a higher standard in the future?')]].map(([k, n]) => `<label class="f">${n}</label>${ta(`integ.${k}`, '', 2)}`).join('')}</div>

  <h2>${L('Seus dados', 'Your data')}</h2>
  <p class="lead">${L('Tudo fica salvo apenas neste navegador, neste aparelho. Nada é enviado a servidor nenhum. Exporte um arquivo de vez em quando como cópia de segurança, ou para levar a outro aparelho. Limpar os dados do navegador apaga tudo, e o Safari pode apagar sozinho depois de 7 dias sem abrir o site.', 'Everything is saved only in this browser, on this device. Nothing is sent to any server. Export a file now and then as a backup, or to move to another device. Clearing browser data erases everything, and Safari may erase it on its own after 7 days without opening the site.')}</p>
  <div class="row"><button class="btn pri" data-a="export">${L('Exportar .json', 'Export .json')}</button><button class="btn" data-a="import">${L('Importar…', 'Import…')}</button><button class="btn" data-a="ics">${L('Revisões semanais na agenda .ics', 'Weekly reviews to calendar .ics')}</button><button class="btn" data-a="print">${L('Imprimir', 'Print')}</button><button class="btn ghost" data-a="reset">${L('apagar tudo', 'erase everything')}</button></div>
  <input type="file" id="file" accept="application/json,.json" hidden>
  <p class="hint">${L('O arquivo .ics cria um lembrete de revisão semanal (domingo, 19 h) nas 52 semanas e marca as Semanas 13. Importe no Google Agenda ou no Calendário.', 'The .ics file creates a weekly review reminder (Sunday, 7 pm) for all 52 weeks and marks each Week 13. Import it into Google Calendar or Apple Calendar.')}</p>`;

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
  delGoal: e => { const C = S.cycles[+e.dataset.c], id = e.dataset.id, g = C.goals.find(x => x.id === id); if (g.title && !confirm(L('Remover a meta “' + g.title + '” e as tactics dela?', 'Remove the goal “' + g.title + '” and its tactics?'))) return; C.goals = C.goals.filter(x => x.id !== id); C.tactics = C.tactics.filter(t => t.goal !== id); save(); render(); },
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
    const f = UI.hf; if (!f.anchor.trim() || !f.tiny.trim()) { toast(L('Preencha a âncora e o micro-comportamento', 'Fill in the anchor and the tiny behavior')); return; }
    if (f.id) Object.assign(S.habits.find(x => x.id === f.id), f);
    else S.habits.push(Object.assign({ id: uid(), created: iso(today0()), log: {}, arch: false, notes: '' }, f));
    UI.hf = null; save(); render(); toast(L('Receita salva. Ensaie agora 7 a 10 vezes.', 'Recipe saved. Rehearse it now 7 to 10 times.'));
  },
  diag: e => { UI.diag = UI.diag === e.dataset.id ? null : e.dataset.id; render(); },
  arch: e => { S.habits.find(x => x.id === e.dataset.id).arch = true; save(); render(); },
  unarch: e => { S.habits.find(x => x.id === e.dataset.id).arch = false; save(); render(); },
  delHabit: e => { if (!confirm(L('Excluir este hábito e o histórico dele?', 'Delete this habit and its history?'))) return; S.habits = S.habits.filter(x => x.id !== e.dataset.id); save(); render(); },
  lab: e => { UI.lab = e.dataset.k; render(); },
  newSwarm: () => { const s = { id: uid(), asp: '', items: [] }; S.swarms.push(s); UI.sw = s.id; save(); render(); },
  delSwarm: () => { if (!confirm(L('Excluir este enxame?', 'Delete this swarm?'))) return; S.swarms = S.swarms.filter(s => s.id !== UI.sw); UI.sw = null; save(); render(); },
  addSw: () => { const t = $('#swIn').value.trim(); if (!t) return; S.swarms.find(s => s.id === UI.sw).items.push({ id: uid(), t, type: $('#swTy').value, x: null, y: null }); save(); render(); $('#swIn').focus(); },
  place: e => { const it = S.swarms.find(s => s.id === UI.sw).items.find(i => i.id === e.dataset.id); it.x = .25 + Math.random() * .5; it.y = .25 + Math.random() * .5; save(); render(); },
  toHabit: e => { const it = S.swarms.find(s => s.id === UI.sw).items.find(i => i.id === e.dataset.id); UI.hf = { anchor: '', tiny: it.t, celeb: '', full: it.t, idn: '', env: '', kind: 'scale' }; go('habits'); },
  toTac: e => { const it = S.swarms.find(s => s.id === UI.sw).items.find(i => i.id === e.dataset.id); const c = clamp(cyc(Math.max(0, curG())), 0, 3); S.cycles[c].tactics.push({ id: uid(), goal: '', text: it.t, week: 0, done: {} }); save(); toast(L(`Tática criada no ciclo ${c + 1}`, `Tactic created in cycle ${c + 1}`)); },
  addKnot: () => { S.knots.push({ id: uid(), g: '', items: [] }); save(); render(); },
  addKnotIt: e => { S.knots.find(k => k.id === e.dataset.id).items.push({ id: uid(), t: '', s: '', done: false }); save(); render(); },
  addRout: e => { S.routines.push({ id: uid(), t: '', w: e.dataset.w, s: '=', anchor: false }); save(); render(); },
  rsc: e => { S.routines.find(r => r.id === e.dataset.id).s = e.dataset.s; save(); render(); },
  addCel: () => { S.celebs.push(''); save(); render(); },
  delCel: e => { S.celebs.splice(+e.dataset.i, 1); save(); render(); },
  testCel: () => celebrate(),
  export: () => { dl(new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' }), `${L('mapa-do-ano-2027', 'year-map-2027')}-${iso(today0())}.json`); try { localStorage.setItem(EXP, String(Date.now())); } catch (e) {} mini(); },
  import: () => $('#file').click(),
  ics: () => dl(new Blob([ics()], { type: 'text/calendar' }), L('mapa-do-ano-2027-revisoes-semanais.ics', 'year-map-2027-weekly-reviews.ics')),
  print: () => print(),
  reset: () => { if (confirm(L('Apagar todos os dados desta ferramenta neste navegador? Exporte antes se quiser guardar.', 'Erase all of this tool’s data in this browser? Export first if you want to keep it.')) && confirm(L('Tem certeza? Não dá para desfazer.', 'Are you sure? This can’t be undone.'))) { S = blank(); try { localStorage.removeItem(KEY); } catch (e) {} render(); } }
};
function dl(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
function ics() {
  const p = n => String(n).padStart(2, '0'), d8 = d => `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`;
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Year Map//2027//' + L('PT', 'EN'), 'CALSCALE:GREGORIAN'];
  for (let g = 0; g < 52; g++) {
    const sun = addD(weekStart(g), 6), c = cyc(g) + 1, w = wk(g);
    out.push('BEGIN:VEVENT', `UID:pa2027-rev-${g}@lucasdarochasilva.github.io`, `DTSTAMP:${stamp}`, `DTSTART:${d8(sun)}T190000`, `DTEND:${d8(sun)}T193000`,
      `SUMMARY:${w === 13 ? `${L('Revisão de 12 semanas', '12-week review')} · ${L('ciclo', 'cycle')} ${c} (${L('Semana 13', 'Week 13')})` : `${L('Revisão semanal', 'Weekly review')} · C${c} ${L('S', 'W')}${w}`}`, `DESCRIPTION:${L('Nota semanal\\, o que aprendi e o plano da próxima semana.', 'Weekly score\\, what I learned and next week’s plan.')}`, 'END:VEVENT');
  }
  out.push('END:VCALENDAR');
  return out.join('\r\n');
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
    t.files[0].text().then(txt => { const d = JSON.parse(txt); if (!d || d.v !== 1 || !d.cycles) throw 0; if (confirm(L('Substituir os dados atuais pelos do arquivo?', 'Replace the current data with the file’s data?'))) { S = Object.assign(blank(), d); save(); render(); toast(L('Dados importados', 'Data imported')); } }).catch(() => toast(L('Arquivo inválido', 'Invalid file')));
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

// troca de idioma no cabeçalho: redesenha tudo no idioma novo
addEventListener('langchange', () => render());

render();
})();
