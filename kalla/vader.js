/* ---------- Väder ----------
   Prognosen kommer från SMHI och hämtas var tionde minut, för evenemangsområdets position (lat och lon i inställningarna).
   Vädret visas som bilder: symbol, vindpil och färg. Färgen följer vindgränsen i inställningarna, regnmängden och åskrisken.
   Avståndet till åskan finns inte i SMHI:s öppna data. Operatören anger det själv, från blixtkarta eller personalen. */

/* Nivå 0 = inget att tänka på, 1 = håll koll, 2 = agera */
const vGrans = () => { const g = +S.inst.vind; return g > 0 ? g : null; };
const byNiva = by => { const g = vGrans(); by = +by || 0; return g ? (by >= g ? 2 : by >= g * .75 ? 1 : 0) : (by >= 20 ? 2 : by >= 14 ? 1 : 0); };
const regnNiva = mm => (mm = +mm || 0) >= 4 ? 2 : mm >= 1 ? 1 : 0;
const askSym = s => s === 11 || s === 21;
const askNiva = x => askSym(x.sym) || +x.ask >= 30 ? 2 : +x.ask >= 10 ? 1 : 0;
const vNiva = x => Math.max(byNiva(x.by), regnNiva(x.mm), askNiva(x));
const ASKLAGE = [['Ingen åska inom 30 km', 'Ingen åska'], ['Åska 20–30 km bort', '20–30 km'], ['Åska 10–20 km bort', '10–20 km'], ['Åska inom 10 km', 'Inom 10 km'], ['Åska över området', 'Över området']];
const ASKSTEG = ['aska', 'mattlig', 'betydande', 'hog', 'akut'];
const BLIXT = '<svg class="vblixt" viewBox="0 0 16 20" aria-hidden="true"><path d="M10 1L2 11h5l-2 8 9-11H9l2-7z"/></svg>';
const askNu = () => S.aska?.niva ? S.aska : null;

/* Vädersymbol som bild. Natt mellan solnedgång och klockan fyra ger måne i stället för sol. */
function vIkon(sym, t, kl_ = '') {
  const natt = (() => { if (!t) return false; const h = new Date(t).getHours(), sol = solned(t); return h < 4 || (sol && t >= sol); })();
  const sol = natt ? '<path class="im" d="M27 9a11 11 0 1 0 9 17A13 13 0 0 1 27 9z"/>' : '<circle class="is" cx="24" cy="18" r="8"/><g class="is2">' + [0, 45, 90, 135, 180, 225, 270, 315].map(v => `<path d="M24 7.5v-3.5" transform="rotate(${v} 24 18)"/>`).join('') + '</g>';
  const moln = (x = 0, y = 0, sk = 1, k = '') => `<path class="ic ${k}" transform="translate(${x} ${y}) scale(${sk})" d="M14 40h24a8 8 0 0 0 0-16 11 11 0 0 0-21-3 9 9 0 0 0-3 19z"/>`;
  const drop = n => `<g class="id">${[16, 24, 32].slice(0, n).map((x, i) => `<path d="M${x} 43l-2 5" transform="translate(${i % 2 ? 1 : 0} 0)"/>`).join('')}</g>`;
  const sno = n => `<g class="isn">${[16, 24, 32].slice(0, n).map(x => `<circle cx="${x}" cy="46" r="1.6"/>`).join('')}</g>`;
  const blixt = '<path class="ib" d="M25 36l-5 8h5l-3 8 9-11h-5l3-5z"/>';
  const s = +sym || 0; let h;
  if (s === 1) h = sol;
  else if (s === 2) h = sol + moln(18, 20, .6);
  else if (s === 3 || s === 4) h = `<g transform="translate(-6 -6)">${sol}</g>` + moln(0, 2);
  else if (s === 5 || s === 6) h = (s === 6 ? moln(-4, -8, 1, 'ic2') : '') + moln(0, -2);
  else if (s === 7) h = '<g class="if"><path d="M8 24h32M12 31h28M8 38h32"/></g>';
  else if (s === 11 || s === 21) h = moln(0, -6) + blixt;
  else if ([8, 9, 10, 18, 19, 20].includes(s)) h = (s <= 10 ? `<g transform="translate(-6 -6)">${sol}</g>` : '') + moln(0, -4) + drop(s === 8 || s === 18 ? 1 : s === 9 || s === 19 ? 2 : 3);
  else if (s >= 12) h = moln(0, -4) + (s <= 14 || (s >= 22 && s <= 24) ? drop(1) + sno(2) : sno(s % 3 === 1 ? 1 : s % 3 === 2 ? 2 : 3));
  else h = '';
  return `<svg class="vik ${kl_}" viewBox="0 0 48 52" aria-hidden="true">${h}</svg>`;
}
/* Pilen pekar åt det håll vinden blåser, alltså motsatt det håll den kommer från */
const vPil = rikt => isFinite(rikt) ? `<svg class="vpil" viewBox="0 0 24 24" style="--r:${(+rikt + 180) % 360}deg" aria-hidden="true"><path d="M12 2l7 17-7-4-7 4z"/></svg>` : '';
const vFran = rikt => isFinite(rikt) ? 'från ' + VADER[Math.round(rikt / 45) % 8] : '';
const mmTxt = mm => (+mm).toFixed(1).replace('.', ',');
const timmar = () => (data('smhi') || []).filter(x => isFinite(x.t)).sort((a, b) => a.t - b.t);

/* ---------- Översikten ---------- */
function vadKort(nu) {
  const d = timmar(), v = d.find(x => x.t > nu - TIM), ask = askNu();
  /* SMHI:s varningar visas redan i larmraden under bandet, så här visas bara åskläget */
  const chip = [ask ? `<span class="vchip a${ask.niva}">${BLIXT}${ASKLAGE[ask.niva][1]}<small>${ask.tid ? kl(ms(ask.tid)) : ''}</small></span>` : ''].join('');
  if (!v || !farsk('smhi')) return `<a class="vad" href="#vader"><span>${vaderText()}</span>${chip}<small class="vprog">Väder ›</small></a>`;
  const sex = d.filter(x => x.t >= v.t).slice(0, 6), maxby = Math.max(...sex.map(x => +x.by || 0)), nb = byNiva(maxby);
  const askPrognos = !ask && sex.find(x => askNiva(x) === 2);
  return `<a class="vad vbild" href="#vader" title="Väder för evenemangsområdet. Klicka för prognos.">
  <span class="vnu">${vIkon(v.sym, v.t)}<b>${Math.round(v.temp)}°</b></span>
  <span class="vvind n${nb}">${vPil(v.rikt)}<span><b>${Math.round(maxby)}</b><small>byar m/s<br>${Math.round(v.v)} m/s ${vFran(v.rikt)}</small></span></span>
  <span class="v6" aria-label="Kommande sex timmar">${sex.map(x => `<span class="vc n${vNiva(x)}" title="${kl(x.t)}: ${esc(SYM[x.sym] || '')}, byar ${Math.round(x.by)} m/s${+x.mm >= .1 ? ', ' + mmTxt(x.mm) + ' mm' : ''}"><small>${p2(new Date(x.t).getHours())}</small>${vIkon(x.sym, x.t)}<i class="vr" style="--h:${Math.min(1, (+x.mm || 0) / 4)}"></i><em class="b${byNiva(x.by)}">${Math.round(x.by)}</em></span>`).join('')}</span>
  ${chip}${askPrognos ? `<span class="vchip a2">${BLIXT}Åskrisk ${kl(askPrognos.t)}</span>` : ''}</a>`;
}

/* Väderraden i schemat, en ruta per timme */
function vaderBana(X, A, E, nu) {
  const d = timmar().filter(x => x.t + TIM > A && x.t < E); if (!d.length || !farsk('smhi')) return '';
  return `<span class="namn sv">Väder</span><div class="bana vbana"><div class="spar">${d.map(x => {
    const l = Math.max(0, X(x.t)), r = Math.min(100, X(x.t + TIM)), n = vNiva(x), vad = [askNiva(x) === 2 ? 'åska' : '', regnNiva(x.mm) ? mmTxt(x.mm) + ' mm' : '', byNiva(x.by) ? 'byar ' + Math.round(x.by) : ''].filter(Boolean);
    return `<a href="#vader" class="vt n${n} ${x.t + TIM < nu ? 'forbi' : ''}" style="left:${l}%;width:${r - l}%" title="${kl(x.t)}: ${esc(SYM[x.sym] || '')}, ${Math.round(x.temp)}°, byar ${Math.round(x.by)} m/s${+x.mm >= .1 ? ', ' + mmTxt(x.mm) + ' mm' : ''}">${vIkon(x.sym, x.t)}<b>${Math.round(x.temp)}°</b><span>${vad.length ? esc(vad.join(', ')) : Math.round(x.by) + ' m/s'}</span></a>`;
  }).join('')}</div></div>`;
}

/* ---------- Sidan Väder ---------- */
function vDiagram(d, nu) {
  const W = Math.round(Math.max(640, Math.min(2400, ($('#sida')?.clientWidth || 1000) - 80))), PL = 62, PR = 14, a = d[0].t, e = d.at(-1).t + TIM, X = t => PL + (t - a) / (e - a) * (W - PL - PR), bw = X(a + TIM) - X(a);
  const g = vGrans(), maxBy = Math.max(g ? g * 1.15 : 0, 12, ...d.map(x => +x.by || 0)) * 1.08, maxMm = Math.max(4, ...d.map(x => +x.mm || 0));
  const tmp = d.map(x => x.temp).filter(isFinite), tl = Math.floor(Math.min(...tmp) - 1), th = Math.ceil(Math.max(...tmp) + 1);
  /* Fyra fält under varandra: symboler, temperatur, vind och byar, nederbörd. Åskrisk som band längst ner. */
  const Y = { sym: [26, 78], tmp: [104, 190], by: [212, 352], mm: [376, 444], ask: [456, 478] }, H = 528;
  const yT = v => Y.tmp[1] - (v - tl) / (th - tl) * (Y.tmp[1] - Y.tmp[0]), yB = v => Y.by[1] - v / maxBy * (Y.by[1] - Y.by[0]), yM = v => Y.mm[1] - Math.min(v, maxMm) / maxMm * (Y.mm[1] - Y.mm[0]);
  const mid = x => X(x.t) + bw / 2;
  let s = '';
  /* Programtid skuggas, från första spelningen till sista per dag */
  const dagar = {}; S.spel.forEach(q => { const p = ms(q.a), r = ms(q.e); if (p && r) { const k = lok(p - 5 * TIM).slice(0, 10); dagar[k] = [Math.min(dagar[k]?.[0] ?? p, p), Math.max(dagar[k]?.[1] ?? r, r)]; } });
  Object.values(dagar).forEach(([p, r]) => { if (r > a && p < e) { const l = X(Math.max(p, a)), rr = X(Math.min(r, e)); s += `<rect class="dprog" x="${l}" y="10" width="${rr - l}" height="${Y.ask[1] - 10}"/><text class="dproglbl" x="${l + 4}" y="${Y.ask[1] + 18}">Program</text>`; } });
  /* Dygnsskiften och klockslag */
  for (let t = Math.ceil(a / TIM) * TIM; t <= e; t += TIM) { const h = new Date(t).getHours(), x = X(t); if (h === 0) s += `<line class="dygn" x1="${x}" x2="${x}" y1="10" y2="${Y.ask[1]}"/><text class="dygnlbl" x="${x + 4}" y="${H - 4}">${esc(dagTxt(t))}</text>`; else if (h % 3 === 0 && h !== 3) s += `<line class="grid" x1="${x}" x2="${x}" y1="${Y.tmp[0]}" y2="${Y.ask[1]}"/><text class="hlbl" x="${x}" y="${H - 4}" text-anchor="middle">${p2(h)}</text>`; }
  /* Symboler var tredje timme */
  d.forEach((x, i) => { if (i % 3 === 0) s += `<g class="vg" transform="translate(${mid(x) - 22} ${Y.sym[0]}) scale(.92)">${vIkon(x.sym, x.t).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>`; });
  /* Temperatur */
  s += `<text class="flbl" x="4" y="${Y.tmp[0] + 14}">Temp</text><polyline class="ltemp" points="${d.filter(x => isFinite(x.temp)).map(x => `${mid(x)},${yT(x.temp)}`).join(' ')}"/>`;
  d.forEach((x, i) => { if (i % 3 === 0 && isFinite(x.temp)) s += `<text class="tval" x="${mid(x)}" y="${yT(x.temp) - 9}" text-anchor="middle">${Math.round(x.temp)}°</text>`; });
  /* Vind: byar som yta, medelvind som linje, gränsen som röd linje. Timmar över gränsen färgas. */
  s += `<text class="flbl" x="4" y="${Y.by[0] + 14}">Vind</text>`;
  d.forEach(x => { const n = byNiva(x.by); if (n) s += `<rect class="bys n${n}" x="${X(x.t)}" y="${yB(x.by)}" width="${bw}" height="${Y.by[1] - yB(x.by)}"/>`; });
  s += `<path class="byyta" d="M${mid(d[0])},${Y.by[1]} ${d.map(x => `L${mid(x)},${yB(+x.by || 0)}`).join(' ')} L${mid(d.at(-1))},${Y.by[1]}Z"/><polyline class="bylinje" points="${d.map(x => `${mid(x)},${yB(+x.by || 0)}`).join(' ')}"/><polyline class="lvind" points="${d.map(x => `${mid(x)},${yB(+x.v || 0)}`).join(' ')}"/>`;
  if (g) s += `<line class="grans" x1="${PL}" x2="${W - PR}" y1="${yB(g)}" y2="${yB(g)}"/><text class="granslbl" x="${W - PR - 4}" y="${yB(g) - 5}" text-anchor="end">Vindgräns ${g} m/s</text>`;
  const imax = d.reduce((m, x, i) => (+x.by || 0) > (+d[m].by || 0) ? i : m, 0);
  d.forEach((x, i) => { if (i % 3 === 0 || i === imax) s += `<text class="bval n${byNiva(x.by)}" x="${mid(x)}" y="${yB(+x.by || 0) - 8}" text-anchor="middle">${Math.round(x.by)}</text><g class="vpg" transform="translate(${mid(x) - 9} ${Y.by[1] - 24}) scale(.75)">${vPil(x.rikt).replace(/^<svg[^>]*style="--r:([\d.]+)deg"[^>]*>/, (m, r) => `<g transform="rotate(${r} 12 12)">`).replace('</svg>', '</g>')}</g>`; });
  /* Nederbörd */
  s += `<text class="flbl" x="4" y="${Y.mm[0] + 14}">Regn</text><line class="bas" x1="${PL}" x2="${W - PR}" y1="${Y.mm[1]}" y2="${Y.mm[1]}"/>`;
  d.forEach(x => { if (+x.mm >= .1) s += `<rect class="mm n${regnNiva(x.mm)}" x="${X(x.t) + 1.5}" y="${yM(+x.mm)}" width="${bw - 3}" height="${Y.mm[1] - yM(+x.mm)}"/>${+x.mm >= 1 ? `<text class="mmval" x="${mid(x)}" y="${yM(+x.mm) - 5}" text-anchor="middle">${mmTxt(x.mm)}</text>` : ''}`; });
  /* Åskrisk */
  s += `<text class="flbl" x="4" y="${Y.ask[1] - 4}">Åska</text>`;
  d.forEach(x => { const n = askNiva(x); if (n) s += `<rect class="ask n${n}" x="${X(x.t)}" y="${Y.ask[0]}" width="${bw}" height="${Y.ask[1] - Y.ask[0]}"/>`; });
  if (nu > a && nu < e) s += `<line class="nulinje" x1="${X(nu)}" x2="${X(nu)}" y1="10" y2="${Y.ask[1]}"/><text class="nulbl" x="${X(nu) + 5}" y="${Y.tmp[1] + 16}">Nu</text>`;
  return `<svg class="vdiag" viewBox="0 0 ${W} ${H}" role="img" aria-label="Prognos timme för timme: temperatur, vind och byar, regn och åskrisk">${s}</svg>`;
}

function vDagkort(d, nu) {
  const dagar = []; for (let i = 0; i < 3; i++) { const m = new Date(nu); m.setDate(m.getDate() + i); const k = lok(m).slice(0, 10), l = d.filter(x => lok(x.t).slice(0, 10) === k && (i || x.t > nu - TIM)); if (l.length) dagar.push([k, i, l]); }
  return dagar.map(([k, i, l]) => {
    const t12 = new Date(`${k}T12:00`).getTime(), tmp = l.map(x => x.temp).filter(isFinite), by = Math.max(...l.map(x => +x.by || 0)), mm = l.reduce((s, x) => s + (+x.mm || 0), 0), ask = l.filter(x => askNiva(x)), sol = solned(t12);
    const typ = (l.find(x => new Date(x.t).getHours() === 15) || l.find(x => new Date(x.t).getHours() >= 12) || l[0]), n = Math.max(...l.map(vNiva));
    const fest = S.inst.start ? Math.floor((new Date(k) - new Date(S.inst.start)) / 864e5) + 1 : 0;
    return `<section class="vkort n${n}"><h2>${['I dag', 'I morgon', 'I övermorgon'][i]} <small>${esc(dagTxt(t12))}${fest >= 1 && fest <= +S.inst.dagar ? `, evenemangsdag ${fest}` : ''}</small></h2>
    <div class="vkrad">${vIkon(typ.sym, t12)}<p class="vkt"><b>${tmp.length ? Math.round(Math.max(...tmp)) : '–'}°</b><span>lägst ${tmp.length ? Math.round(Math.min(...tmp)) : '–'}°</span></p></div>
    <ul class="vkl"><li class="n${byNiva(by)}"><span>Byar</span><b>${Math.round(by)} m/s</b></li><li class="n${regnNiva(Math.max(...l.map(x => +x.mm || 0)))}"><span>Regn</span><b>${mm >= .1 ? mmTxt(mm) + ' mm' : 'Uppehåll'}</b></li><li class="n${ask.length ? Math.max(...ask.map(askNiva)) : 0}"><span>Åskrisk</span><b>${ask.length ? `${kl(ask[0].t)}–${kl(ask.at(-1).t + TIM)}` : 'Ingen'}</b></li>${sol ? `<li><span>Solen ner</span><b>${kl(sol)}</b></li>` : ''}</ul></section>`;
  }).join('');
}

function vVader() {
  const d = timmar(), nu = Date.now(), varn = varnNu(), v = d.find(x => x.t > nu - TIM), ask = askNu(), g = vGrans();
  const fram = d.filter(x => x.t > nu - TIM).slice(0, 36);
  const sex = fram.slice(0, 6), byMax = sex.length ? Math.max(...sex.map(x => +x.by || 0)) : 0, askP = fram.slice(0, 12).find(x => askNiva(x) === 2), regnP = fram.slice(0, 6).find(x => regnNiva(x.mm) === 2), varm = fram.slice(0, 12).some(x => x.temp >= 27);
  const nuKort = v ? `<section class="vpanel vnukort"><h2>Just nu</h2><div class="vkrad">${vIkon(v.sym, v.t, 'stor')}<p class="vkt"><b>${Math.round(v.temp)}°</b><span>${esc(SYM[v.sym] || '')}</span></p></div>
    <div class="vvind stor n${byNiva(byMax)}">${vPil(v.rikt)}<p><b>${Math.round(v.v)} m/s</b> ${vFran(v.rikt)}<br>Byar nu ${Math.round(v.by)} m/s, högst ${Math.round(byMax)} m/s närmaste sex timmarna</p></div>
    <p class="vnurad">${+v.mm >= .1 ? `Regn ${mmTxt(v.mm)} mm den här timmen.` : 'Uppehåll den här timmen.'}</p></section>` : '';
  const askKort = `<section class="vpanel"><h2>Åskläge</h2><p class="tips">Avståndet finns inte i SMHI:s öppna data. Ange det från blixtkartan eller från personalen. Det loggas i loggboken.</p>
    <div class="askval" role="group" aria-label="Åskläge">${ASKLAGE.map(([t, k], i) => `<button class="a${i}" data-aska="${i}" aria-pressed="${(S.aska?.niva || 0) === i}" title="${t}">${k}</button>`).join('')}</div>
    <p class="tips">${ask ? `Angivet ${klDag(ms(ask.tid))}${ask.niva >= 3 ? '. Håll området stängt tills det har gått 30 minuter efter sista knallen.' : ''}` : askP ? `SMHI:s prognos visar åskrisk från ${kl(askP.t)}.` : ''}</p></section>`;
  const rut = [['aska', 'Åska', ask?.niva >= 1 || askP], ['vind', 'Vind', byNiva(byMax) >= 1], ['regn', 'Skyfall', regnP], ['varme', 'Värme', varm]];
  const rutKort = `<section class="vpanel"><h2>Starta väderrutinen</h2><p class="tips">Skapar ett ärende och går direkt till rätt steg.${ask ? ` Åska startar på nivån ${ASKLAGE[ask.niva][1].toLowerCase()}.` : ''}</p>
    <div class="vrut">${rut.map(([k, t, ak]) => `<button class="btn ${ak ? 'pri' : ''}" data-vstart="${k}">${t}</button>`).join('')}</div>
    <p class="tips">${g ? `Vindgräns ${g} m/s.` : 'Ingen vindgräns är inlagd. Färgerna utgår från 14 och 20 m/s i byarna tills du lägger in gränsen.'} <a href="#installningar/evenemanget">Ändra under Inställningar</a></p></section>`;
  return `<div class="inre vsida"><header class="topp2"><h1>Väder</h1><span class="tips">${live.smhi?.ok ? `Från SMHI, hämtat ${klDag(live.smhi.ok)}` : ''}</span><button class="btn" data-hamta>Hämta nu</button></header>
  ${varn.map(w => `<div class="varn ljus v${{ YELLOW: 1, ORANGE: 2, RED: 3 }[w.niva] || 1}"><b>${{ YELLOW: 'Gul', ORANGE: 'Orange', RED: 'Röd' }[w.niva] || ''} varning från SMHI: ${esc(w.hand)}</b><p>${esc(w.nsv || '')}, från ${klDag(w.fran)}${w.till ? ` till ${klDag(w.till)}` : ''}</p></div>`).join('')}
  <div class="vtopp">${nuKort}${askKort}${rutKort}</div>
  ${fram.length > 2 ? `<section class="vdiagram"><h2>De närmaste ${fram.length} timmarna</h2><p class="tips vfork"><span class="f1">Håll koll</span><span class="f2">Agera</span><span class="fp">Programtid</span> Pilarna visar vart vinden blåser.</p>${vDiagram(fram, nu)}</section>` : `<p class="ing">${vaderText()}</p>`}
  ${d.length ? `<div class="vkorten">${vDagkort(d, nu)}</div><details class="vtimme"><summary>Timme för timme</summary>${vTabell(fram)}</details>` : ''}
  <p class="tips">Prognosen gäller evenemangsområdet. Gul färg: byar över 75 procent av vindgränsen, minst 1 mm regn i timmen eller viss åskrisk. Röd färg: över vindgränsen, minst 4 mm i timmen eller åska i prognosen.</p></div>`;
}
const vTabell = l => `<table class="vtab"><thead><tr><th>Tid</th><th>Väder</th><th class="h">Temp</th><th>Vind, m/s</th><th>Byar</th><th>Nederbörd</th><th>Åskrisk</th></tr></thead><tbody>${l.map(x => `<tr class="${x.t <= Date.now() && Date.now() < x.t + TIM ? 'vnu' : ''}"><td>${klDag(x.t)}</td><td>${vIkon(x.sym, x.t, 'liten')} ${esc(SYM[x.sym] || '')}</td><td class="h">${isFinite(x.temp) ? Math.round(x.temp) + '°' : ''}</td><td>${vPil(x.rikt)} ${isFinite(x.v) ? Math.round(x.v) : ''}</td><td class="n${byNiva(x.by)}">${isFinite(x.by) ? Math.round(x.by) : ''}</td><td class="n${regnNiva(x.mm)}">${+x.mm >= .1 ? mmTxt(x.mm) + ' mm' : ''}</td><td class="n${askNiva(x)}">${isFinite(x.ask) && x.ask !== null ? Math.round(x.ask) + ' %' : askSym(x.sym) ? 'Åska' : ''}</td></tr>`).join('')}</tbody></table>`;

/* Starta väderrutinen på rätt steg: svaren ges i tur och ordning så att vägen dit syns i ärendets logg */
function vaderRutin(k) {
  const vag = k === 'aska' ? ['aska', ...(S.aska?.niva ? [ASKSTEG[S.aska.niva]] : [])] : [k];
  const a = skapa('vader', '', { aska: 'Åska', vind: 'Kraftig vind', regn: 'Skyfall', varme: 'Värme' }[k] || 'Väder', 'Annat');
  for (const t of vag) { const n = steget(a.guide), i = n ? n.a.findIndex(x => x[1] === t) : -1; if (i < 0) break; svara(a.guide, i, a); }
  spara(); ga('arende/' + a.id);
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-aska],[data-vstart]'); if (!b) return;
  if (b.dataset.vstart) return vaderRutin(b.dataset.vstart);
  const n = +b.dataset.aska; if ((S.aska?.niva || 0) === n) return;
  S.aska = { niva: n, tid: iso() }; loggPost(`Åskläge: ${ASKLAGE[n][0].toLowerCase()}`); spara(); rita(); toast(`Åskläget är ändrat och loggat: ${ASKLAGE[n][0].toLowerCase()}.`);
});
