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
const BLIXT = '<svg class="vblixt" viewBox="0 0 16 20" aria-hidden="true"><path d="M10 1L2 11h5l-2 8 9-11H9l2-7z"/></svg>';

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
  const d = timmar(), v = d.find(x => x.t > nu - TIM);
  /* SMHI:s varningar visas redan i larmraden under bandet, så här visas bara åskläget */
  if (!v || !farsk('smhi')) return `<a class="vad ${live.smhi?.ok || live.smhi?.fel ? 'gammal' : ''}" href="#vader"><span>${vaderText()}</span><small class="vprog">Väder ›</small></a>`;
  const sex = d.filter(x => x.t >= v.t).slice(0, 6), maxby = Math.max(...sex.map(x => +x.by || 0)), nb = byNiva(maxby);
  const askPrognos = sex.find(x => askNiva(x) === 2);
  return `<a class="vad vbild" href="#vader" title="Väder för evenemangsområdet. Klicka för prognos.">
  <span class="vnu">${vIkon(v.sym, v.t)}<b>${Math.round(v.temp)}°</b></span>
  <span class="vvind n${nb}">${vPil(v.rikt)}<span><b>${Math.round(maxby)}</b><small>max byar m/s inom 6 h<br>nu ${Math.round(v.v)} m/s ${vFran(v.rikt)}</small><small class="vmaxt">max m/s<br>6 h</small></span></span>
  <span class="v6" aria-label="Kommande sex timmar">${sex.map(x => `<span class="vc n${vNiva(x)}" title="${kl(x.t)}: ${esc(SYM[x.sym] || '')}, byar ${Math.round(x.by)} m/s${+x.mm >= .1 ? ', ' + mmTxt(x.mm) + ' mm' : ''}"><small>${p2(new Date(x.t).getHours())}</small>${vIkon(x.sym, x.t)}<i class="vr" style="--h:${Math.min(1, (+x.mm || 0) / 4)}"></i><em class="b${byNiva(x.by)}">${Math.round(x.by)}</em></span>`).join('')}</span>
  ${askPrognos ? `<span class="vchip a2">${BLIXT}Åska ${spanKort(sex.filter(x => askNiva(x) === 2))}</span>` : ''}</a>`;
}

/* ---------- Sidan Väder ---------- */
/* Programtid per dag som [början, slut], från första till sista spelningen */
const progTider = () => { const dagar = {}; S.spel.forEach(q => { const p = ms(q.a), r = ms(q.e); if (p && r) { const k = lok(p - 5 * TIM).slice(0, 10); dagar[k] = [Math.min(dagar[k]?.[0] ?? p, p), Math.max(dagar[k]?.[1] ?? r, r)]; } }); return Object.values(dagar); };
const iProgram = l => l.some(x => progTider().some(([p, r]) => x.t + TIM > p && x.t < r));
/* Tidsspann för timmar: "kl. 18" eller "18–20" */
const spanKort = l => !l.length ? '' : l.length === 1 ? `kl. ${p2(new Date(l[0].t).getHours())}` : `${p2(new Date(l[0].t).getHours())}–${p2(new Date(l.at(-1).t + TIM).getHours())}`;
const narTxt = t => `${dagTxt(t) === dagTxt(Date.now()) ? '' : dagTxt(t) + ' '}kl. ${kl(t)}`;
const askTxt = d => { const t = d.filter(x => askNiva(x) === 2), alla = d.filter(x => askNiva(x)); return t.length ? `Åska trolig ${spanKort(t)}${alla.length > t.length ? ` (viss risk ${spanKort(alla)})` : ''}` : alla.length ? `Viss åskrisk ${spanKort(alla)}` : ''; };
/* Sammanfattning i en mening, i det beslut operatören fattar: över vindgränsen, under programtid? */
function vSamman(d) {
  const g = vGrans(), mx = d.reduce((m, x) => (+x.by || 0) > (+m.by || 0) ? x : m, d[0]), over = d.filter(x => byNiva(x.by) === 2), prog = l => iProgram(l) ? ', under programtid' : '';
  const vind = g ? over.length ? `Byar över vindgränsen ${g} m/s ${spanKort(over)}${prog(over)}, högst ${Math.round(mx.by)} m/s ${narTxt(mx.t)}` : `Byarna håller sig under vindgränsen ${g} m/s, högst ${Math.round(mx.by)} m/s ${narTxt(mx.t)}` : `Byar högst ${Math.round(mx.by)} m/s ${narTxt(mx.t)}. Ingen vindgräns är inlagd, så färgerna utgår från 14 och 20 m/s`;
  const ask = askTxt(d), regn = d.filter(x => +x.mm >= .1), mest = regn.reduce((m, x) => +x.mm > +(m?.mm || 0) ? x : m, null);
  return `<p class="vsamm">${[vind, ask ? ask + prog(d.filter(x => askNiva(x))) : 'Ingen åskrisk', regn.length ? `Regn ${spanKort(regn)}, mest ${mmTxt(mest.mm)} mm ${narTxt(mest.t)}` : 'Inget regn'].join('. ')}.</p>`;
}
function vDiagram(d, nu) {
  const W = Math.round(Math.max(640, Math.min(2400, ($('#sida')?.clientWidth || 1000) - 80))), PL = 78, PR = 14, a = d[0].t, e = d.at(-1).t + TIM, X = t => PL + (t - a) / (e - a) * (W - PL - PR), bw = X(a + TIM) - X(a);
  const g = vGrans(), maxBy = Math.max(g ? g * 1.15 : 0, 12, ...d.map(x => +x.by || 0)) * 1.08, maxMm = Math.max(4, ...d.map(x => +x.mm || 0));
  const tmp = d.map(x => x.temp).filter(isFinite), tl = Math.floor(Math.min(...tmp) - 1), th = Math.ceil(Math.max(...tmp) + 1);
  /* Klockslag överst, programtid som list, symboler, vind med pilar, regn, åska, temperatur och klockslag nederst */
  const Y = { prog: [30, 52], sym: [58, 108], by: [128, 268], pil: [274, 300], mm: [322, 382], ask: [394, 422], tmp: [446, 496] }, H = 526, topp = Y.sym[0], botten = Y.tmp[1];
  const yT = v => Y.tmp[1] - (v - tl) / (th - tl) * (Y.tmp[1] - Y.tmp[0]), yB = v => Y.by[1] - v / maxBy * (Y.by[1] - Y.by[0]), yM = v => Y.mm[1] - Math.min(v, maxMm) / maxMm * (Y.mm[1] - Y.mm[0]);
  const mid = x => X(x.t) + bw / 2, nuX = nu > a && nu < e ? X(nu) : null;
  const rad = (namn, enhet, y) => `<text class="flbl" x="4" y="${y}">${namn}</text><text class="fenh" x="4" y="${y + 18}">${enhet}</text>`;
  let s = '';
  /* Programtiden som en list högst upp */
  progTider().forEach(([p, r]) => { if (r > a && p < e) { const l = X(Math.max(p, a)), rr = X(Math.min(r, e)), w = rr - l, lang = p < a ? `Program till ${kl(r)}` : `Program ${kl(p)}–${kl(r)}`, txt = w > lang.length * 8.6 + 14 ? lang : w > 84 ? `till ${kl(r)}` : ''; s += `<rect class="dprog" x="${l}" y="${Y.prog[0]}" width="${w}" height="${Y.prog[1] - Y.prog[0]}" rx="3"/>${txt ? `<text class="dproglbl" x="${l + 7}" y="${Y.prog[1] - 6}">${txt}</text>` : ''}`; } });
  /* Dygnsskiften och klockslag, överst och nederst */
  const lbl = (x, t, k) => `<text class="${k}" x="${x}" y="18" text-anchor="${k === 'dygnlbl' ? 'start' : 'middle'}">${t}</text><text class="${k}" x="${x}" y="${H - 4}" text-anchor="${k === 'dygnlbl' ? 'start' : 'middle'}">${t}</text>`;
  for (let t = Math.ceil(a / TIM) * TIM; t <= e; t += TIM) { const h = new Date(t).getHours(), x = X(t); if (h === 0) s += `<line class="dygn" x1="${x}" x2="${x}" y1="${topp}" y2="${botten}"/>` + lbl(x + 4, esc(dagTxt(t)), 'dygnlbl'); else if (h % 3 === 0 && h !== 3 && (nuX === null || Math.abs(x - nuX) > 26)) s += `<line class="grid" x1="${x}" x2="${x}" y1="${Y.by[0]}" y2="${botten}"/>` + lbl(x, p2(h), 'hlbl'); }
  /* Symboler var tredje timme */
  d.forEach((x, i) => { if (i % 3 === 0) s += `<g class="vg" transform="translate(${mid(x) - 22} ${Y.sym[0]}) scale(.92)">${vIkon(x.sym, x.t).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>`; });
  /* Temperatur */
  s += rad('Temp', '°C', Y.tmp[0] + 14) + `<polyline class="ltemp" points="${d.filter(x => isFinite(x.temp)).map(x => `${mid(x)},${yT(x.temp)}`).join(' ')}"/>`;
  d.forEach((x, i) => { if (i % 3 === 0 && isFinite(x.temp) && (nuX === null || Math.abs(mid(x) - nuX) > 16)) s += `<text class="tval" x="${mid(x)}" y="${yT(x.temp) - 7}" text-anchor="middle">${Math.round(x.temp)}°</text>`; });
  /* Vind: byarna som yta som blir gul eller röd över gränserna, medelvinden som heldragen linje */
  const yta = `M${mid(d[0])},${Y.by[1]} ${d.map(x => `L${mid(x)},${yB(+x.by || 0)}`).join(' ')} L${mid(d.at(-1))},${Y.by[1]}Z`;
  s += rad('Vind', 'm/s', Y.by[0] + 14) + `<clipPath id="byklipp"><path d="${yta}"/></clipPath><path class="byyta" d="${yta}"/>`;
  d.forEach(x => { const n = byNiva(x.by); if (n) s += `<rect class="bys n${n}" clip-path="url(#byklipp)" x="${X(x.t)}" y="${Y.by[0]}" width="${bw + .5}" height="${Y.by[1] - Y.by[0]}"/>`; });
  s += `<polyline class="bylinje" points="${d.map(x => `${mid(x)},${yB(+x.by || 0)}`).join(' ')}"/><polyline class="lvind" points="${d.map(x => `${mid(x)},${yB(+x.v || 0)}`).join(' ')}"/>`;
  if (g) s += `<line class="grans" x1="${PL}" x2="${W - PR}" y1="${yB(g)}" y2="${yB(g)}"/><text class="granslbl" x="${W - PR - 4}" y="${yB(g) - 6}" text-anchor="end">Vindgräns ${g} m/s</text>`;
  else [[14, 'Håll koll 14 m/s'], [20, 'Agera 20 m/s, ingen vindgräns inlagd']].forEach(([v, t]) => { if (v < maxBy) s += `<line class="grans std" x1="${PL}" x2="${W - PR}" y1="${yB(v)}" y2="${yB(v)}"/><text class="granslbl std" x="${W - PR - 4}" y="${yB(v) - 6}" text-anchor="end">${t}</text>`; });
  const imax = d.reduce((m, x, i) => (+x.by || 0) > (+d[m].by || 0) ? i : m, 0);
  d.forEach((x, i) => { const nara = nuX !== null && Math.abs(mid(x) - nuX) < 14; if ((i % 3 === 0 && !nara) || i === imax) s += `<text class="bval n${byNiva(x.by)} ${i === imax ? 'max' : ''}" x="${mid(x) + (nara ? 14 : 0)}" y="${yB(+x.by || 0) - 8}" text-anchor="${nara ? 'start' : 'middle'}">${Math.round(x.by)}</text>`; if (i % 3 === 1) s += `<g class="vpg" transform="translate(${mid(x) - 12} ${Y.pil[0]}) scale(1.05)">${vPil(x.rikt).replace(/^<svg[^>]*style="--r:([\d.]+)deg"[^>]*>/, (m, r) => `<g transform="rotate(${r} 12 12)">`).replace('</svg>', '</g>')}</g>`; });
  /* Regn i blått, med gul eller röd kant överst när det passerar gränserna */
  s += rad('Regn', 'mm/h', Y.mm[0] + 14) + `<line class="bas" x1="${PL}" x2="${W - PR}" y1="${Y.mm[1]}" y2="${Y.mm[1]}"/>`;
  d.forEach(x => { if (+x.mm >= .1) { const n = regnNiva(x.mm), y = yM(+x.mm); s += `<rect class="mm" x="${X(x.t) + 1.5}" y="${y}" width="${bw - 3}" height="${Y.mm[1] - y}"/>${n ? `<rect class="mmkant n${n}" x="${X(x.t) + 1.5}" y="${y}" width="${bw - 3}" height="8"/>` : ''}${+x.mm >= .5 ? `<text class="mmval" x="${mid(x)}" y="${y - 6}" text-anchor="middle">${mmTxt(x.mm)}</text>` : ''}`; } });
  if (!d.some(x => +x.mm >= .1)) s += `<text class="tom" x="${PL + 8}" y="${Y.mm[1] - 8}">Inget regn</text>`;
  /* Åska: sammanhängande timmar med samma nivå blir ett band med procent */
  s += rad('Åska', '%', Y.ask[0] + 4);
  for (let i = 0; i < d.length;) { const n = askNiva(d[i]); let j = i; while (j + 1 < d.length && askNiva(d[j + 1]) === n) j++; if (n) { const l = X(d[i].t), w = X(d[j].t) + bw - l, pr = Math.max(...d.slice(i, j + 1).map(x => +x.ask || 0)), txt = pr ? `${Math.round(pr)} %` : 'Åska'; s += `<rect class="ask n${n}" x="${l}" y="${Y.ask[0]}" width="${w}" height="${Y.ask[1] - Y.ask[0]}"/>${w >= 26 ? `<text class="askval n${n}" x="${l + w / 2}" y="${Y.ask[1] - 8}" text-anchor="middle">${w < 44 && pr ? Math.round(pr) : txt}</text>` : ''}`; } i = j + 1; }
  if (!d.some(x => askNiva(x))) s += `<text class="tom" x="${PL + 8}" y="${Y.ask[1] - 8}">Ingen åskrisk</text>`;
  if (nuX !== null) s += `<line class="nulinje" x1="${nuX}" x2="${nuX}" y1="24" y2="${Y.prog[0] - 2}"/><line class="nulinje" x1="${nuX}" x2="${nuX}" y1="${Y.prog[1] + 2}" y2="${botten}"/><rect class="nutag" x="${nuX - 18}" y="2" width="36" height="22" rx="3"/><text class="nulbl" x="${nuX}" y="18" text-anchor="middle">Nu</text>`;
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

/* Färgreglerna, skrivna utifrån de gränser som gäller just nu */
const vRegler = () => { const g = vGrans(); return `Gul: byar från ${g ? Math.ceil(g * .75) : 14} m/s, minst 1 mm regn i timmen eller viss åskrisk. Röd: byar från ${g || 20} m/s${g ? ' (vindgränsen)' : ''}, minst 4 mm i timmen eller trolig åska.`; };
/* När prognos saknas: vad som hänt, senaste försöket och vad som händer sedan */
const vStatus = () => { const l = live.smhi || {}; return `<section class="vpanel vstatus ingen"><h2>Ingen prognos</h2><p>${l.fel && l.forsok ? `Senaste försöket att hämta från SMHI misslyckades ${klDag(l.forsok)}.` : l.forsok ? `Prognosen hämtas, försöket startade ${klDag(l.forsok)}.` : 'Ingen prognos har hämtats ännu.'} Nytt försök görs automatiskt var ${KALLA.smhi.var}:e minut, eller tryck på Hämta nu.</p><p>Använd under tiden SMHI:s app eller webbplats för vädret på evenemangsområdet.</p></section>`; };
function vVader() {
  const d = timmar(), nu = Date.now(), varn = varnNu(), v = d.find(x => x.t > nu - TIM), g = vGrans();
  const fram = d.filter(x => x.t > nu - TIM).slice(0, 36);
  const sex = fram.slice(0, 6), byMax = sex.length ? Math.max(...sex.map(x => +x.by || 0)) : 0, askP = fram.slice(0, 12).find(x => askNiva(x) === 2), regnP = fram.slice(0, 6).find(x => regnNiva(x.mm) === 2), varm = fram.slice(0, 12).some(x => x.temp >= 27);
  const gammal = d.length && !farsk('smhi'), byT = sex.reduce((m, x) => (+x.by || 0) > (+m?.by || 0) ? x : m, null);
  /* Just nu leder med det beslutet gäller: högsta byn de närmaste sex timmarna, mot vindgränsen */
  const nuKort = v ? `<section class="vpanel vnukort"><h2>${gammal ? 'Senast kända' : 'Just nu'}</h2><div class="vkrad">${vIkon(v.sym, v.t, 'stor')}<p class="vkt"><b>${Math.round(v.temp)}°</b><span>${esc(SYM[v.sym] || '')}</span></p></div>
    <div class="vvind stor n${byNiva(byMax)}">${vPil(v.rikt)}<p><b>Byar upp till ${Math.round(byMax)} m/s</b> ${byT ? 'kl. ' + kl(byT.t) : ''}${g ? byMax >= g ? `, över vindgränsen ${g} m/s` : `, under vindgränsen ${g} m/s` : ''}<br>Nu ${Math.round(v.v)} m/s ${vFran(v.rikt)}, byar ${Math.round(v.by)} m/s. Pilen visar vart vinden blåser.</p></div>
    <p class="vnurad">${+v.mm >= .1 ? `Regn ${mmTxt(v.mm)} mm den här timmen.` : 'Uppehåll den här timmen.'}</p></section>` : '';
  /* Bara den största risken får den fyllda knappen, och skälet står på knappen */
  const askL = fram.slice(0, 12).filter(x => askNiva(x) === 2), maxT = Math.max(...fram.slice(0, 12).map(x => +x.temp || 0));
  const rut = [['aska', 'Åska', askP ? `trolig ${spanKort(askL)}` : '', askP ? 4 : 0], ['vind', 'Vind', byNiva(byMax) ? `byar ${Math.round(byMax)} m/s kl. ${kl(byT.t)}` : '', byNiva(byMax) === 2 ? 3 : byNiva(byMax) ? 1 : 0], ['regn', 'Skyfall', regnP ? `${mmTxt(regnP.mm)} mm kl. ${kl(regnP.t)}` : '', regnP ? 2 : 0], ['varme', 'Värme', varm ? `upp till ${Math.round(maxT)}°` : '', varm ? 1.5 : 0]];
  const topp = rut.reduce((m, x) => x[3] > (m?.[3] || 0) ? x : m, null)?.[0];
  const rutKort = `<section class="vpanel"><h2>Starta väderrutinen</h2><p class="tips">Skapar ett ärende och går direkt till rätt steg. Vid åska frågar rutinen efter avståndet.</p>
    <div class="vrut">${rut.map(([k, t, skal]) => `<button class="btn ${k === topp ? 'pri' : ''}" data-vstart="${k}">${t}${skal ? `<small>${skal}</small>` : ''}</button>`).join('')}</div>
    <p class="tips">${g ? `Vindgräns ${g} m/s.` : 'Ingen vindgräns är inlagd. Färgerna utgår från 14 och 20 m/s i byarna tills du lägger in gränsen.'} <a href="#installningar/evenemanget">Ändra under Inställningar</a></p></section>`;
  return `<div class="inre vsida"><header class="topp2"><h1>Väder</h1><span class="tips">${live.smhi?.ok ? `Från SMHI, hämtat ${klDag(live.smhi.ok)}` : ''}</span><button class="btn" data-hamta>Hämta nu</button></header>
  ${gammal ? `<div class="vstatus"><b>Prognosen är från ${klDag(live.smhi.ok)}, ${sedan(live.smhi.ok)} gammal.</b> Nytt försök görs automatiskt. Färgerna är dämpade tills en ny prognos har hämtats.</div>` : ''}${!d.length ? vStatus() : ''}
  ${fram.length > 2 ? vSamman(fram) : ''}
  ${varn.map(w => `<div class="varn ljus v${{ YELLOW: 1, ORANGE: 2, RED: 3 }[w.niva] || 1}"><b>${{ YELLOW: 'Gul', ORANGE: 'Orange', RED: 'Röd' }[w.niva] || ''} varning från SMHI: ${esc(w.hand)}</b><p>${esc(w.nsv || '')}, från ${klDag(w.fran)}${w.till ? ` till ${klDag(w.till)}` : ''}</p></div>`).join('')}
  <div class="vtopp ${gammal ? 'vgammal' : ''}">${nuKort}${rutKort}</div>
  ${fram.length > 2 ? `<section class="vdiagram ${gammal ? 'vgammal' : ''}"><h2>De närmaste ${fram.length} timmarna</h2><p class="tips vfork"><span class="f1">Håll koll</span><span class="f2">Agera</span><span class="fy">Byar</span><span class="fl">Medelvind</span><span class="fp">Programtid</span> Pilarna visar vart vinden blåser.</p><p class="tips vregel">${vRegler()}</p>${vDiagram(fram, nu)}</section>` : d.length ? `<p class="ing">${vaderText()}</p>` : ''}
  ${d.length ? `<div class="vkorten ${gammal ? 'vgammal' : ''}">${vDagkort(d, nu)}</div><details class="vtimme"><summary>Timme för timme</summary>${vTabell(fram)}</details>` : ''}
  <p class="tips">Prognosen gäller evenemangsområdet.</p></div>`;
}
const vTabell = l => `<table class="vtab"><thead><tr><th>Tid</th><th>Väder</th><th class="h">Temp</th><th class="h">Vind, m/s</th><th class="h">Byar, m/s</th><th class="h">Regn</th><th class="h">Åskrisk</th></tr></thead><tbody>${l.map((x, i) => `${i === 0 || new Date(x.t).getHours() === 0 ? `<tr class="vdag"><th colspan="7">${esc(dagTxt(x.t))}</th></tr>` : ''}<tr class="${x.t <= Date.now() && Date.now() < x.t + TIM ? 'vnu' : ''}"><td>${kl(x.t)}</td><td>${vIkon(x.sym, x.t, 'liten')} ${esc(SYM[x.sym] || '')}</td><td class="h">${isFinite(x.temp) ? Math.round(x.temp) + '°' : ''}</td><td class="h">${vPil(x.rikt)} ${isFinite(x.v) ? Math.round(x.v) : ''}</td><td class="h n${byNiva(x.by)}">${isFinite(x.by) ? Math.round(x.by) : ''}</td><td class="h n${regnNiva(x.mm)}">${+x.mm >= .1 ? mmTxt(x.mm) + ' mm' : ''}</td><td class="h n${askNiva(x)}">${+x.ask >= 1 ? Math.round(x.ask) + ' %' : askSym(x.sym) ? 'Åska' : ''}</td></tr>`).join('')}</tbody></table>`;

/* Starta väderrutinen på rätt steg: svaren ges i tur och ordning så att vägen dit syns i ärendets logg */
function vaderRutin(k) {
  const vag = [k];
  const f = JSON.stringify({ arenden: S.arenden, nr: S.nr, logg: S.logg }), v = () => toast('Ärende skapat för vädret.', () => { S = { ...S, ...JSON.parse(f) }; spara(); ga('vader'); });
  const a = skapa('vader', '', { aska: 'Åska', vind: 'Kraftig vind', regn: 'Skyfall', varme: 'Värme' }[k] || 'Väder', 'Annat');
  for (const t of vag) { const n = steget(a.guide), i = n ? n.a.findIndex(x => x[1] === t) : -1; if (i < 0) break; svara(a.guide, i, a); }
  spara(); ga('arende/' + a.id); v();
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-vstart]'); if (b) vaderRutin(b.dataset.vstart);
});
