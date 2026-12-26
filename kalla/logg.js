/* ---------- Loggbok och snabbval av platser ----------
   Loggboken är för det som ska dokumenteras men inte är ett ärende: besked från polisen,
   beslut från staben, radiotrafik. Poster går inte att ta bort, bara rätta med en ny post. */

/* Flikar inom en sida, till exempel Ärenden, Loggbok och Rapport */
function flikrad(lista, akt) { return `<nav class="underflik" aria-label="Del av sidan">${lista.map(([h, t]) => `<a href="#${h}" ${h === akt ? 'aria-current="page"' : ''}>${t}</a>`).join('')}</nav>`; }
const arFlikar = akt => flikrad([['arenden', 'Ärenden'], ['logg', 'Loggbok'], ['rapport', 'Rapport'], ['analys', 'Analys'], ['overlamning', 'Överlämning']], akt);
const rutFlikar = akt => flikrad([['rutiner', 'Rutiner'], ['utrop', 'Utrop']], akt);

let lgSok = '', lgAlla = false, lgMax = 300; /* så många rader visas innan man ber om fler */
function loggPost(text, tid) { const p = { id: id(), tid: tid || iso(), text, ...(opIni() ? { av: opIni() } : {}) }; S.logg.push(p); return p; }
/* Klockslag som skrivs in gäller i dag, eller i går om tiden ligger långt fram */
function loggTid(kl_) { const m = tolkKl(kl_); if (m == null) return null; const d = new Date(); d.setHours(0, m, 0, 0); if (d.getTime() - Date.now() > 6 * TIM) d.setDate(d.getDate() - 1); return d.toISOString(); }
function loggRader() {
  const q = lgSok.trim().toLowerCase();
  const egna = S.logg.map(l => ({ tid: l.tid, av: l.av, text: l.text, rattad: l.rattad }));
  const ar = lgAlla ? S.arenden.flatMap(a => a.logg.map(l => ({ tid: l.tid, av: l.av, text: l.text + (l.not ? ` (${l.not})` : ''), ar: a }))) : [];
  return [...egna, ...ar].filter(l => !q || `${l.text} ${l.av || ''} ${l.ar ? l.ar.nr + ' ' + l.ar.typ + ' ' + l.ar.plats : ''}`.toLowerCase().includes(q)).sort((a, b) => ms(b.tid) - ms(a.tid));
}
function vLogg() {
  const r = loggRader();
  return `<div class="inre"><header class="topp2"><h1>Loggbok</h1></header>${arFlikar('logg')}
  <p class="ing">För det som ska dokumenteras men inte är ett ärende, till exempel besked från polisen, beslut från staben eller radiotrafik. Lämna klockslaget tomt för att använda tiden nu.</p>
  <div class="lgform"><input id="lgkl" inputmode="decimal" maxlength="5" placeholder="${kl(Date.now())}" aria-label="Klockslag, tomt betyder nu" autocomplete="off"><input id="lgtext" maxlength="400" placeholder="Vad har hänt eller beslutats?" aria-label="Vad har hänt eller beslutats" autocomplete="off"><button class="btn pri" data-lglogga>Logga</button></div>
  <div class="lgfilter"><input id="lgsok" type="search" placeholder="Sök i loggboken" aria-label="Sök i loggboken" value="${esc(lgSok)}"><label class="ochk"><input type="checkbox" id="lgalla" ${lgAlla ? 'checked' : ''}> Visa även händelser i ärenden</label><button class="btn" data-lgexcel ${r.length ? '' : 'disabled'}>Excel</button></div>
  ${perDag(r.slice(0, lgMax), l => l.tid).map(([d, x]) => `<h2 class="dagrub">${dagRub(d)}</h2><ul class="logg lgbok">${x.map(l => `<li class="${l.ar ? 'lgar' : ''}"><time>${kl(ms(l.tid))}</time><small class="av">${esc(l.av || '')}</small><span>${l.ar ? `<a href="#arende/${l.ar.id}">Ärende ${l.ar.nr}</a> ` : ''}${esc(l.text)}</span></li>`).join('')}</ul>`).join('') || `<p class="ing">${lgSok ? 'Inget i loggboken matchar sökningen.' : 'Loggboken är tom.'}</p>`}${r.length > lgMax ? `<button class="btn lagg" data-lgfler>Visa fler, ${r.length - lgMax} äldre händelser till</button>` : ''}</div>`;
}
function logga_() {
  const t = $('#lgtext'), k = $('#lgkl'), text = t.value.trim(); if (!text) return t.focus();
  const tid = k.value.trim() ? loggTid(k.value) : iso(); if (!tid) { toast('Skriv klockslaget som 21.30, eller lämna det tomt.'); return k.focus(); }
  loggPost(text, tid); spara(); rita(); $('#lgtext')?.focus();
}
function loggExcel() {
  const D = t => ({ d: ms(t) });
  xlsxBok(`loggbok-${stampel()}`, [{ namn: S.ovning ? 'Loggbok (övning)' : 'Loggbok', rader: [['Tid', 'Av', 'Ärende', 'Händelse'], ...loggRader().reverse().map(l => [D(l.tid), l.av || '', l.ar ? l.ar.nr : '', l.text])], bredd: [17, 8, 8, 80] }]);
}

/* ---------- Snabbval av platser i Nytt ärende ---------- */
/* Uppräkningar av flera platser passar inte som svar på var något har hänt */
const UPPRAKNING = ['hjärtstartare', 'brandsläckare', 'inryckningsvägar'], platsVarden = () => Object.entries(S.inst.platser).filter(([k]) => !UPPRAKNING.includes(k)).map(x => x[1]);
const snabbplatser = () => [...new Set([...S.scener.map(s => s.namn), ...(S.inst.snabbplatser || []), ...platsVarden()].map(x => String(x || '').trim()).filter(Boolean))];
const platsval = () => { const l = snabbplatser(); return l.length ? `<div class="platsval" role="group" aria-label="Välj plats">${l.map(p => `<button type="button" data-plval="${esc(p)}">${esc(p)}</button>`).join('')}</div>` : ''; };

$('#sida').addEventListener('click', e => {
  const b = e.target.closest?.('button'); if (!b) return; const d = b.dataset;
  if ('plval' in d) { const i = $('#nplats'); if (i) { i.value = d.plval; ny.plats = d.plval; alla$('[data-plval]').forEach(x => x.setAttribute('aria-pressed', x === b)); $('#nbesk')?.focus(); } return; }
  if ('lgfler' in d) { lgMax += 700; return rita(); }
  if ('lglogga' in d) return logga_();
  if ('lgexcel' in d) { try { loggExcel(); } catch (f) { console.error(f); toast('Exporten misslyckades. Försök igen.'); } }
});
$('#sida').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.target.id === 'lgtext' || e.target.id === 'lgkl')) { e.preventDefault(); logga_(); } });
$('#sida').addEventListener('input', e => { if (e.target.id !== 'lgsok') return; lgSok = e.target.value; rita(); const s = $('#lgsok'); s.focus(); s.setSelectionRange(lgSok.length, lgSok.length); });
$('#sida').addEventListener('change', e => {
  if (e.target.id === 'lgalla') { lgAlla = e.target.checked; return rita(); }
  if ('snabbpl' in e.target.dataset) { S.inst.snabbplatser = e.target.value.split('\n').map(x => x.trim()).filter(Boolean).slice(0, 40); spara(); }
});
