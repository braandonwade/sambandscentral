/* ---------- Dagrapport och statistik ----------
   Underlag för utvärdering: ärenden per typ, plats och timme, svarstider, avvikelser och loggboken.
   Ett evenemangsdygn räknas från 06.00, som i schemat. */
let rpDag = '';
const median = l => { const s = l.filter(x => x != null && isFinite(x)).sort((a, b) => a - b); return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : null; };
/* Första åtgärden: den första avbockade åtgärden eller egna anteckningen innan ärendet avslutas.
   Sådant som programmet skriver själv räknas inte, och inte heller svar på rutinens frågor eller åtgärder som ångrades. */
const AUTORAD = /^(Ärendet (öppnat|avslutat|öppnat igen)$|Rutinen klar, |(Prioritet|Status|Ångrat|Gick tillbaka till): |Ändrat (plats|vad som har hänt|kom in via|\w+): |Startade rutinen |.+\? .)/;
const arAtgard = (l, i, logg) => l.k ? /^Klart: /.test(l.text) && !logg.slice(i + 1).some(x => x.text === 'Ångrat: ' + l.text.slice(7)) : !!l.egen || !AUTORAD.test(l.text);
const forstaAtg = a => { const n = a.logg.findIndex(x => x.text === 'Ärendet avslutat'), fore = n < 0 ? a.logg : a.logg.slice(0, n), l = fore.find((x, i) => arAtgard(x, i, fore) && ms(x.tid) >= ms(a.oppnad)); return l ? Math.max(0, Math.round((ms(l.tid) - ms(a.oppnad)) / MIN)) : null; };
const minTxt = m => m == null ? '–' : langd(Math.round(m));
function rapportData() {
  const dagar = schDagar(); if (!rpDag && S.exempel) rpDag = dagar[0]; /* exemplets första dag är klar */
  const val = rpDag === 'alla' || dagar.includes(rpDag) ? rpDag : dagar.includes(dagAv(Date.now())) ? dagAv(Date.now()) : 'alla';
  const inom = t => val === 'alla' || (!isNaN(t) && dagAv(t) === val);
  const ar = S.arenden.filter(a => inom(ms(a.oppnad))).sort((a, b) => a.nr - b.nr), lg = S.logg.filter(l => inom(ms(l.tid))).sort((a, b) => ms(a.tid) - ms(b.tid));
  const rakna = f => { const m = new Map(); ar.forEach(a => { const k = f(a) || 'Ej angivet'; m.set(k, (m.get(k) || 0) + 1); }); return [...m].sort((a, b) => b[1] - a[1]); };
  const tim = new Map(); ar.forEach(a => { const h = new Date(ms(a.oppnad)).getHours(); tim.set(h, (tim.get(h) || 0) + 1); });
  const ordn = h => (h - DAGBRYT + 24) % 24, hs = [...tim.keys()].sort((a, b) => ordn(a) - ordn(b)), timmar = hs.length ? Array.from({ length: ordn(hs.at(-1)) - ordn(hs[0]) + 1 }, (_, i) => { const h = (hs[0] + i) % 24; return [`${p2(h)}–${p2((h + 1) % 24)}`, tim.get(h) || 0]; }) : [];
  const fa = ar.map(forstaAtg), avs = ar.filter(a => a.stat === 'Avslutat');
  return { dagar, val, ar, lg, typer: rakna(a => a.typ), platser: rakna(a => a.plats.trim()), timmar, fa, medFa: median(fa), medOppet: median(avs.map(oppetI)), avs,
    hog: ar.filter(a => a.prio === 'Hög'), lange: ar.filter(a => oppetI(a) > 60), sena: ar.filter((a, i) => fa[i] == null || fa[i] > 5), oppna: ar.filter(a => a.stat !== 'Avslutat'),
    rubrik: val === 'alla' ? 'Hela evenemanget' : dagNamn(val), utrop: lg.filter(l => /^Utrop uppläst/.test(l.text)).length };
}
const staplar = (l, max = Math.max(1, ...l.map(x => x[1]))) => l.length ? `<div class="rpstaplar">${l.map(([n, v]) => `<div class="rpstap"><span>${esc(n)}</span><i style="--w:${v / max * 100}%"></i><b>${v}</b></div>`).join('')}</div>` : '<p class="ing">Inga ärenden.</p>';
const arLank = a => `<a href="#arende/${a.id}">${a.nr}. ${esc(a.typ)}${a.plats ? ', ' + esc(a.plats) : ''}</a>`;
function vRapport() {
  const r = rapportData(), tal = (v, t, s = '') => `<div class="rptal"><b>${v}</b><span>${t}</span>${s ? `<small>${s}</small>` : ''}</div>`;
  const avv = [['Hög prioritet', r.hog], ['Öppna längre än en timme', r.lange], ['Första åtgärden efter mer än fem minuter eller saknas', r.sena], ['Fortfarande öppna', r.oppna]];
  return `<div class="inre rapport"><header class="topp2"><h1>Rapport</h1><label class="rpval">Period<select id="rpdag">${opt({ ...Object.fromEntries(r.dagar.map(d => [d, dagNamn(d)])), alla: 'Hela evenemanget' }, r.val)}</select></label><button class="btn" data-rpexcel>Excel</button><button class="btn" data-rppdf>PDF</button></header>${arFlikar('rapport')}
  ${S.ovning ? '<p class="exrad">Rapporten gäller övningen.</p>' : S.exempel ? '<p class="exrad">Rapporten bygger på exempeldata.</p>' : ''}
  <div class="rptalrad">${tal(r.ar.length, r.ar.length === 1 ? 'ärende' : 'ärenden', `${r.avs.length} avslutade, ${r.oppna.length} öppna`)}${tal(r.hog.length, 'med hög prioritet')}${tal(minTxt(r.medFa), 'till första åtgärd', 'median')}${tal(minTxt(r.medOppet), 'öppet', 'median för avslutade')}${tal(r.lg.length, r.lg.length === 1 ? 'post i loggboken' : 'poster i loggboken', r.utrop ? `varav ${r.utrop} utrop` : '')}</div>
  <div class="rptre"><section><h2>Per typ</h2>${staplar(r.typer)}</section><section><h2>Per plats</h2>${staplar(r.platser.slice(0, 12))}${r.platser.length > 12 ? `<p class="tips">Och ${r.platser.length - 12} platser till.</p>` : ''}</section><section><h2>Per timme</h2>${staplar(r.timmar)}</section></div>
  <h2 class="rprub">Avvikelser</h2><div class="rpavv">${avv.map(([t, l]) => `<section><h3>${t} <small>${l.length}</small></h3>${l.length ? `<ul>${l.map(a => `<li>${arLank(a)}</li>`).join('')}</ul>` : '<p class="tips">Inga.</p>'}</section>`).join('')}</div>
  <h2 class="rprub">Loggboken</h2>${perDag(r.lg, l => l.tid).map(([d, x]) => `${r.val === 'alla' ? `<h3 class="dagrub">${dagRub(d)}</h3>` : ''}<ul class="logg lgbok">${x.map(l => `<li><time>${kl(ms(l.tid))}</time><small class="av">${esc(l.av || '')}</small><span>${esc(l.text)}</span></li>`).join('')}</ul>`).join('') || '<p class="tips">Inget i loggboken för perioden.</p>'}</div>`;
}
function rapportExcel() {
  const r = rapportData(), D = t => t ? { d: ms(t) } : '', titel = `${S.inst.namn}, ${r.rubrik.toLowerCase()}`;
  xlsxBok(`rapport-${r.val === 'alla' ? 'hela-evenemanget' : r.val}`, [
    { namn: 'Sammanfattning', rader: [['Uppgift', 'Värde'], ['Rapport', titel], ['Utskriven', D(iso())], ['Ärenden', r.ar.length], ['Avslutade', r.avs.length], ['Öppna', r.oppna.length], ['Hög prioritet', r.hog.length], ['Minuter till första åtgärd, median', r.medFa ?? ''], ['Minuter öppet, median för avslutade', r.medOppet ?? ''], ['Poster i loggboken', r.lg.length], ['Utrop', r.utrop], ...(S.ovning ? [['Anmärkning', 'Övning']] : S.exempel ? [['Anmärkning', 'Exempeldata']] : [])], bredd: [36, 40] },
    { namn: 'Ärenden', rader: [['Nr', 'Typ', 'Plats', 'Prioritet', 'Status', 'Öppnat', 'Minuter till första åtgärd', 'Minuter öppet'], ...r.ar.map((a, i) => [a.nr, a.typ, a.plats, a.prio, a.stat, D(a.oppnad), r.fa[i] ?? '', oppetI(a)])], bredd: [6, 26, 28, 10, 10, 17, 14, 12] },
    { namn: 'Per typ', rader: [['Typ', 'Antal'], ...r.typer], bredd: [32, 8] },
    { namn: 'Per plats', rader: [['Plats', 'Antal'], ...r.platser], bredd: [32, 8] },
    { namn: 'Per timme', rader: [['Timme', 'Antal'], ...r.timmar], bredd: [12, 8] },
    { namn: 'Loggbok', rader: [['Tid', 'Av', 'Händelse'], ...r.lg.map(l => [D(l.tid), l.av || '', l.text])], bredd: [17, 8, 80] }]);
}
/* Skriv ut via webbläsaren, som exporten av ärenden */
function skrivUt(html, titel) {
  let u = document.getElementById('utskrift'); if (!u) { u = document.createElement('div'); u.id = 'utskrift'; document.body.append(u); }
  u.innerHTML = html; const t0 = document.title; document.title = titel; document.body.classList.add('skriv');
  const klar = () => { document.body.classList.remove('skriv'); u.innerHTML = ''; document.title = t0; removeEventListener('afterprint', klar); };
  addEventListener('afterprint', klar); toast('Välj Spara som PDF i utskriftsrutan.'); setTimeout(() => { print(); setTimeout(() => { if (document.body.classList.contains('skriv') && !matchMedia('print').matches) klar(); }, 1500); }, 60);
}
function rapportPdf() {
  const r = rapportData(), tid = t => lok(t).replace('T', ' ').replace(':', '.'), tab = (k, l) => `<table class="usum"><thead><tr><th>${k}</th><th>Antal</th></tr></thead><tbody>${l.map(([n, v]) => `<tr><td>${esc(n)}</td><td>${v}</td></tr>`).join('') || '<tr><td colspan="2">Inga ärenden.</td></tr>'}</tbody></table>`;
  skrivUt(`<h1>Rapport, ${esc(S.inst.namn)}</h1><p>${esc(r.rubrik)}. Utskriven ${tid(Date.now())}.${S.ovning ? ' Övning.' : S.exempel ? ' Exempeldata.' : ''}</p>
  <p>${r.ar.length} ärenden, ${r.avs.length} avslutade och ${r.oppna.length} öppna. ${r.hog.length} med hög prioritet. Tid till första åtgärd, median: ${minTxt(r.medFa)}. Tid öppet, median för avslutade: ${minTxt(r.medOppet)}. ${r.lg.length} poster i loggboken.</p>
  <h2>Per typ</h2>${tab('Typ', r.typer)}<h2>Per plats</h2>${tab('Plats', r.platser)}<h2>Per timme</h2>${tab('Timme', r.timmar)}
  <h2>Ärenden</h2><table class="usum"><thead><tr><th>Nr</th><th>Typ</th><th>Plats</th><th>Prioritet</th><th>Status</th><th>Öppnat</th><th>Första åtgärd</th><th>Öppet</th></tr></thead><tbody>${r.ar.map((a, i) => `<tr><td>${a.nr}</td><td>${esc(a.typ)}</td><td>${esc(a.plats)}</td><td>${esc(a.prio)}</td><td>${esc(a.stat)}</td><td>${tid(a.oppnad)}</td><td>${minTxt(r.fa[i])}</td><td>${langd(oppetI(a))}</td></tr>`).join('')}</tbody></table>
  <h2>Loggboken</h2><table class="usum"><thead><tr><th>Tid</th><th>Av</th><th>Händelse</th></tr></thead><tbody>${r.lg.map(l => `<tr><td>${tid(l.tid)}</td><td>${esc(l.av || '')}</td><td>${esc(l.text)}</td></tr>`).join('')}</tbody></table>`, `rapport-${r.val === 'alla' ? 'hela-evenemanget' : r.val}`);
}
$('#sida').addEventListener('change', e => { if (e.target.id === 'rpdag') { rpDag = e.target.value; rita(); } });
$('#sida').addEventListener('click', e => { const b = e.target.closest?.('button'); if (!b) return; const f = 'rpexcel' in b.dataset ? rapportExcel : 'rppdf' in b.dataset ? rapportPdf : null; if (f) try { f(); } catch (x) { console.error(x); toast('Exporten misslyckades. Försök igen.'); } });
