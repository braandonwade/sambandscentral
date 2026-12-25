'use strict';
/* Allt som matas in sparas i webbläsarens localStorage. Inget skickas ut.
   Sidan hämtar bara öppna data: väder och varningar från SMHI och VMA från Sveriges Radio. */
const NYCKEL = 'sambandsskarm-v3', GAMMAL = 'sambandsskarm-v2', LIVE = 'sambandsskarm-live-v3';
const $ = (s, r = document) => r.querySelector(s), alla$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const id = () => Math.random().toString(36).slice(2, 9);
const MIN = 6e4, TIM = 36e5, p2 = n => String(n).padStart(2, '0');
const lok = d => { d = new Date(d); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}T${p2(d.getHours())}:${p2(d.getMinutes())}`; };
const ms = s => s ? new Date(s).getTime() : NaN, iso = () => new Date().toISOString();
const kl = t => { const d = new Date(t); return isNaN(d) ? '–' : `${p2(d.getHours())}.${p2(d.getMinutes())}`; };
const DAGF = new Intl.DateTimeFormat('sv-SE', { weekday: 'short', day: 'numeric', month: 'short' }), dagTxt = t => DAGF.format(new Date(t));
const klDag = t => new Date(t).toDateString() === new Date().toDateString() || Math.abs(t - Date.now()) < 8 * TIM ? kl(t) : dagTxt(t) + ' ' + kl(t);
const langd = m => m < 60 ? `${m} min` : m < 1440 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` : `${Math.round(m / 1440)} dygn`;
const omTid = t => { const m = Math.round((t - Date.now()) / MIN); return m === 0 ? 'nu' : m < 0 ? `${langd(-m)} sen` : `om ${langd(m)}`; };
const sedan = t => langd(Math.max(0, Math.floor((Date.now() - t) / MIN)));
const num = v => { const n = parseFloat(String(v ?? '').replace(/\s/g, '').replace(',', '.')); return isFinite(n) ? n : null; };
const hel = v => Math.max(0, Math.round(num(v) || 0)), tal = n => Math.round(n).toLocaleString('sv-SE');

const KLASS = { '': 'Ej klassad', gron: 'Grön', gul: 'Gul', org: 'Orange', rod: 'Röd' };
const LAGEN = ['Normalläge', 'Förhöjt läge', 'Allvarligt läge'];
const STATUS = ['Ny', 'Pågår', 'Väntar', 'Avslutat'], PRIO = ['Låg', 'Medel', 'Hög'];
const ANMALT = ['', 'Radio', 'Telefon', 'På plats', 'Polisen', 'Annat'];

function tomt() {
  return { v: 3, rv: 26, exempel: false, lage: 0, lageText: '', medd: '', meddTid: '', nr: 1,
    inst: { namn: 'Västerås Cityfestival', start: '', dagar: 3, lat: 59.61, lon: 16.5448, paminn: 15, vind: '', hallpam: 10, morkt: 'auto', platser: { ...Object.fromEntries(PLATSER.map(p => [p, ''])), 'farliga platser i området': 'Svartån' }, snabbplatser: [] },
    scener: [], spel: [], hall: [], arenden: [], utkast: [], logg: [], aska: { niva: 0, tid: '' }, utrop: GRUNDUTROP(), scenarier: GRUNDSCEN(), ovning: null, resurser: [], org: grundOrg(), talgrupper: nyaTalgrupper(), op: { ini: '', sedan: '' }, pass: [], rutiner: GRUNDRUTINER().map(r => ({ fast: '', ...r, steg: r.steg.map(n => ({ rub: STEGNAMN[r.id]?.[n.id] || '', h: '', g: [], s: '', p: '', r: [], t: '', ...n, gi: (n.g || []).map((_, i) => (r.gp || '') + i) })) })) };
}
const avtryck = r => { let h = 5381; for (const c of JSON.stringify([r.namn, r.steg.map(n => [n.id, n.f || '', n.h || '', n.g, n.s || '', n.p || '', n.r, String(n.t || ''), n.a])])) h = (h * 33 ^ c.charCodeAt(0)) >>> 0; return h; };
const SAKNAD_6 = 966647067;
const GAMMAL_SAKNAD = 636383122;
const GAMMAL_VADER = 3933190063, GAMMAL_SJUK = 2510300942, GAMMAL_BERUS = 1108213055, GAMMAL_BRAND2 = 675398003, GAMMAL_SAKNAD2 = 3291802897, GAMMAL_BARN = 2953856733, GAMMAL_PDV2 = 1955667880, GAMMAL_BRAK2 = 2365591835;
const GAMMAL_PDV = 1963629323;
const GAMMAL_TRANGSEL = 334563205, GAMMAL_FOREMAL = 722549229, GAMMAL_HOT = 1799648914, GAMMAL_OFRED = 389744414, GAMMAL_VADER2 = 313996545, GAMMAL_TEKNIK = 644712242, GAMMAL_TRAFIK = 59463215, GAMMAL_PDV3 = 4014722647, GAMMAL_BESLUT = 2897625202, GAMMAL_OVRIGT = 1068714124;
const GAMMAL_BRAK = 1704008085;
const GAMMAL_BRAND = 1812872793;
const arId = v => typeof v === 'string' && /^\w+$/.test(v);
/* Ser till att en inläst fil eller äldre data har rätt form */
/* Tidigare hade varje roll arbetspass. Alla namn som fanns där följer med, så att inget försvinner. */
function namnFranPass(n) {
  const v = Array.isArray(n.pass) ? n.pass.filter(Boolean) : [], alla = k => [...new Set(v.map(x => String(x[k] || '').trim()).filter(Boolean))].join(', '); delete n.pass;
  if (!n.namn && !n.tel) { n.namn = alla('namn'); n.tel = alla('tel'); }
}
/* Uppgifter ur en fil kan vara trasiga eller manipulerade. Nummer ska vara tal, och en tid som inte går att läsa får aldrig stoppa en sida.
   Tider som måste finnas får närmaste kända tid, och det syns i texten. Övriga blir tomma. */
const tidOk = t => typeof t === 'string' && !isNaN(ms(t)), OLASLIG = ' (tiden gick inte att läsa)';
function stadaTider(s) {
  const text = (o, k) => { for (const f of k) o[f] = o[f] == null || typeof o[f] === 'object' ? '' : String(o[f]); }, valfri = (o, k) => { for (const f of k) if (o[f] != null && o[f] !== '' && !tidOk(o[f])) o[f] = ''; };
  const rader = (l, fore) => l.filter(r => r && typeof r === 'object').map(r => { if (r.hist != null) r.hist = (Array.isArray(r.hist) ? r.hist : []).filter(h => h && typeof h === 'object'); r.text = String(r.text ?? ''); if (tidOk(r.tid)) fore = r.tid; else { r.tid = fore; r.text += OLASLIG; } r.hist?.forEach(h => { if (!tidOk(h.tid)) h.tid = r.tid; }); return r; });
  const nu = iso(); let nr = Math.max(0, ...s.arenden.map(a => hel(a.nr)));
  s.arenden.forEach(a => { a.nr = hel(a.nr) || ++nr; });
  [...s.arenden, ...s.utkast].forEach(a => { text(a, ['typ', 'plats', 'besk', 'anm']); if (!tidOk(a.oppnad)) a.oppnad = a.logg.find(l => tidOk(l?.tid))?.tid || (tidOk(a.upd) ? a.upd : nu); a.logg = rader(a.logg, a.oppnad); if (!tidOk(a.upd)) a.upd = a.logg.at(-1)?.tid || a.oppnad; valfri(a, ['folj']);
    if (a.guide) { const g = a.guide; if (typeof g !== 'object') { a.guide = null; return; } if (!Array.isArray(g.vag)) g.vag = []; g.vag = g.vag.filter(Array.isArray); if (typeof g.gjort !== 'object') g.gjort = {}; } });
  s.logg = rader(s.logg, s.logg.find(l => tidOk(l.tid))?.tid || nu);
  s.spel.forEach(g => { text(g, ['artist']); valfri(g, ['a', 'e']); }); s.hall.forEach(h => { text(h, ['namn', 'ansv', 'info']); valfri(h, ['tid', 'slut', 'klar']); }); s.scener.forEach(c => text(c, ['namn']));
  valfri(s, ['meddTid']); text(s, ['lageText', 'medd']); valfri(s.aska, ['tid']); valfri(s.op, ['sedan']); s.pass = s.pass.filter(p => tidOk(p.fran)); s.pass.forEach(p => valfri(p, ['till']));
  valfri(s.inst, ['start']); for (const [k, v] of Object.entries(tomt().inst)) if (typeof v === 'number' && !isFinite(parseFloat(s.inst[k]))) s.inst[k] = v; text(s.inst, ['namn']);
  if (s.ovning) { const o = s.ovning; text(o, ['namn', 'aktiv']); if (!tidOk(o.start)) o.start = nu; valfri(o, ['slut']); o.injekt = o.injekt.filter(i => i && typeof i === 'object'); o.injekt.forEach(i => { i.min = hel(i.min); text(i, ['text']); valfri(i, ['visad', 'mottagen', 'skapad']); }); }
  s.rutiner.forEach(r => { r.namn = String(r.namn ?? 'Rutin'); r.steg.forEach(n => { if (n.t && !(+n.t > 0)) n.t = ''; for (const f of ['f', 'h', 's', 'p', 'rub']) if (n[f] != null && typeof n[f] !== 'string') n[f] = ''; }); });
}
function stada(x) {
  if (!x || typeof x !== 'object' || !Array.isArray(x.spel) || !Array.isArray(x.arenden)) return null;
  /* En rutin som inte är ändrad sparas bara med sitt id och hämtas från koden */
  if (Array.isArray(x.rutiner) && x.rutiner.some(r => typeof r === 'string')) x = { ...x, rutiner: x.rutiner.map(r => typeof r === 'string' ? (grundR()[r] ? structuredClone(grundR()[r].r) : null) : r).filter(Boolean) };
  const t = tomt();
  if (x.v !== 3) { // uppgifter från den första versionen följer med
    const R = { 'Sjukvård': 'sjuk', Ordning: 'brak', Brand: 'brand', 'Trängsel': 'trangsel', 'Borttappat barn': 'saknad', Teknik: 'teknik', Trafik: 'trafik', 'Väder': 'vader' };
    let nr = 1; x = { ...x, v: 3, rutiner: t.rutiner, hall: x.hall, resurser: (x.resurser || []).map(r => ({ ...r, ur: Math.max(0, hel(r.tot) - hel(r.lediga)), kontakt: '' })), arenden: x.arenden.filter(Boolean).map(a => ({ id: a.id, nr: nr++, typ: a.typ, rutin: R[a.typ] || 'ovrigt', plats: a.plats, besk: a.not, prio: a.prio, stat: a.stat === 'Avslutad' ? 'Avslutat' : a.stat === 'Väntar på åtgärd' ? 'Väntar' : a.stat, oppnad: a.oppnad, upd: a.upd, logg: [{ tid: a.oppnad, text: 'Ärendet öppnat' }] })), nr };
  }
  const rv = x.rv || 1, s = { ...t, ...x, rv: 26, talgrupper: x.talgrupper }; s.inst = { ...t.inst, ...x.inst, platser: { ...t.inst.platser, ...x.inst?.platser } }; s.lage = [0, 1, 2].includes(+s.lage) ? +s.lage : 0;
  if (!Array.isArray(x.org)) s.org = grundOrg(Array.isArray(s.resurser) ? s.resurser.filter(r => r && typeof r.namn === 'string') : []);
  for (const k of ['scener', 'spel', 'hall', 'arenden', 'utkast', 'logg', 'utrop', 'scenarier', 'resurser', 'rutiner', 'org']) s[k] = (Array.isArray(s[k]) ? s[k] : []).filter(r => r && typeof r === 'object').map(r => ({ ...r, id: arId(r.id) ? r.id : id() }));
  s.spel.forEach(g => { if (!(g.klass in KLASS)) g.klass = ''; });
  s.inst.snabbplatser = Array.isArray(s.inst.snabbplatser) ? s.inst.snabbplatser.map(String).filter(Boolean) : [];
  s.logg.forEach(l => { l.text = String(l.text ?? ''); l.tid = String(l.tid || iso()); }); s.utrop.forEach(u => { for (const k of ['titel', 'sv', 'en']) u[k] = String(u[k] ?? ''); });
  s.scenarier.forEach(c => { c.namn = String(c.namn || 'Scenario'); c.injekt = (Array.isArray(c.injekt) ? c.injekt : []).filter(j => j && typeof j === 'object').map(j => ({ ...j, id: arId(j.id) ? j.id : 'i' + id(), min: hel(j.min), text: String(j.text ?? '') })); });
  s.ovning = s.ovning && typeof s.ovning === 'object' && Array.isArray(s.ovning.injekt) ? s.ovning : null;
  if (Array.isArray(x.org) && x.org.length && x.org.every(n => !n || !('alias' in n))) { const g = grundOrg(); x.org.forEach(n => { const m = n && g.find(q => q.roll === n.roll); if (m) { n.alias = m.alias; n.extern = m.extern; } }); } // äldre organisation: lägg till andra namn som rutinerna använder
  s.hall.forEach(h => { h.pam = h.pam === '' || h.pam == null || !(+h.pam >= 0) ? '' : Math.round(+h.pam); });
  s.aska = s.aska && [0, 1, 2, 3, 4].includes(+s.aska.niva) ? { niva: +s.aska.niva, tid: String(s.aska.tid || '') } : { niva: 0, tid: '' }; s.inst.vind = +s.inst.vind > 0 ? +s.inst.vind : '';
  s.op = s.op && typeof s.op === 'object' ? { ini: String(s.op.ini || '').slice(0, 6), sedan: String(s.op.sedan || '') } : { ini: '', sedan: '' }; s.pass = Array.isArray(s.pass) ? s.pass.filter(p => p && p.ini).map(p => ({ ini: String(p.ini).slice(0, 6), fran: String(p.fran || ''), till: String(p.till || '') })) : [];
  s.org.forEach(n => { for (const k of ['roll', 'under', 'alias', 'ansvar', 'beslut', 'kanal', 'res', 'namn', 'tel']) n[k] = String(n[k] ?? ''); n.extern = !!n.extern; n.sida = !!n.sida; n.linje = !!n.linje && !n.sida; n.fri = !!n.fri; delete n.fx; delete n.fy; for (const k of ['bx', 'by', 'sx', 'sy']) n[k] = isFinite(n[k]) && n[k] !== null ? Math.max(0, +n[k]) : null; n.stod = Array.isArray(n.stod) ? n.stod.map(String) : []; if (n.fri) { n.under = ''; n.sida = false; n.linje = false; } n.ihop = !!n.ihop; delete n.resNamn; namnFranPass(n); });
  s.rutiner.forEach(r => { r.steg = (Array.isArray(r.steg) ? r.steg : []).filter(n => n && arId(n.id)); r.steg.forEach(n => { for (const k of ['g', 'r', 'a']) n[k] = Array.isArray(n[k]) ? n[k] : []; n.g = n.g.map(t => String(t ?? '')); n.r = n.r.filter(t => typeof t === 'string'); n.a = n.a.filter(Array.isArray); n.gi = n.g.map((_, i) => arId(n.gi?.[i]) ? n.gi[i] : String(i)); }); }); s.rutiner = s.rutiner.filter(r => r.steg.length); if (!s.rutiner.length) s.rutiner = t.rutiner;
  /* Nya rutiner ersätter de gamla om ingen har ändrat dem, annars läggs de bredvid */
  const ersatt = (rid, gammal, namn, ikon) => { const i = s.rutiner.findIndex(q => q.id === rid), m = t.rutiner.find(q => q.id === rid); if (i < 0 || avtryck(s.rutiner[i]) !== gammal) {
      /* Finns ett tidigare förslag som ingen har ändrat byts det ut. Annars får det nya ett eget nummer. */
      const forra = s.rutiner.filter(q => new RegExp(`^${rid}\\d+$`).test(q.id)), som = a => forra.find(q => avtryck({ ...q, namn: m.namn }) === a); if (som(avtryck(m))) return;
      const byt = som(gammal); if (byt) { Object.assign(byt, { ...m, id: byt.id, namn, ikon }); return; }
      let k = 2; while (s.rutiner.some(q => q.id === rid + k)) k++; s.rutiner.push({ ...m, id: rid + k, namn, ikon }); } else s.rutiner[i] = { ...m, ikon: s.rutiner[i].ikon }; };
  if (rv < 3) ersatt('brand', GAMMAL_BRAND, 'Brand eller rök, nytt förslag', 'flame');
  if (rv < 4) ersatt('brak', GAMMAL_BRAK, 'Bråk eller våld, nytt förslag', 'swords');
  if (rv < 5) ersatt('pdv', GAMMAL_PDV, 'Pågående dödligt våld, nytt förslag', 'siren');
  if (rv < 6) ersatt('saknad', GAMMAL_SAKNAD, 'Någon saknas, nytt förslag', 'search');
  if (rv === 6) ersatt('saknad', SAKNAD_6, 'Någon saknas, nytt förslag', 'search');
  if (rv < 11 && (q => !q || avtryck(q) !== avtryck(t.rutiner.find(m => m.id === 'vader')))(s.rutiner.find(q => q.id === 'vader'))) ersatt('vader', GAMMAL_VADER, 'Åska, vind, skyfall eller värme, nytt förslag', 'cloud-lightning');
  if (rv < 20) s.utrop.forEach(u => { if (String(u.sv).includes('{skyddsplatser vid åska}')) { const n = t.utrop.find(x => x.titel === u.titel); if (n) { u.sv = n.sv; u.en = n.en; } } }); // inga byggnader att söka skydd i på torget
  if (rv < 26) { // rutinerna efter genomgången i december 2026. Första talet är versionen då rutinen byttes.
    for (const [, rid, gammal, namn, ikon] of [[12, 'sjuk', GAMMAL_SJUK, 'Sjuk eller skadad, nytt förslag', 'heart-pulse'], [12, 'berus', GAMMAL_BERUS, 'Berusad eller påverkad, nytt förslag', 'beer'], [13, 'brand', GAMMAL_BRAND2, 'Brand eller rök, nytt förslag', 'flame'], [14, 'brak', GAMMAL_BRAK2, 'Bråk eller våld, nytt förslag', 'swords'], [15, 'pdv', GAMMAL_PDV2, 'Pågående dödligt våld, nytt förslag', 'siren'], [16, 'saknad', GAMMAL_SAKNAD2, 'Någon saknas, nytt förslag', 'user-search'], [16, 'barn', GAMMAL_BARN, 'Ensamt barn hittat, nytt förslag', 'baby'], [17, 'trangsel', GAMMAL_TRANGSEL, 'Trängsel, nytt förslag', 'users'], [17, 'foremal', GAMMAL_FOREMAL, 'Misstänkt föremål, nytt förslag', 'backpack'], [18, 'hot', GAMMAL_HOT, 'Hot eller bombhot, nytt förslag', 'bomb'], [19, 'ofred', GAMMAL_OFRED, 'Ofredande eller övergrepp, nytt förslag', 'hand'], [20, 'vader', GAMMAL_VADER2, 'Åska, vind, skyfall eller värme, nytt förslag', 'cloud-lightning'], [21, 'teknik', GAMMAL_TEKNIK, 'El eller teknik, nytt förslag', 'plug-zap'], [22, 'trafik', GAMMAL_TRAFIK, 'Fordon eller trafik, nytt förslag', 'car'], [23, 'pdv', GAMMAL_PDV3, 'Pågående dödligt våld, nytt förslag', 'siren'], [24, 'beslut', GAMMAL_BESLUT, 'Paus eller utrymning, nytt förslag', 'megaphone'], [25, 'ovrigt', GAMMAL_OVRIGT, 'Annat, nytt förslag', 'circle-help'], [26, 'sjuk', 3325610588, 'Sjuk eller skadad, nytt förslag', 'heart-pulse'], [26, 'brand', 735042158, 'Brand eller rök, nytt förslag', 'flame'], [26, 'brak', 986262814, 'Bråk eller våld, nytt förslag', 'swords'], [26, 'pdv', 116010555, 'Pågående dödligt våld, nytt förslag', 'siren'], [26, 'saknad', 3167809419, 'Någon saknas, nytt förslag', 'user-search'], [26, 'barn', 1607710420, 'Ensamt barn hittat, nytt förslag', 'baby'], [26, 'trangsel', 141742417, 'Trängsel, nytt förslag', 'users'], [26, 'vader', 4213632523, 'Åska, vind, skyfall eller värme, nytt förslag', 'cloud-lightning'], [26, 'trafik', 4142832405, 'Fordon eller trafik, nytt förslag', 'car'], [26, 'beslut', 1675462402, 'Paus eller utrymning, nytt förslag', 'megaphone']].filter(x => rv < x[0])) {
      const ny = avtryck(t.rutiner.find(q => q.id === rid)), har = () => { const q = s.rutiner.find(q => q.id === rid); return !!q && avtryck(q) === ny; }; if (!har()) ersatt(rid, gammal, namn, ikon);
      /* Åtgärderna har bytt plats. Ett öppet ärende får därför bocka av på nytt, så att ingen bock hamnar på fel åtgärd. Loggen behålls. */
      /* Finns inte steget kvar börjar guiden om från första steget. */
      if (har()) s.arenden.forEach(a => { if (a.guide?.r === rid && a.guide.s && !s.rutiner.find(q => q.id === rid).steg.some(n => n.id === a.guide.s)) a.guide.s = 'start'; if (a.stat !== 'Avslutat' && a.guide?.gjort) for (const k of Object.keys(a.guide.gjort)) if (k.startsWith(rid + ':')) delete a.guide.gjort[k]; });
    }
    if (rv < 16 && s.org.length && !s.org.some(n => /uas|drönar/i.test(n.roll + ' ' + n.alias))) { const sak = s.org.find(n => n.roll === 'Säkerhetschef'); s.org.push(nyRoll('UAS-resurs', sak ? sak.id : '', { alias: 'Drönare', ansvar: UASANSVAR })); }
    if (Array.isArray(s.org)) s.org.forEach(n => { if (n?.alias === 'Scenansvarig') n.alias = 'Scenansvarig, Scenchef'; if (n?.alias === 'Teknik, Tekniker') n.alias += ', Elektriker'; if (n?.roll === 'Frivilliga beredskapsgruppen' && !n.alias) n.alias = 'FBG'; });
  }
  if (rv < 8 && Array.isArray(s.org) && s.org.length && [GAMLA_GRUND, GAMLA_GRUND.replace('|Kommunikatör', '')].includes(s.org.map(n => n?.roll).join('|')) && (s.exempel || !s.org.some(n => n?.namn || n?.tel))) s.org = grundOrg(s.resurser || []); // orörd grundorganisation: byt till evenemangets organisation
  if (rv < 9 && Array.isArray(s.org)) { const sak = s.org.find(n => n?.roll === 'Säkerhetschef'); if (sak) s.org.forEach(n => { if (n && n.under === sak.id && !('sida' in n) && ['Biträdande säkerhetschef', 'Stabschef trygghets- och ledningscentral', 'Tjänsteman i beredskap'].includes(n.roll)) n.sida = true; }); } // stödfunktioner som i säkerhetsorganisationen
  if (rv < 10 && Array.isArray(s.org)) s.org.forEach(n => { if (n && !n.fri && /^(stabschef )?trygghets- och ledningscentral$/i.test(String(n.roll).trim())) { n.fri = true; n.under = ''; n.sida = false; n.stod = []; } }); // trygghets- och ledningscentralen stöttar hela organisationen
  /* Verktyget används för alla slags evenemang. Byter bara grundtexterna, inte sådant som någon har skrivit själv. */
  s.rutiner.forEach(r => r.steg.forEach(n => { if (typeof n.s === 'string') n.s = n.s.replaceAll('ringer från festivalens sambandscentral', 'ringer från evenemangets sambandscentral').replaceAll('] under festivalen. [', '] under evenemanget. [').replaceAll('] under festivalen. Senast', '] under evenemanget. Senast'); }));
  s.org.forEach(n => { if (n.ansvar === 'Leder festivalen och ansvarar för programmet.') n.ansvar = 'Leder evenemanget och ansvarar för programmet.'; if (n.alias === 'Festivalledning' && !JSON.stringify(s.rutiner).includes('Festivalledning')) n.alias = 'Evenemangsledning'; });
  stadaSamband(s); exSamband(s, x);
  if (rv < 7 && !s.inst.platser['farliga platser i området']) s.inst.platser['farliga platser i området'] = 'Svartån';
  if (rv < 2) { // namn på stegen, och nytt innehåll i steget för medvetslös om ingen har ändrat det
    const g = { brand: { lage: 'Det brinner, rädda och larma', sprider: 'Branden går inte att släcka', vanta: 'Väntar på räddningstjänsten', slackt: 'Branden är släckt' }, brak: { pagar: 'Pågår bråket?', ingrip: 'Ordningsvakter ingriper', skada: 'Kontrollera skador', efter: 'Avslut efter bråk' }, pdv: { led: 'Polisen leder insatsen', led2: 'Insatsen pågår' }, saknad: { direkt: 'Barn eller sårbar vuxen, polisen direkt', sok: 'Sökning i området', eskalera: 'Inte hittad, polisen leder', hittad: 'Personen är hittad' } };
    s.rutiner.forEach(r => r.steg.forEach(n => { n.rub ||= (!r.gp && g[r.id]?.[n.id]) || STEGNAMN[r.id]?.[n.id] || ''; }));
    const r = s.rutiner.find(q => q.id === 'sjuk'), n = r?.steg.find(q => q.id === 'medvetslos'), m = t.rutiner.find(q => q.id === 'sjuk').steg.find(q => q.id === 'medvetslos');
    if (n && n.f === 'Har sjukvården tagit över?' && JSON.stringify(n.a) === '[["Ja","efter"],["Nej, personen slutar andas normalt","hjartstopp"]]') { n.f = m.f; n.a = m.a; n.h ||= m.h; r.fast = ''; }
  }
  [...s.arenden, ...s.utkast].forEach(a => { if (!STATUS.includes(a.stat)) a.stat = 'Pågår'; if (!PRIO.includes(a.prio)) a.prio = 'Medel'; a.logg = Array.isArray(a.logg) ? a.logg : []; a.res = a.res && typeof a.res === 'object' ? a.res : {}; if (a.guide) { a.guide.vag ||= []; a.guide.gjort ||= {}; } });
  stadaTider(s);
  /* Äldre exempeldata hade telefonnummer som kan tillhöra någon. Serien 070-174 06 05 till 99 är reserverad för påhittade personer. */
  s.org.forEach(n => { if (/^070-100 10 (0[1-9]|10)$/.test(n.tel)) n.tel = exTel(+n.tel.slice(-2)); });
  s.nr = Math.max(hel(s.nr), 1, ...s.arenden.map(a => a.nr + 1));
  return s;
}
/* Förhandsvisningar och hårt låsta webbläsare blockerar lagring. Då fungerar sidan, men inget sparas. */
const LAGRING = (() => { try { localStorage.setItem('sambandsskarm-test', '1'); localStorage.removeItem('sambandsskarm-test'); return true; } catch { return false; } })();
let S, live = {}, sparFel = false, raderar = false;
const exTel = n => `070-174 06 ${p2(n + 4)}`;
const lasJ = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
function las() {
  const ra = LAGRING ? localStorage.getItem(NYCKEL) : null; try { S = stada(lasJ(NYCKEL)); } catch (e) { console.error(e); S = null; }
  if (!S && ra) try { localStorage.setItem('sambandsskarm-raddad', ra); } catch { } // går uppgifterna inte att läsa sparas en kopia innan något skrivs över
  if (!S) { const g = lasJ(GAMMAL); S = g && !g.exempel ? stada(g) : null; if (!S) S = exempel(); spara(); }
  { const n = nyttExempel(S); if (n !== S) { S = n; spara(); } }
  live = lasJ(LIVE) || {};
}
/* Ändringar samlas ihop och sparas efter en kort stund. Allt sparas direkt när sidan stängs eller döljs. */
const LAGTAK = 5e6; let sparTimer = 0, lagStorlek = 0, lagVarnad = false;
function sparaNu() {
  clearTimeout(sparTimer); sparTimer = 0; if (!LAGRING || !S || raderar) return;
  try { const j = JSON.stringify(packa(S)); localStorage.setItem(NYCKEL, j); lagStorlek = j.length; sparFel = false; if (typeof filSpara === 'function') filSpara();
    if (lagStorlek > LAGTAK * .7 && !lagVarnad) { lagVarnad = true; setTimeout(() => toast('Lagringen börjar bli full. Spara en kopia till fil under Inställningar och töm gamla ärenden.')); } }
  catch { sparFel = true; }
}
/* Jämför rutiner oberoende av i vilken ordning egenskaperna står */
const kanon = o => JSON.stringify(o, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(q => [q, v[q]])) : v);
let GRUNDR = null; const grundR = () => GRUNDR ||= Object.fromEntries(stada(tomt()).rutiner.map(r => [r.id, { r, k: kanon(r) }]));
const packa = s => ({ ...s, rutiner: s.rutiner.map(r => grundR()[r.id]?.k === kanon(r) ? r.id : r) });
function spara() { if (!sparTimer) sparTimer = setTimeout(sparaNu, 700); }
addEventListener('pagehide', sparaNu); addEventListener('beforeunload', sparaNu); document.addEventListener('visibilitychange', () => { if (document.hidden) sparaNu(); });

/* ---------- Öppna data ---------- */
const KALLA = {
  smhi: { namn: 'SMHI', var: 10, hamta: async () => {
    const r = await hjson(`https://opendata-download-metfcst.smhi.se/api/category/snow1g/version/1/geotype/point/lon/${(+S.inst.lon).toFixed(4)}/lat/${(+S.inst.lat).toFixed(4)}/data.json?timeseries=60`);
    return r.timeSeries.map(x => ({ t: ms(x.time), temp: x.data.air_temperature, v: x.data.wind_speed, by: x.data.wind_speed_of_gust, rikt: x.data.wind_from_direction, mm: x.data.precipitation_amount_mean, sym: x.data.symbol_code, ask: x.data.thunderstorm_probability ?? null }));
  } },
  varn: { namn: 'Varningar', var: 5, hamta: async () => {
    const r = await hjson('https://opendata-download-warnings.smhi.se/ibww/api/version/1/warning.json');
    return r.flatMap(w => (w.warningAreas || []).filter(a => [a.areaName, ...(a.affectedAreas || [])].some(x => /Västmanland|Mälaren/.test(x?.sv || ''))).map(a => ({ id: w.id + '-' + a.id, hand: a.eventDescription?.sv || w.event?.sv, niva: a.warningLevel?.code, nsv: a.warningLevel?.sv, fran: ms(a.approximateStart), till: ms(a.approximateEnd), pub: ms(a.published), text: (a.descriptions || []).find(d => d.title?.code === 'INCIDENT')?.text?.sv || '' })));
  } },
  vma: { namn: 'VMA', var: 1, hamta: async () => {
    const r = await hjson('https://vmaapi.sr.se/api/v3/alerts'), slut = new Set(r.alerts.filter(a => a.msgType === 'Cancel').map(a => a.incidents));
    /* Vid minsta tveksamhet om området visas meddelandet */
    const har = i => !(i.area?.length) || i.area.some(x => { const g = (x.geocode || []).filter(q => /kommun|län/i.test(q.valueName)); return !g.length || g.some(q => ['1980', '19', '00'].includes(String(q.value))) || /Västmanland|Sverige|hela landet/i.test(x.areaDesc || ''); });
    return r.alerts.filter(a => a.status === 'Actual' && a.msgType !== 'Cancel' && !slut.has(a.incidents)).flatMap(a => { const i = (a.info || []).find(q => /^sv/.test(q.language)) || a.info?.[0]; return i && har(i) && !(ms(i.expires) < Date.now()) ? [{ id: a.identifier, tid: ms(a.sent), text: i.description || i.event, omr: (i.area || []).map(x => x.areaDesc).join(', ') }] : []; });
  } }
};
async function hjson(u) { const c = new AbortController(), k = setTimeout(() => c.abort(), 15000); try { const r = await fetch(u, { signal: c.signal, cache: 'no-store', credentials: 'omit' }); if (!r.ok) throw Error(r.status); return await r.json(); } finally { clearTimeout(k); } }
let hamtar = false;
async function hamta(tvinga) {
  if (hamtar) return; hamtar = true; live = lasJ(LIVE) || live;
  await Promise.all(Object.entries(KALLA).map(async ([k, q]) => {
    const l = live[k] || (live[k] = {}); if (!tvinga && Date.now() - (l.forsok || 0) < q.var * MIN - 5000) return;
    l.forsok = Date.now(); try { l.d = await q.hamta(); l.ok = Date.now(); l.fel = false; } catch { l.fel = true; }
  }));
  hamtar = false; try { localStorage.setItem(LIVE, JSON.stringify(live)); } catch { } rita(true);
}
const data = k => live[k]?.d || null, farsk = k => live[k]?.ok && Date.now() - live[k].ok < Math.max(15, KALLA[k].var * 3) * MIN;
const varnNu = () => (data('varn') || []).filter(v => ['YELLOW', 'ORANGE', 'RED'].includes(v.niva) && !(v.till < Date.now()) && !(v.fran > Date.now() + 24 * TIM));
function solned(d) { // solnedgång enligt den vanliga solekvationen
  const r = Math.PI / 180, lw = -S.inst.lon, J = Math.floor(d / 864e5 + 2440587.5 + .5) - 2451545, n = Math.round(J + .0008 - lw / 360) + lw / 360;
  const M = (357.5291 + .98560028 * n) % 360, C = 1.9148 * Math.sin(M * r) + .02 * Math.sin(2 * M * r), L = (M + C + 282.9372) % 360;
  const T = 2451545 + n + .0053 * Math.sin(M * r) - .0069 * Math.sin(2 * L * r), de = Math.asin(Math.sin(L * r) * Math.sin(23.44 * r));
  const c = (Math.sin(-.833 * r) - Math.sin(S.inst.lat * r) * Math.sin(de)) / (Math.cos(S.inst.lat * r) * Math.cos(de));
  return Math.abs(c) > 1 ? null : (T + Math.acos(c) / r / 360 - 2440587.5) * 864e5;
}
/* En hållpunkt under Att göra påminner (blinkar) ett antal minuter innan den ska göras */
const hallPam = h => h.pam === '' || h.pam == null ? (+S.inst.hallpam >= 0 ? +S.inst.hallpam : 10) : +h.pam;
const hallSnart = (h, nu) => { const t = ms(h.tid); return !h.klar && hallPam(h) > 0 && nu >= t - hallPam(h) * MIN && nu < t; };
const SYM = ['', 'Klart', 'Mest klart', 'Växlande molnighet', 'Halvklart', 'Molnigt', 'Mulet', 'Dimma', 'Lätta regnskurar', 'Regnskurar', 'Kraftiga regnskurar', 'Åskskurar', 'Lätta byar av regn och snö', 'Byar av regn och snö', 'Kraftiga byar av regn och snö', 'Lätta snöbyar', 'Snöbyar', 'Kraftiga snöbyar', 'Lätt regn', 'Regn', 'Kraftigt regn', 'Åska', 'Lätt snöblandat regn', 'Snöblandat regn', 'Kraftigt snöblandat regn', 'Lätt snöfall', 'Snöfall', 'Ymnigt snöfall'];
const VADER = ['nord', 'nordost', 'ost', 'sydost', 'syd', 'sydväst', 'väst', 'nordväst'];

