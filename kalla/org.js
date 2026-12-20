/* ---------- Organisation ---------- */
/* Varje roll har en plats i trädet (under), ansvar, mandat, talgrupp och arbetspass.
   Ett pass utan tider gäller hela festivalen. Alias är andra namn som rutinerna kan använda för rollen. */
const nyRoll = (roll, under = '', x = {}) => ({ id: id(), roll, under, alias: '', ansvar: '', beslut: '', kanal: '', res: '', extern: false, sida: false, linje: false, fri: false, fx: null, fy: null, stod: [], ihop: false, pass: [], ...x });
/* Grundorganisationen följer festivalorganisationen och säkerhetsorganisationen för Västerås Cityfestival */
const GAMLA_GRUND = 'Festivalledning|Säkerhetschef|Operatör|Ordningsvakter|Väktare|Publikvärdar|Sjukvård|Fältande socialsekreterare|Scenansvarig|Teknik|Kommunikatör|Samverkan|Polisens insatschef|Räddningstjänsten|TiB';
function grundOrg(resurser = []) {
  const o = [], r = (roll, under, x = {}) => { const { rnamn, ...y } = x, n = nyRoll(roll, under, y), q = resurser.find(z => z.namn.toLowerCase() === (rnamn || roll).toLowerCase()); if (q) n.res = q.id; o.push(n); return n.id; };
  const arr = r('Arrangör', '', { alias: 'Festivalledning', ansvar: 'Leder festivalen och ansvarar för programmet.', beslut: 'Ställa in eller flytta programpunkter.' });
  r('Site', arr, { alias: 'Teknik, Tekniker', ansvar: 'Området, bygget, el och teknik.', rnamn: 'Tekniker' });
  const sak = r('Säkerhetschef', arr, { alias: 'Säkerhet', ansvar: 'Leder säkerhetsarbetet och håller kontakten med polisen och räddningstjänsten.', beslut: 'Pausa en scen, stoppa insläppet och utrymma området.' });
  r('Hospitality', arr, { ansvar: 'Artister, gäster och backstage-service.' });
  r('Knalleansvarig', arr, { ansvar: 'Knallar och försäljare på området.' });
  r('Kommunikation', arr, { alias: 'Kommunikatör', ansvar: 'Information till publiken, sociala medier och kontakt med media.' });
  const scen = r('Scen', arr, { alias: 'Scenansvarig', ansvar: 'Leder arbetet på scenerna och läser upp meddelanden till publiken.', beslut: 'Pausa scenen på säkerhetschefens begäran.' });
  r('Front of house', scen, { ansvar: 'Publikytan framför scenen.' });
  r('Biträdande säkerhetschef', sak, { sida: true, ansvar: 'Ersätter säkerhetschefen och stöttar i ledningen.' });
  const tlc = r('Stabschef trygghets- och ledningscentral', '', { fri: true, alias: 'Stabschef, Sambandscentral', ansvar: 'Leder arbetet i trygghets- och ledningscentralen.' });
  r('Operatörer', tlc, { alias: 'Operatör', ansvar: 'Tar emot ärenden, larmar, för informationen vidare till rätt arbetsledare och loggar.' });
  r('Tjänsteman i beredskap', sak, { linje: true, alias: 'TiB', ansvar: 'Tjänsteman i beredskap för Västerås stad. Larmar kommunens krisledning.' });
  const pub = r('Publiksäkerhetschef', sak, { alias: 'Publikvärdar', ansvar: 'Leder publiksäkerheten, entréerna och publikvärdarna.', rnamn: 'Publikvärdar' });
  for (const [g, a] of [['Entré 1', 'Leder entré 1.'], ['Entré 2', 'Leder entré 2.'], ['Entré 3', 'Leder entré 3.'], ['Dike', 'Leder arbetet i diket framför scenen.'], ['Backstage/VIP', 'Leder bevakningen av backstage och VIP-området.']]) r('Gruppchef ' + g, pub, { ansvar: a });
  r('Gruppchef jour/bevakning', pub, { alias: 'Väktare', ansvar: 'Bevakar utgångar, utryckningsvägar, avspärrningar och området nattetid.', rnamn: 'Väktare' });
  r('Frivilliga beredskapsgruppen', pub, { ansvar: 'Frivilliga som stöttar publiksäkerheten.' });
  r('Arbetsledare ordningsvakter', sak, { alias: 'Ordningsvakter, Vaktchef', ansvar: 'Leder ordningsvakterna: ordning, avvisning och ingripanden.', rnamn: 'Ordningsvakter' });
  r('Arbetsledare ordningsvakter servering', sak, { ansvar: 'Leder ordningsvakterna i serveringarna.' });
  r('Arbetsledare Röda korset', sak, { alias: 'Sjukvård', ansvar: 'Leder sjukvården: första hjälpen och omhändertagande av sjuka och skadade.', rnamn: 'Sjukvårdslag' });
  r('Arbetsledare fältande socialsekreterare', sak, { alias: 'Fältande socialsekreterare', ansvar: 'Leder arbetet med ensamma barn och unga som behöver stöd.', rnamn: 'Fältande socialsekreterare' });
  r('Arbetsledare MAP', sak, { ansvar: '' });
  const sam = r('Samverkan', '', { extern: true, ansvar: 'Myndigheter som sambandscentralen håller kontakt med.' });
  r('Polisens insatschef', sam, { alias: 'Polisen', ansvar: 'Leder polisens arbete på plats.' });
  r('Räddningstjänsten', sam, { ansvar: 'Räddningsledare vid brand, olycka och sökning i vatten.' });
  return o;
}
const orgRoll = i => S.org.find(n => n.id === i);
const barnTill = i => S.org.filter(n => (n.under || '') === (i || '') && n.id !== i);
const passNu = (p, t = Date.now()) => (!p.a || ms(p.a) <= t) && (!p.e || t < ms(p.e));
const harNamn = p => !!(p.namn || p.tel);
const bemannad = n => n.pass.filter(p => passNu(p) && harNamn(p));
const nastaPass = n => n.pass.filter(p => p.a && ms(p.a) > Date.now() && harNamn(p)).sort((a, b) => ms(a.a) - ms(b.a))[0];
const under = i => { const u = new Set([i]); let c = 1; while (c) { c = 0; S.org.forEach(n => { if (!u.has(n.id) && u.has(n.under)) { u.add(n.id); c = 1; } }); } return u; };
const rotter = () => S.org.filter(n => !n.fri && (!n.under || !orgRoll(n.under) || n.under === n.id));
const friRoller = () => S.org.filter(n => n.fri);
const malRoll = k => orgRoll(String(k).replace(/^~/, ''));
const malNamn = k => { const m = malRoll(k); return m ? (String(k)[0] === '~' ? `linjen under ${m.roll}` : m.roll) : ''; };
const anor = n => { const a = []; let x = orgRoll(n.under); while (x && !a.includes(x)) { a.push(x); x = orgRoll(x.under); } return a; };
const ext = n => n.extern || anor(n).some(x => x.extern);
const namnFor = n => [n.roll, ...n.alias.split(',')].map(x => x.trim().toLowerCase()).filter(Boolean);

/* Kopplingen till rutinerna. En ansvarig i en rutin kan nämna flera roller, till exempel "Arrangör eller säkerhetschef". */
const GENERELL = /personal|den som|närmaste/i;
const delar = w => String(w).split(/,| eller | och | i samråd med | annars | vid akut fara/i).map(x => x.trim()).filter(x => x && !GENERELL.test(x));
const ordI = (namn, w) => new RegExp(`(^|[^a-zåäöé])${namn.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(en|n|et|na)?($|[^a-zåäöé])`, 'i').test(w);
const rollerI = w => { const t = String(w).trim().toLowerCase(), exakt = S.org.filter(n => namnFor(n).includes(t)); return exakt.length ? exakt : S.org.filter(n => namnFor(n).some(x => ordI(x, w))); };
const ansvariga = () => { const m = new Map(); S.rutiner.forEach(r => r.steg.forEach(n => n.g.forEach(t => { const w = t.split('|')[1]?.trim(); if (w) { if (!m.has(w)) m.set(w, new Set()); m.get(w).add(r.namn); } }))); return m; };
const rutinerFor = (n, namn = namnFor(n)) => { const s = new Set(); ansvariga().forEach((r, w) => { if (namn.includes(w.toLowerCase()) || namn.some(x => ordI(x, w))) r.forEach(q => s.add(q)); }); return [...s]; };
const saknasIRutiner = () => { const s = new Set(); ansvariga().forEach((_, w) => delar(w).forEach(d => { if (!rollerI(d).length) s.add(d[0].toUpperCase() + d.slice(1)); })); return [...s].sort(); };
const vemText = n => { const b = bemannad(n); return b.map(p => [p.namn, p.tel].filter(Boolean).join(' ')).concat(n.kanal ? [n.kanal] : []).join(', '); };
/* Den som har en roll just nu, till åtgärder i rutinerna */
const vemNu = w => { const r = rollerI(w); if (r.length === 1 && namnFor(r[0]).includes(String(w).trim().toLowerCase())) return vemText(r[0]); return r.map(n => { const v = vemText(n); return v ? `${n.roll} ${v}` : ''; }).filter(Boolean).join('; '); };

/* Luckor i bemanningen, räknat mellan rollens första och sista pass */
const KVART = 15 * MIN;
function luckor(n) {
  const p = n.pass.filter(harNamn); if (!p.length || p.some(x => !x.a && !x.e)) return [];
  const iv = p.map(x => [ms(x.a), ms(x.e)]), lo = Math.min(...iv.map(x => x[0]).filter(isFinite)), hi = Math.max(...iv.map(x => x[1]).filter(isFinite));
  if (!isFinite(lo) || !isFinite(hi)) return [];
  const s = iv.map(([a, e]) => [isFinite(a) ? a : lo, isFinite(e) ? e : hi]).filter(([a, e]) => e > a).sort((x, y) => x[0] - y[0]), ut = []; let t = lo;
  for (const [a, e] of s) { if (a - t >= KVART) ut.push([t, a]); t = Math.max(t, e); }
  return ut;
}
const dagTxt = t => new Date(t).toLocaleDateString('sv-SE', { weekday: 'short', day: 'numeric', month: 'short' });
const spann = ([a, e]) => new Date(a).toDateString() === new Date(e).toDateString() ? `${dagTxt(a)} ${kl(a)}–${kl(e)}` : `${dagTxt(a)} ${kl(a)} till ${dagTxt(e)} ${kl(e)}`;
function festDagar(n) {
  const d = new Set(); if (S.inst.start) for (let i = 0; i < Math.max(1, hel(S.inst.dagar)); i++) d.add(new Date(`${S.inst.start}T00:00`).getTime() + i * 864e5);
  (n ? n.pass : S.org.flatMap(x => x.pass)).forEach(p => [p.a, p.e].forEach(t => { if (t) { const x = new Date(ms(t)); x.setHours(0, 0, 0, 0); if (!(t === p.e && ms(t) === x.getTime())) d.add(x.getTime()); } }));
  return [...d].filter(isFinite).sort((a, b) => a - b);
}

/* ---------- Visning ---------- */
let oSok = '', oSkarm = false, oPassa = true, oByter = '', oMeny = false, oVy = 'trad', oVisaM = false, oHjalp = false, oVisadVald = '', oZoom = null; /* oZoom null = anpassa efter skärmen */
const traff = n => { const q = oSok.trim().toLowerCase(); return !!q && [n.roll, n.alias, n.kanal, ...n.pass.flatMap(p => [p.namn, p.tel])].some(x => String(x || '').toLowerCase().includes(q)); };
function ruta(n, vald) {
  const b = bemannad(n), q = nastaPass(n), l = luckor(n).filter(x => x[1] > Date.now());
  const vem = b.length ? b.map(p => `<span class="vem"><b>${esc(p.namn || 'Namn saknas')}</b>${p.tel ? ` <span class="nw">${esc(p.tel)}</span>` : ''}</span>`).join('') : q ? `<em class="ledig">Ingen nu. ${kl(ms(q.a))}: ${esc(q.namn || q.tel)}</em>` : n.pass.length ? '<em class="ledig">Ingen bemannad nu</em>' : barnTill(n.id).length || ext(n) ? '' : '<em>Inget namn ifyllt</em>';
  const rad = n.kanal ? `<span class="kan">${esc(n.kanal)}</span>` : '';
  const kl_ = `oruta ${n.id === vald ? 'vald' : ''} ${ext(n) ? 'ext' : ''} ${oSok ? (traff(n) ? 'traff' : 'dim') : ''}`;
  if (oByter === n.id) return `<div class="${kl_}"><input id="onamn" class="onamn" value="${esc(n.roll)}" maxlength="60" aria-label="Rollens namn" autocomplete="off">${vem}${rad}</div>`;
  return `<a class="${kl_}" href="#org/${n.id}" aria-current="${n.id === vald}"><strong>${esc(n.roll || 'Ny roll')}</strong>${vem}${rad}${l.length ? `<span class="olucka">Lucka ${spann(l[0])}</span>` : ''}</a>`;
}
function gren(n, vald, sett, visa) {
  if (sett.has(n.id)) return ''; sett.add(n.id);
  const alla = barnTill(n.id).filter(x => !sett.has(x.id)), ihop = n.ihop && !visa.has(n.id), stod = ihop ? [] : alla.filter(x => x.sida), pa = ihop ? [] : alla.filter(x => x.linje && !x.sida), b = alla.filter(x => !x.sida && !x.linje);
  const blad = x => !barnTill(x.id).length || (x.ihop && !visa.has(x.id)), lod = !ihop && b.length > 1 && b.every(blad);
  const klump = !ihop && !lod && b.length >= 4 && b.filter(blad).length >= 2, forst = klump && b.find(blad);
  const fall = alla.length && !oSkarm ? `<button class="ofall" data-ofall="${n.id}" aria-expanded="${!ihop}" aria-label="${ihop ? 'Visa' : 'Dölj'} rollerna under ${esc(n.roll)}">${ihop ? `+${under(n.id).size - 1}` : '−'}</button>` : ihop ? `<span class="ofall">+${under(n.id).size - 1}</span>` : '';
  const knappar = oSkarm ? '' : `<button class="oknapp oover" data-oover="${n.id}" aria-label="Lägg till roll över ${esc(n.roll)}" title="Lägg till roll över">+</button><button class="oknapp ostodk" data-ostod="${n.id}" aria-label="Lägg till stödfunktion vid sidan om ${esc(n.roll)}" title="Lägg till stödfunktion vid sidan om">+</button><button class="oknapp oplus" data-oplus="${n.id}" aria-label="Lägg till roll under ${esc(n.roll)}" title="Lägg till roll under">+</button>`;
  const lista = b.length && !ihop ? `<ul class="${lod ? 'lodrat' : ''}">${b.map(x => klump && blad(x) ? (x === forst ? `<li class="klump"><ul class="lodrat">${b.filter(blad).map(y => gren(y, vald, sett, visa)).join('')}</ul></li>` : '') : gren(x, vald, sett, visa)).join('')}</ul>` : '';
  const sidan = stod.length ? `<ul class="ostab">${stod.map(x => gren(x, vald, sett, visa)).join('')}</ul>` : '';
  /* Roller på linjen hänger på linjen under rollen, växelvis till vänster och höger */
  const pal = pa.map(x => `<ul class="olu">${gren(x, vald, sett, visa)}</ul>`), olr = pa.length ? `<div class="olr"><div class="oll">${pal.filter((_, i) => i % 2).join('')}</div><div class="olstam" data-stam="${n.id}" title="Linjen under ${esc(n.roll)}"></div><div class="olh">${pal.filter((_, i) => !(i % 2)).join('')}</div></div>` : '';
  const stam = (lista || olr) && !oSkarm ? `<i class="ostam" data-stam="${n.id}" title="Linjen under ${esc(n.roll)}"></i>` : '';
  return `<li class="${lod ? 'harlod' : ''}"><div class="ow ${sidan ? 'medstab' : ''}">${sidan ? '<span class="ospace"></span>' : ''}<div class="obox"><div class="oboxi">${ruta(n, vald)}${fall}${knappar}${stam}</div>${sidan && (lista || olr) ? '<i class="ostreck"></i>' : ''}</div>${sidan}</div>${olr}${lista}</li>`;
}
function orgLarm() {
  const nu = Date.now(), l = S.org.filter(n => !ext(n)).flatMap(n => luckor(n).filter(x => x[1] > nu).map(x => ({ n, x }))).sort((a, b) => a.x[0] - b.x[0]);
  const tom = S.org.filter(n => !ext(n) && !barnTill(n.id).length && !n.pass.some(harNamn)), sak = saknasIRutiner();
  let h = '';
  if (l.length) h += `<div class="olarm"><b>Luckor i bemanningen</b><ul>${l.slice(0, 6).map(({ n, x }) => `<li><a href="#org/${n.id}">${esc(n.roll)}</a> saknas ${spann(x)}</li>`).join('')}${l.length > 6 ? `<li>och ${l.length - 6} till</li>` : ''}</ul></div>`;
  if (!oSkarm && tom.length) h += `<div class="oinfo"><b>${tom.length === 1 ? 'En roll saknar' : `${tom.length} roller saknar`} namn</b> ${tom.slice(0, 3).map(n => `<a href="#org/${n.id}">${esc(n.roll)}</a>`).join(', ')}${tom.length > 3 ? ` och ${tom.length - 3} till` : ''}</div>`;
  if (!oSkarm && sak.length) h += `<div class="oinfo"><b>Rutinerna nämner roller som inte finns i trädet</b> ${sak.map(esc).join(', ')}. Lägg till rollen, eller skriv namnet under Kallas också på en befintlig roll.</div>`;
  return h ? `<div class="olarmen">${h}</div>` : '';
}
function vOrg(i) {
  const n = oSkarm ? null : orgRoll(i), sett = new Set(), visa = new Set();
  if (oSok) S.org.filter(traff).forEach(x => anor(x).forEach(a => visa.add(a.id)));
  const antal = oSok ? S.org.filter(traff).length : 0;
  const fria = friRoller().map(x => `<div class="ofri" data-fri="${x.id}" style="left:${x.fx ?? 0}px;top:${x.fy ?? 0}px;${x.fx == null ? 'visibility:hidden' : ''}"><ul>${gren(x, i, sett, visa)}</ul></div>`).join('');
  const zoom = oSkarm ? '' : `<div class="ozoom" role="group" aria-label="Zoom"><button class="btn" data-ozoom="-1" aria-label="Zooma ut">−</button><button class="btn ozv" data-ozoom="0" title="Anpassa till skärmen">${Math.round(oSkala * 100)} %</button><button class="btn" data-ozoom="1" aria-label="Zooma in">+</button></div>`;
  const trad = S.org.length ? `<div class="tradram">${zoom}<div class="trad ${oPassa || oSkarm || oZoom != null ? 'passad' : ''}"><div class="tradin"><ul>${rotter().map(x => gren(x, i, sett, visa)).join('')}</ul>${fria}<svg class="olinjer" aria-hidden="true"></svg></div></div></div>` : '<p class="ing">Ingen organisation inlagd ännu. Lägg till en roll för att börja.</p>';
  const verktyg = oSkarm ? `<button class="btn liten" data-oskarm>Avsluta skärmläge</button>` : `<label class="osok"><span class="sr">Sök roll eller person</span><input id="osok" type="search" value="${esc(oSok)}" placeholder="Sök roll eller person" autocomplete="off"></label>${oSok ? `<span class="tips">${antal === 1 ? 'En träff' : `${antal} träffar`}</span>` : ''}
    <button class="btn" data-onytt>Lägg till roll</button><span class="ovy" role="group" aria-label="Visa som"><button class="btn" data-ovy="trad" aria-pressed="${oVy === 'trad'}">Träd</button><button class="btn" data-ovy="lista" aria-pressed="${oVy === 'lista'}">Lista</button></span>
    <div class="omeny"><button class="btn" data-ovisa aria-expanded="${oVisaM}">Visa</button>${oVisaM ? `<div class="omenyl">${oVy === 'trad' ? `<button data-opassa aria-pressed="${oPassa}">${oPassa ? '✓ ' : ''}Anpassa trädet till skärmen</button><button data-oskarm>Skärmläge</button>` : ''}<button data-ohjalp>${oHjalp ? 'Dölj hjälpen' : 'Så fungerar det'}</button></div>` : ''}</div>
    <div class="omeny"><button class="btn" data-omeny aria-expanded="${oMeny}">Exportera</button>${oMeny ? `<div class="omenyl"><button data-oskriv>Skriv ut eller spara som PDF</button><button data-oexcel>Roller och pass till Excel</button><button data-omall>Spara organisationen till fil</button><button data-olas>Läs in organisation från fil</button><button data-otom>Töm alla arbetspass</button><button data-ogrund>Återställ grundorganisationen</button></div>` : ''}<input type="file" id="orgfil" accept=".json" hidden></div>`;
  return `<div class="orgsida ${n ? 'medpanel' : ''} ${oSkarm ? 'skarm' : ''}"><div class="orgvanster"><header class="otopp"><h1>Organisation</h1>${verktyg}</header>${oSkarm || !oHjalp || oVy === 'lista' ? '' : '<p class="tips ohj">Klicka på en roll för att ändra den, dubbelklicka för att byta namn. Plusknapparna som syns när du håller musen över en roll lägger till en roll över, under eller som stödfunktion vid sidan om. Släpp en roll eller en linjes fäste på en linje för att hänga den på linjen. En roll med fri placering kan du dra vart du vill. Dra en roll för att flytta den: släpp mitt på en annan roll för att lägga den under, eller vid kanten för att lägga den bredvid.</p>'}${orgLarm()}${oVy === 'lista' && !oSkarm ? orgLista(i) : trad}</div>${n ? orgPanel(n) : ''}</div>`;
}
/* Listan: en rad per roll i trädets ordning, med vem som har rollen nu. Lättare att läsa på halv skärm. */
function orgLista(i) {
  const rader = [], sett = new Set(), q = oSok.trim();
  const ga_ = (n, niv) => { if (sett.has(n.id)) return; sett.add(n.id); if (!q || traff(n)) rader.push([n, niv]); barnTill(n.id).forEach(x => ga_(x, niv + 1)); };
  [...rotter(), ...friRoller()].forEach(n => ga_(n, 0)); S.org.forEach(n => ga_(n, 0));
  const vem = n => { const b = bemannad(n), x = nastaPass(n); return b.length ? b.map(p => `<b>${esc(p.namn || 'Namn saknas')}</b>${p.tel ? ` <span class="nw">${esc(p.tel)}</span>` : ''}`).join('<br>') : x ? `<em class="ledig">Ingen nu. ${kl(ms(x.a))}: ${esc(x.namn || x.tel)}</em>` : n.pass.length ? '<em class="ledig">Ingen bemannad nu</em>' : '<span class="otomt">Inget namn ifyllt</span>'; };
  return `<table class="olista"><thead><tr><th>Roll</th><th>Har rollen nu</th><th>Talgrupp</th></tr></thead><tbody>${rader.map(([n, niv]) => `<tr class="${n.id === i ? 'vald' : ''} ${niv ? '' : 'otop'} ${ext(n) ? 'oext' : ''}"><td style="padding-left:${.5 + Math.min(niv, 5) * 1.3}rem"><a href="#org/${n.id}">${esc(n.roll || 'Ny roll')}</a></td><td>${vem(n)}</td><td>${esc(n.kanal)}</td></tr>`).join('') || '<tr><td colspan="3">Inga träffar.</td></tr>'}</tbody></table>`;
}
function passTidslinje(n) {
  const p = n.pass.filter(x => harNamn(x) && (x.a || x.e)); if (!p.length) return '';
  const dagar = festDagar(n), l = luckor(n), seg = (a, e, d) => { const s = Math.max(a, d), t = Math.min(e, d + 864e5); return t > s ? [(s - d) / 864e5 * 100, (t - s) / 864e5 * 100] : null; };
  return `<div class="otid">${dagar.map(d => `<div class="otdag"><span>${dagTxt(d)}</span><div class="otbar">${[6, 12, 18].map(h => `<i class="otm" style="left:${h / 24 * 100}%"></i>`).join('')}${l.map(([a, e]) => { const s = seg(a, e, d); return s ? `<i class="otl" style="left:${s[0]}%;width:${s[1]}%" title="Lucka ${spann([a, e])}"></i>` : ''; }).join('')}${p.map(x => { const s = seg(ms(x.a) || d, ms(x.e) || d + 864e5, d); return s ? `<i class="otp ${passNu(x) ? 'nu2' : ''}" style="left:${s[0]}%;width:${s[1]}%" title="${esc(x.namn)} ${kl(ms(x.a))}–${kl(ms(x.e))}"><b>${esc(x.namn || x.tel)}</b></i>` : ''; }).join('')}</div></div>`).join('')}<div class="otskala"><span>0</span><span>6</span><span>12</span><span>18</span><span>24</span></div></div>`;
}
function orgPanel(n) {
  const ej = under(n.id), forald = { '': 'Högst upp', ...Object.fromEntries(S.org.filter(x => !ej.has(x.id)).map(x => [x.id, x.roll || 'Ny roll'])) };
  const pass = [...n.pass].sort((a, b) => (ms(a.a) || 0) - (ms(b.a) || 0)), b = bemannad(n), rut = rutinerFor(n), l = luckor(n);
  return `<aside class="orgpanel" aria-label="Ändra ${esc(n.roll)}"><header><h2>${esc(n.roll || 'Ny roll')}</h2><a class="btn liten" href="#org">Stäng</a></header>
  ${b.length ? `<p class="onu">Har rollen nu: ${b.map(p => `<b>${esc(p.namn)}</b>${p.tel ? ` <a href="tel:${esc(p.tel.replace(/[^\d+]/g, ''))}">${esc(p.tel)}</a>` : ''}`).join(', ')}</p>` : ''}
  <label>Roll<input data-o="roll" value="${esc(n.roll)}" maxlength="60" autocomplete="off"></label>
  <label>Kallas också<input data-o="alias" value="${esc(n.alias)}" maxlength="120" autocomplete="off" placeholder="Till exempel Vaktchef, Arrangör"></label>
  <p class="tips orut">${rut.length ? `Nämns i rutinerna ${rut.map(esc).join(', ')}.` : 'Nämns inte i någon rutin.'} Skriv flera namn med komma emellan.</p>
  <div class="par"><label>Under<select data-o="under">${opt(forald, n.under && orgRoll(n.under) ? n.under : '')}</select></label><label>Talgrupp eller anropssignal<input data-o="kanal" value="${esc(n.kanal)}" maxlength="40" autocomplete="off"></label></div>
  <label>Ansvar<textarea data-o="ansvar" rows="3" maxlength="400">${esc(n.ansvar)}</textarea></label>
  <label>Får besluta om<textarea data-o="beslut" rows="2" maxlength="300">${esc(n.beslut)}</textarea></label>
  <div class="par"><div class="ochkar"><label class="ochk"><input type="checkbox" data-o="extern" ${n.extern ? 'checked' : ''}> Extern samverkanspart</label></div></div>
  <label>Placering<select data-o="plac">${opt({ under: 'Under rollen ovanför', sida: 'Stödfunktion vid sidan om', linje: 'På linjen under rollen ovanför', fri: 'Fri placering' }, n.fri ? 'fri' : n.sida ? 'sida' : n.linje ? 'linje' : 'under')}</select></label>
  ${n.fri ? `<div class="ostodl"><h3>Stöttar</h3><p class="tips">Dra rutan dit du vill ha den. Dra i en linjes fäste för att koppla den till en annan roll, eller i det runda plustecknet under rutan för att lägga till en koppling.</p><ul>${n.stod.filter(malRoll).length ? n.stod.filter(malRoll).map(id => `<li>${esc(malNamn(id)[0].toUpperCase() + malNamn(id).slice(1))} <button class="btn liten" data-ostodbort="${esc(id)}" aria-label="Ta bort kopplingen till ${esc(malNamn(id))}">Ta bort</button></li>`).join('') : '<li>Hela organisationen</li>'}</ul><label>Lägg till koppling<select data-o="stodny">${opt({ '': 'Välj roll eller linje', ...Object.fromEntries(S.org.filter(x => !under(n.id).has(x.id)).flatMap(x => [[x.id, x.roll], ['~' + x.id, `Linjen under ${x.roll}`]]).filter(([k]) => !n.stod.includes(k))) }, '')}</select></label></div>` : ''}
  <h3>Arbetspass</h3>${l.length ? `<p class="olucktxt">Lucka ${l.map(spann).join(', ')}</p>` : ''}${passTidslinje(n)}<p class="tips">Lämna tiderna tomma om samma person har rollen hela festivalen.</p>
  <div class="pass">${pass.map(p => `<div class="prad ${passNu(p) && harNamn(p) ? 'pnu' : ''}" data-pid="${p.id}"><label>Namn<input data-p="namn" data-pp="${p.id}" value="${esc(p.namn)}" maxlength="60" autocomplete="off"></label><label>Telefon<input data-p="tel" data-pp="${p.id}" value="${esc(p.tel)}" maxlength="30" autocomplete="off" inputmode="tel"></label><label>Från<input data-p="a" data-pp="${p.id}" type="datetime-local" value="${esc(p.a)}"></label><label>Till<input data-p="e" data-pp="${p.id}" type="datetime-local" value="${esc(p.e)}"></label><p class="pknapp"><button class="btn liten" data-pkop="${p.id}" ${p.a || p.e ? '' : 'disabled'}>Kopiera till nästa dag</button> <button class="btn liten" data-pbort="${p.id}" aria-label="Ta bort passet">Ta bort</button>${passNu(p) && harNamn(p) ? '<span class="nuetk">Har rollen nu</span>' : ''}</p></div>`).join('') || '<p>Inga pass inlagda.</p>'}</div>
  <p><button class="btn" data-pny>Lägg till pass</button></p>
  <p class="orgknapp"><button class="btn" data-oover="${n.id}">Lägg till roll över</button> <button class="btn" data-ounder>Lägg till roll under</button> <button class="btn" data-ostod="${n.id}">Lägg till stödfunktion</button> <button class="btn liten" data-obort>Ta bort rollen</button></p></aside>`;
}

/* Skalar trädet så att det ryms. I skärmläget får det också växa. */
function orgEfter() {
  if (oByter) setTimeout(() => { const f = $('#onamn'); if (f && document.activeElement !== f) { f.focus(); f.select(); } });
  const t = $('.trad'), u = $('.tradin'); if (!u) return;
  u.style.transform = ''; t.style.height = ''; oSkala = 1;
  /* Fritt placerade roller utan plats hamnar till höger om trädet */
  const tr = u.firstElementChild; let y = 0, ny = false;
  friRoller().forEach(n => { const d = $(`[data-fri="${n.id}"]`); if (!d) return; if (n.fx == null) { n.fx = tr.offsetWidth + 80; n.fy = y; ny = true; d.style.left = n.fx + 'px'; d.style.top = n.fy + 'px'; d.style.visibility = ''; } y = Math.max(y, n.fy + d.offsetHeight + 24); });
  if (ny) spara();
  const W = Math.max(tr.offsetLeft + tr.offsetWidth, ...friRoller().map(n => { const d = $(`[data-fri="${n.id}"]`); return d ? n.fx + d.offsetWidth + 40 : 0; })), H = Math.max(tr.offsetTop + tr.offsetHeight, ...friRoller().map(n => { const d = $(`[data-fri="${n.id}"]`); return d ? n.fy + d.offsetHeight + 24 : 0; }));
  u.style.width = W + 'px'; u.style.height = H + 'px';
  if (t.classList.contains('passad')) { const w = t.clientWidth, h = Math.max(240, innerHeight - t.getBoundingClientRect().top - 12); oSkala = oZoom != null && !oSkarm ? oZoom : Math.max(oSkarm ? .3 : .6, Math.min(oSkarm ? 1.8 : 1, w / W, h / H)); u.style.transform = `scale(${oSkala})`; t.style.height = Math.min(H * oSkala + 20, h) + 'px'; }
  /* Under 60 % blir texten oläslig. Då får trädet scrollas i stället för att krympa mer. */
  u.style.marginRight = W * (oSkala - 1) + 'px'; u.style.marginBottom = H * (oSkala - 1) + 'px';
  orgLinjer();
  const v = $('.oruta.vald', t), id_ = vag()[1] || ''; if (v && oVisadVald !== id_) { const tb = t.getBoundingClientRect(), vb = v.getBoundingClientRect(); if (vb.left < tb.left || vb.right > tb.right) t.scrollLeft += vb.left - tb.left - (tb.width - vb.width) / 2; if (vb.top < tb.top || vb.bottom > tb.bottom) t.scrollTop += vb.top - tb.top - (tb.height - vb.height) / 2; }
  oVisadVald = id_; kanter(); const zv = $('.ozv'); if (zv) { zv.textContent = Math.round(oSkala * 100) + ' %'; zv.title = oZoom == null ? 'Anpassad till skärmen' : 'Klicka för att anpassa till skärmen'; zv.setAttribute('aria-pressed', oZoom == null); }
}
let oSkala = 1;
/* Zoom: knapparna, eller Ctrl/⌘ och scrollhjulet (nypa på styrplattan). Mitten av det som syns ligger kvar. */
function orgZooma(k, fx = .5, fy = .5) {
  const t = $('.trad'); if (!t) return; const cx = (t.scrollLeft + t.clientWidth * fx) / oSkala, cy = (t.scrollTop + t.clientHeight * fy) / oSkala;
  oZoom = k === 0 ? null : Math.round(Math.min(1.8, Math.max(.3, (oZoom ?? oSkala) * (k === 1 ? 1.1 : k === -1 ? 1 / 1.1 : k))) * 1000) / 1000; /* k: 1 eller -1 från knapparna, annars en faktor */
  if (oZoom != null) t.classList.add('passad'); else if (!oPassa) t.classList.remove('passad');
  orgEfter(); t.scrollLeft = cx * oSkala - t.clientWidth * fx; t.scrollTop = cy * oSkala - t.clientHeight * fy; kanter();
}
/* Dra i en tom yta för att flytta vyn när trädet är större än rutan */
let oPan = null;
$('#sida').addEventListener('pointerdown', e => { const t = e.target.closest?.('.trad'); if (!t || e.button || e.target.closest('.oruta, button, a, input, select, [data-fh], [data-fny], .ofri') || (t.scrollWidth <= t.clientWidth && t.scrollHeight <= t.clientHeight)) return; oPan = { t, x: e.clientX, y: e.clientY, l: t.scrollLeft, o: t.scrollTop }; t.classList.add('panorera'); });
addEventListener('pointermove', e => { if (!oPan) return; oPan.t.scrollLeft = oPan.l - (e.clientX - oPan.x); oPan.t.scrollTop = oPan.o - (e.clientY - oPan.y); });
for (const h of ['pointerup', 'pointercancel']) addEventListener(h, () => { if (oPan) { oPan.t.classList.remove('panorera'); oPan = null; } });
/* Hjulet: zoomen följer hur långt man scrollar. Ett hack på musen ger ungefär 7 %, en nypning på styrplattan går mjukt. */
let oHjul = null;
$('#sida').addEventListener('wheel', e => { const t = e.target.closest?.('.trad'); if (!t || !(e.ctrlKey || e.metaKey)) return; e.preventDefault(); const b = t.getBoundingClientRect(), d = Math.max(-60, Math.min(60, e.deltaY * (e.deltaMode === 1 ? 33 : 1)));
  oHjul = { f: (oHjul?.f || 1) * Math.exp(-d * .0012), x: (e.clientX - b.left) / b.width, y: (e.clientY - b.top) / b.height, v: oHjul?.v };
  if (!oHjul.v) oHjul.v = requestAnimationFrame(() => { const h = oHjul; oHjul = null; if (Math.abs(h.f - 1) > .001) orgZooma(h.f, h.x, h.y); }); }, { passive: false });
/* Streckade linjer från fritt placerade roller till de roller de stöttar. Utan kopplingar stöttar rollen hela organisationen. */
function orgLinjer(tmp) {
  const u = $('.tradin'), svg = $('.olinjer'); if (!u || !svg) return;
  const T = u.getBoundingClientRect(), pos = el => { const r = el.getBoundingClientRect(); return { x: (r.left - T.left) / oSkala, y: (r.top - T.top) / oSkala, w: r.width / oSkala, h: r.height / oSkala }; };
  const boxFor = id => { const a = u.querySelector(`a.oruta[href="#org/${id}"], div.oruta:has(#onamn)`); return a && (a.getAttribute('href') === '#org/' + id || oByter === id) ? a : u.querySelector(`a.oruta[href="#org/${id}"]`); };
  /* Linjen går till rollens överkant via mellanrummet ovanför den, så att den inte korsar andra rutor */
  const vag_ = (a, b) => { const fr = a.x + a.w / 2 < b.x + b.w / 2, sx = fr ? a.x + a.w : a.x, sy = a.y + Math.min(24, a.h / 2), ux = sx + (fr ? 18 : -18), tx = b.x + b.w / 2 + 22, cy = b.y - 13; return { d: `M${sx} ${sy}H${ux}V${cy}H${tx}V${b.y}`, tx, ty: cy, sx, sy, hx: tx }; };
  let h = ''; const handt = !oSkarm;
  friRoller().forEach(n => {
    const el = boxFor(n.id); if (!el) return; const a = pos(el), malEl = k => String(k)[0] === '~' ? u.querySelector(`.olstam[data-stam="${k.slice(1)}"], .ostam[data-stam="${k.slice(1)}"]`) : boxFor(k), mal = n.stod.filter(k => malRoll(k) && !under(n.id).has(malRoll(k).id) && malEl(k));
    if (!mal.length) { const r = [...u.querySelectorAll(':scope>ul a.oruta, :scope>ul div.oruta')].map(pos); if (!r.length) return;
      const x0 = Math.min(...r.map(q => q.x)) - 16, y0 = Math.min(...r.map(q => q.y)) - 16, x1 = Math.max(...r.map(q => q.x + q.w)) + 16, y1 = Math.max(...r.map(q => q.y + q.h)) + 30;
      h += `<rect class="oram" x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" rx="8"/><text class="oramt" x="${x0 + 10}" y="${y1 - 9}">Stöttas av ${esc(n.roll)}</text>`;
      const hog = a.x + a.w / 2 > (x0 + x1) / 2, sx = hog ? a.x : a.x + a.w, sy = a.y + Math.min(24, a.h / 2), inne = a.x < x1 && a.x + a.w > x0 && a.y < y1 && a.y + a.h > y0;
      if (!inne) { const tx = hog ? x1 : x0, ty = Math.min(Math.max(sy, y0 + 20), y1 - 20); h += `<path class="olin" d="M${sx} ${sy}H${(sx + tx) / 2}V${ty}H${tx}"/>`;
        if (handt) h += `<circle class="ohand" data-fh="${n.id}|" cx="${tx + (hog ? 14 : -14)}" cy="${ty}" r="7"><title>Dra till en roll för att koppla ${esc(n.roll)} till den</title></circle>`; }
      else if (handt) h += `<circle class="ohand" data-fh="${n.id}|" cx="${a.x + a.w + 14}" cy="${sy}" r="7"><title>Dra till en roll för att koppla ${esc(n.roll)} till den</title></circle>`; }
    else mal.forEach(id => { const q = pos(malEl(id)), v = String(id)[0] === '~' ? (() => { const fr = a.x + a.w / 2 < q.x, sx = fr ? a.x + a.w : a.x, sy = a.y + Math.min(24, a.h / 2), tx = q.x + q.w / 2, ty = q.y + Math.min(q.h / 2, 14), ux = (sx + tx) / 2; return { d: `M${sx} ${sy}H${ux}V${ty}H${tx}`, hx: tx + (fr ? -16 : 16), ty }; })() : vag_(a, q); h += `<path class="olin" d="${v.d}"/>${handt ? `<circle class="ohand" data-fh="${n.id}|${id}" cx="${v.hx}" cy="${v.ty}" r="7"><title>Dra till en annan roll, eller släpp på tom yta för att ta bort kopplingen</title></circle>` : ''}`; });
    if (handt) h += `<g class="onyl" data-fny="${n.id}" transform="translate(${a.x - 14} ${a.y + Math.min(24, a.h / 2)})"><circle r="9"/><path d="M-4 0H4M0 -4V4"/><title>Dra till en roll för att lägga till en koppling</title></g>`;
  });
  if (tmp) h += `<path class="olin otmp" d="M${tmp[0]} ${tmp[1]}L${tmp[2]} ${tmp[3]}"/>`;
  svg.setAttribute('width', u.offsetWidth); svg.setAttribute('height', u.offsetHeight); svg.innerHTML = h;
}

/* ---------- Ändringar ---------- */
const anvandaNamn = n => new Set(rutinerFor(n).length ? namnFor(n).filter(x => rutinerFor(n, [x]).length) : []);
function varnaNamn(n, fore) { const kvar = namnFor(n), bort = [...fore].filter(x => !kvar.includes(x)); if (bort.length) toast(`${bort.map(x => x[0].toUpperCase() + x.slice(1)).join(', ')} nämns i rutinerna. Skriv det under Kallas också om rutinerna ska hitta rollen.`); }
function nyUnder(n) { const x = nyRoll('Ny roll', n ? n.id : ''); if (n) n.ihop = false; S.org.push(x); oByter = x.id; spara(); ga('org/' + x.id); }
function orgKlick(d) {
  const [, vi] = vag(), n = orgRoll(vi);
  if ('onytt' in d) { nyUnder(null); return true; }
  if ('oplus' in d) { nyUnder(orgRoll(d.oplus)); return true; }
  if ('ostodbort' in d) { const n2 = orgRoll(vag()[1]); if (n2) { const u = angerbart('Kopplingen är borttagen.', 'org'); n2.stod = n2.stod.filter(x => x !== d.ostodbort); spara(); rita(); u(); } return true; }
  if ('ostod' in d) { const m = orgRoll(d.ostod), x = nyRoll('Ny stödfunktion', m.id, { sida: true }); m.ihop = false; S.org.push(x); oByter = x.id; spara(); ga('org/' + x.id); return true; }
  if ('oover' in d) { const m = orgRoll(d.oover), x = nyRoll('Ny roll', m.under && orgRoll(m.under) ? m.under : '', { sida: m.sida }); m.under = x.id; m.sida = false; S.org.splice(S.org.indexOf(m), 0, x); oByter = x.id; spara(); ga('org/' + x.id); return true; }
  if ('ofall' in d) { const x = orgRoll(d.ofall); x.ihop = !x.ihop; spara(); rita(); return true; }
  if ('opassa' in d) { oPassa = !oPassa; oVisaM = false; rita(); return true; }
  if ('ozoom' in d) { orgZooma(+d.ozoom); return true; }
  if ('ovy' in d) { oVy = d.ovy; oVisaM = false; rita(); return true; }
  if ('ovisa' in d) { oVisaM = !oVisaM; oMeny = false; rita(); return true; }
  if ('ohjalp' in d) { oHjalp = !oHjalp; oVisaM = false; rita(); return true; }
  if ('oskarm' in d) { oSkarm = !oSkarm; oSok = ''; oVisaM = false; ga('org'); return true; }
  if ('omeny' in d) { oMeny = !oMeny; oVisaM = false; rita(); return true; }
  if ('oskriv' in d) { oMeny = false; rita(); setTimeout(() => print(), 50); return true; }
  if ('oexcel' in d) { oMeny = false; rita(); try { orgExcel(); } catch (f) { console.error(f); toast('Exporten misslyckades. Försök igen.'); } return true; }
  if ('omall' in d) { oMeny = false; rita(); ladda(`organisation-${stampel()}.json`, JSON.stringify({ typ: 'sambandscentral-organisation', v: 1, org: S.org.map(x => ({ ...x, resNamn: S.resurser.find(r => r.id === x.res)?.namn || '' })) }, null, 1), 'application/json'); return true; }
  if ('olas' in d) { oMeny = false; $('#orgfil').click(); return true; }
  if ('otom' in d) { oMeny = false; if (!S.org.some(x => x.pass.length)) { rita(); toast('Det finns inga arbetspass att tömma.'); return true; } const u = angerbart('Alla arbetspass är tömda.', 'org'); S.org.forEach(x => { x.pass = []; }); spara(); rita(); u(); return true; }
  if ('ogrund' in d) { oMeny = false; const u = angerbart('Grundorganisationen är återställd.', 'org'); S.org = grundOrg(S.resurser); spara(); ga('org'); u(); return true; }
  if (!n) return false;
  if ('ounder' in d) { nyUnder(n); return true; }
  if ('obort' in d) { const r = rutinerFor(n), u = angerbart(`${n.roll || 'Rollen'} är borttagen.${r.length ? ` Rutinerna ${r.join(', ')} nämner rollen.` : ''}`, 'org'); S.org.forEach(x => { if (x.under === n.id) x.under = n.under; }); S.org = S.org.filter(x => x !== n); spara(); ga('org'); u(); return true; }
  if ('pny' in d) { const sist = [...n.pass].sort((a, b) => (ms(a.e) || 0) - (ms(b.e) || 0)).at(-1), p = { id: id(), namn: '', tel: '', a: sist?.e || '', e: '' }; n.pass.push(p); spara(); rita(); $(`[data-pp="${p.id}"][data-p=namn]`)?.focus(); return true; }
  if ('pkop' in d) { const p = n.pass.find(x => x.id === d.pkop), f = t => t ? lok(ms(t) + 864e5) : ''; if (p) { n.pass.push({ ...p, id: id(), a: f(p.a), e: f(p.e) }); spara(); rita(); toast(`Passet är kopierat till ${dagTxt(ms(f(p.a) || f(p.e)))}.`); } return true; }
  if ('pbort' in d) { const u = angerbart('Passet är borttaget.', 'org'); n.pass = n.pass.filter(p => p.id !== d.pbort); spara(); rita(); u(); return true; }
  return false;
}
const senare = () => nere ? (vantar = true) : setTimeout(() => rita());
function orgAndra(t) {
  const d = t.dataset;
  if (t.id === 'orgfil') { const f = t.files[0]; t.value = ''; f?.text().then(x => { let j = null; try { j = JSON.parse(x); } catch { } const o = Array.isArray(j?.org) ? j.org : null; if (!o) return toast('Filen gick inte att läsa. Välj en fil som sparats från Organisation.'); const u = angerbart('Organisationen är inläst.', 'org'); S.org = stada({ ...S, org: o.map(n => ({ ...n, res: S.resurser.find(r => r.namn === n.resNamn)?.id || '' })) }).org; spara(); ga('org'); u(); }); return true; }
  const n = orgRoll(vag()[1]); if (!n) return false;
  if (d.o) { const fore = anvandaNamn(n); if (d.o === 'extern' || d.o === 'sida') n[d.o] = t.checked;
    else if (d.o === 'plac') { const v = t.value; if ((v === 'sida' || v === 'linje') && !(n.under && orgRoll(n.under)) && !n.fri) { toast('Välj först vilken roll den ska ligga under.'); senare(); return true; }
      if (n.fri && v !== 'fri') { const m = n.stod.map(malRoll).find(x => x && !under(n.id).has(x.id)); n.under = m ? m.id : ''; n.fri = false; if (!n.under && v !== 'under') { toast('Koppla först rollen till en annan roll.'); spara(); senare(); return true; } }
      if (v === 'fri') { if (!n.fri) { if (n.under && orgRoll(n.under) && !n.stod.length) n.stod = [n.under]; n.under = ''; const tr = $('.tradin>ul'); n.fx = tr ? tr.offsetWidth + 64 : 0; n.fy = 0; } n.fri = true; n.sida = n.linje = false; }
      else { n.sida = v === 'sida'; n.linje = v === 'linje'; } }
    else if (d.o === 'fri') { n.fri = t.checked; if (n.fri) { if (n.under && orgRoll(n.under) && !n.stod.length) n.stod = [n.under]; n.under = ''; n.sida = false; const tr = $('.tradin>ul'); n.fx = tr ? tr.offsetWidth + 64 : 0; n.fy = 0; } else { const m = n.stod.map(orgRoll).find(x => x && !under(n.id).has(x.id)); n.under = m ? m.id : ''; } }
    else if (d.o === 'stodny') { if (t.value) n.stod = [...n.stod, t.value]; } else { const v = t.value.trim(); if (d.o === 'under' && under(n.id).has(v)) return true; n[d.o] = v; } spara(); if (d.o === 'roll' || d.o === 'alias') varnaNamn(n, fore); senare(); return true; }
  if (d.p) { const p = n.pass.find(x => x.id === d.pp); if (!p) return true; p[d.p] = d.p === 'a' || d.p === 'e' ? t.value : t.value.trim(); if (p.a && p.e && ms(p.e) <= ms(p.a)) toast('Passet slutar före det börjar. Kontrollera tiderna.'); spara(); senare(); return true; }
  return false;
}
function sparaNamn(behall) {
  const f = $('#onamn'), n = orgRoll(oByter); if (!oByter) return; oByter = '';
  if (n && behall && f) { const fore = anvandaNamn(n), v = f.value.trim(); if (v) { n.roll = v; spara(); varnaNamn(n, fore); } }
  senare();
}
function orgExcel() {
  const D = t => t ? { d: ms(t) } : '', ov = n => orgRoll(n.under)?.roll || '';
  const p = S.org.flatMap(n => (n.pass.length ? n.pass : [{}]).map(x => [n.roll, ov(n), x.namn || '', x.tel || '', n.kanal, D(x.a), D(x.e), x.a || x.e ? '' : (x.namn || x.tel ? 'Hela festivalen' : '')]));
  const r = S.org.map(n => [n.roll, ov(n), n.sida ? 'Ja' : '', n.fri ? (n.stod.map(malNamn).filter(Boolean).join(', ') || 'Hela organisationen') : n.linje ? 'På linjen' : '', n.alias, n.ansvar, n.beslut, n.kanal, ext(n) ? 'Ja' : '']);
  const l = S.org.flatMap(n => luckor(n).map(x => [n.roll, { d: x[0] }, { d: x[1] }]));
  xlsxBok(`organisation-${stampel()}`, [
    { namn: 'Pass', rader: [['Roll', 'Under', 'Namn', 'Telefon', 'Talgrupp', 'Från', 'Till', 'Anmärkning'], ...p], bredd: [26, 22, 24, 16, 14, 17, 17, 16] },
    { namn: 'Roller', rader: [['Roll', 'Under', 'Stödfunktion', 'Stöttar', 'Kallas också', 'Ansvar', 'Får besluta om', 'Talgrupp', 'Extern'], ...r], bredd: [26, 22, 12, 24, 22, 50, 40, 14, 8] },
    { namn: 'Luckor', rader: [['Roll', 'Saknas från', 'Till'], ...l], bredd: [26, 17, 17] }]);
}

/* ---------- Händelser: sök, byt namn, flytta med musen ---------- */
$('#sida').addEventListener('input', e => { if (e.target.id !== 'osok') return; oSok = e.target.value; rita(); const s = $('#osok'); if (s) { s.focus(); s.setSelectionRange(oSok.length, oSok.length); } });
$('#sida').addEventListener('keydown', e => { if (e.target.id !== 'onamn') return; if (e.key === 'Enter') { e.preventDefault(); sparaNamn(true); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); sparaNamn(false); } });
$('#sida').addEventListener('focusout', e => { if (e.target.id === 'onamn' && oByter) sparaNamn(true); });
addEventListener('click', e => { if ((oMeny || oVisaM) && !e.target.closest?.('.omeny')) { oMeny = oVisaM = false; if (vag()[0] === 'org') rita(); } });
addEventListener('resize', () => { if (vag()[0] === 'org') orgEfter(); });

/* Mitt på en roll: lägg under. Vid kanten: lägg bredvid. På tom yta: högst upp. */
let odrag = null, oTyst = false, oSenast = {};
function orgFlytta(n, mal, var_) {
  if (mal && under(n.id).has(mal.id)) return false;
  const u = angerbart(`${n.roll || 'Rollen'} är flyttad.`, 'org');
  S.org = S.org.filter(x => x !== n);
  if (!mal) { n.under = ''; n.sida = false; n.linje = false; n.fri = false; S.org.push(n); }
  else if (var_ === 'linje') { n.under = mal.id; n.linje = true; n.sida = false; n.fri = false; mal.ihop = false; S.org.push(n); }
  else if (var_ === 'under') { n.under = mal.id; n.sida = false; n.linje = false; n.fri = false; mal.ihop = false; S.org.push(n); }
  else { n.under = mal.under && orgRoll(mal.under) ? mal.under : ''; n.sida = !!(mal.sida && n.under); n.linje = !!(mal.linje && n.under); n.fri = false; S.org.splice(S.org.indexOf(mal) + (var_ === 'efter' ? 1 : 0), 0, n); }
  spara(); rita(); u(); return true;
}
const MAL = ['mal-under', 'mal-fore', 'mal-efter', 'mal-ovan', 'mal-nedan', 'mal-stam'];
const rensaMal = () => { alla$('.' + MAL.join(',.')).forEach(x => x.classList.remove(...MAL)); $('.trad')?.classList.remove('mal-rot'); };
function orgMal(e) {
  rensaMal(); const el = document.elementFromPoint(e.clientX, e.clientY), r = el?.closest?.('a.oruta'), st = !r && el?.closest?.('[data-stam]');
  if (st) { const m = orgRoll(st.dataset.stam); if (!m || under(odrag.n.id).has(m.id)) return null; alla$(`[data-stam="${m.id}"]`).forEach(x => x.classList.add('mal-stam')); return { m, v: 'linje' }; }
  if (r) { const m = orgRoll(r.getAttribute('href').split('/')[1]); if (!m || under(odrag.n.id).has(m.id)) return null; const b = r.getBoundingClientRect(), kolumn = !!r.closest('li')?.parentElement.matches('.lodrat,.ostab,.olu');
    const f = kolumn ? (e.clientY - b.top) / b.height : (e.clientX - b.left) / b.width, v = m.fri ? 'under' : f < .28 ? 'fore' : f > .72 ? 'efter' : 'under';
    r.classList.add('mal-' + (v === 'under' ? 'under' : kolumn ? (v === 'fore' ? 'ovan' : 'nedan') : v)); return { m, v }; }
  if (el?.closest?.('.orgvanster') && !el.closest('button,input,.olarmen')) { $('.trad')?.classList.add('mal-rot'); return { m: null, v: 'rot' }; }
  return null;
}
$('#sida').addEventListener('pointerdown', e => {
  if (e.button || vag()[0] !== 'org' || oSkarm) return;
  const hd = e.target.closest?.('[data-fh],[data-fny]');
  if (hd) { e.preventDefault(); const [fid, fran] = (hd.dataset.fh ?? hd.dataset.fny + '|+').split('|'); const n = orgRoll(fid); if (n) odrag = { lank: true, n, fran: fran === '+' ? null : fran, x: e.clientX, y: e.clientY, igang: false }; return; }
  const r = e.target.closest?.('a.oruta'); if (!r) return;
  const n = orgRoll(r.getAttribute('href').split('/')[1]); if (!n) return;
  if (oSenast.id === n.id && Date.now() - oSenast.t < 450) { oSenast = {}; e.preventDefault(); oByter = n.id; oTyst = true; setTimeout(() => { oTyst = false; }, 400); rita(); return; } // dubbelklick: byt namn
  oSenast = { id: n.id, t: Date.now() }; odrag = { n, r, x: e.clientX, y: e.clientY, igang: false, fri: n.fri, fx: n.fx, fy: n.fy };
});
addEventListener('pointermove', e => {
  if (!odrag) return;
  if (odrag.fri || odrag.lank) {
    if (!odrag.igang) { if (Math.hypot(e.clientX - odrag.x, e.clientY - odrag.y) < 5) return; odrag.igang = true; document.body.classList.add('drarorg'); }
    e.preventDefault();
    const stamVid = () => { const st = document.elementsFromPoint(e.clientX, e.clientY).find(x => !x.closest('.ofri.flytt') && x.closest?.('[data-stam]'))?.closest('[data-stam]'), m = st && orgRoll(st.dataset.stam); if (!m || under(odrag.n.id).has(m.id)) return null; alla$(`[data-stam="${m.id}"]`).forEach(x => x.classList.add('mal-stam')); return m; };
    if (odrag.fri) { const d = $(`[data-fri="${odrag.n.id}"]`); d?.classList.add('flytt'); odrag.n.fx = Math.max(0, Math.round(odrag.fx + (e.clientX - odrag.x) / oSkala)); odrag.n.fy = Math.max(0, Math.round(odrag.fy + (e.clientY - odrag.y) / oSkala)); if (d) { d.style.left = odrag.n.fx + 'px'; d.style.top = odrag.n.fy + 'px'; } rensaMal(); odrag.stam = stamVid(); orgLinjer(); return; }
    rensaMal(); const ps = document.elementFromPoint(e.clientX, e.clientY), el = ps?.closest?.('a.oruta'), m = el && orgRoll(el.getAttribute('href').split('/')[1]);
    odrag.mal = m && !under(odrag.n.id).has(m.id) ? m : null; if (odrag.mal) el.classList.add('mal-under'); else { const st = stamVid(); odrag.mal = st ? { stam: st } : null; }
    const T = $('.tradin').getBoundingClientRect(), b = $(`a.oruta[href="#org/${odrag.n.id}"]`)?.getBoundingClientRect(); if (b) orgLinjer([(b.left + b.width / 2 - T.left) / oSkala, (b.bottom - T.top) / oSkala, (e.clientX - T.left) / oSkala, (e.clientY - T.top) / oSkala]);
    return;
  }
  if (!odrag.igang) { if (Math.hypot(e.clientX - odrag.x, e.clientY - odrag.y) < 6) return; odrag.igang = true; const b = odrag.r.getBoundingClientRect(), g = odrag.r.cloneNode(true); g.className = 'oruta ospoke'; g.removeAttribute('href'); g.style.width = b.width + 'px'; document.body.append(g); odrag.g = g; odrag.r.classList.add('drar'); document.body.classList.add('drarorg'); }
  e.preventDefault(); odrag.g.style.left = e.clientX + 16 + 'px'; odrag.g.style.top = e.clientY + 16 + 'px'; odrag.mal = orgMal(e);
  const v = $('.orgvanster'); if (v) { const b = v.getBoundingClientRect(); if (e.clientY > b.bottom - 50) v.scrollTop += 12; else if (e.clientY < b.top + 50) v.scrollTop -= 12; const t = $('.trad'); if (t) { if (e.clientX > b.right - 50) t.scrollLeft += 12; else if (e.clientX < b.left + 50) t.scrollLeft -= 12; } }
});
function orgSlapp(avbryt) {
  const d = odrag; odrag = null; if (!d?.igang) return; oTyst = true; setTimeout(() => { oTyst = false; }, 50);
  if (d.fri) { document.body.classList.remove('drarorg'); rensaMal(); if (avbryt) { d.n.fx = d.fx; d.n.fy = d.fy; } else if (d.stam) { d.n.fx = d.fx; d.n.fy = d.fy; const u = angerbart(`${d.n.roll} ligger nu på linjen under ${d.stam.roll}.`, 'org'); d.n.fri = false; d.n.under = d.stam.id; d.n.linje = true; d.n.sida = false; d.stam.ihop = false; spara(); rita(); u(); return; } spara(); rita(); return; }
  if (d.lank) { document.body.classList.remove('drarorg'); rensaMal(); if (avbryt) return rita(); const n = d.n, m = d.mal, fore = [...n.stod];
    const k = m && (m.stam ? '~' + m.stam.id : m.id);
    if (m) { if (malRoll(k) === n || n.stod.includes(k) && k !== d.fran) return rita(); n.stod = d.fran ? n.stod.map(x => x === d.fran ? k : x) : [...n.stod, k]; }
    else if (d.fran) n.stod = n.stod.filter(x => x !== d.fran); else return rita();
    const u = angerbart(m ? `${n.roll} stöttar nu ${malNamn(k)}.` : n.stod.length ? 'Kopplingen är borttagen.' : `${n.roll} stöttar nu hela organisationen.`, 'org'); spara(); rita(); u(); void fore; return; }
  d.g.remove(); d.r.classList.remove('drar'); document.body.classList.remove('drarorg'); rensaMal();
  if (avbryt || !d.mal) return;
  const { m, v } = d.mal; if (v === 'rot' && !d.n.under) return; if (m === d.n) return;
  if (!orgFlytta(d.n, m, v)) toast('En roll kan inte läggas under sig själv eller sina egna underroller.');
}
addEventListener('pointerup', () => orgSlapp(false)); addEventListener('pointercancel', () => orgSlapp(true));
addEventListener('keydown', e => { if (e.key === 'Escape' && odrag?.igang) { e.stopImmediatePropagation(); orgSlapp(true); } }, true);
addEventListener('click', e => { if (oTyst) { e.preventDefault(); e.stopImmediatePropagation(); oTyst = false; } }, true);
addEventListener('dragstart', e => { if (e.target.closest?.('.oruta')) e.preventDefault(); });
