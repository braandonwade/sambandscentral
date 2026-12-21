/* ---------- Övningsläge ----------
   Ett scenario med händelser som kommer in vid bestämda tider. Operatören tar emot dem som vanliga ärenden.
   Under övningen ligger de riktiga uppgifterna orörda i en egen kopia, och inget sparas till fil.
   Svarstider och val av rutin mäts och visas när övningen är slut.
   Tempo: i följd (standard) skickar första händelsen direkt och nästa när föregående ärende är avslutat.
   Efter tid skickar varje händelse vid sin minut. */
const VERKLIG = 'sambandsskarm-verklig-v3';
let ovVerklig = null, ovAndra = '';
function GRUNDSCEN() {
  const r = (min, kanal, fran, plats, text, rutin) => ({ id: 'i' + id(), min, kanal, fran, plats, text, rutin });
  return [
    { id: 'skvall', namn: 'Kvällspass, grundövning', injekt: [
      r(1, 'Radio', 'Publikvärd entré 2', 'Framför stora scenen', 'En man har ramlat och blöder från huvudet. Han är vaken men yr.', 'sjuk'),
      r(5, 'Telefon', 'Besökare', 'Vid matvagnarna', 'Jag hittar inte min dotter. Hon är sju år och har gul jacka.', 'saknad'),
      r(10, 'Radio', 'Ordningsvakt', 'Vid serveringen', 'Bråk vid serveringen, två personer slåss och fler samlas runt.', 'brak'),
      r(16, 'Radio', 'Publikvärd', 'Framför stora scenen', 'Det trycker på mot staketet längst fram, folk börjar klättra.', 'trangsel'),
      r(23, 'Radio', 'Väktare', 'Bakom scenen', 'Det luktar bränt och ryker från ett elskåp.', 'brand'),
      r(29, 'Telefon', 'Personal i entrén', 'Entré 1', 'En ryggsäck står lämnad vid entrén. Ingen vet vems den är.', 'foremal'),
      r(36, 'Polisen', 'Polisens insatschef', '', 'SMHI varnar för åska i området inom en timme.', 'vader')] },
    { id: 'skort', namn: 'Snabbövning', injekt: [
      r(1, 'Radio', 'Ordningsvakt', 'Vid toaletterna', 'En kraftigt berusad person ligger på marken och svarar knappt.', 'berus'),
      r(4, 'Telefon', 'Besökare', 'Parkeringen', 'En bil står parkerad i utryckningsvägen.', 'trafik'),
      r(8, 'Radio', 'Tekniker', 'Lilla scenen', 'Strömmen har gått på lilla scenen.', 'teknik')] }
  ];
}
/* I följd: nästa händelse kommer när föregående ärende är avslutat */
const arendeFor = i => i?.arende && S.arenden.find(a => a.id === i.arende), klarTid = i => { const a = arendeFor(i); return a?.stat === 'Avslutat' ? a.upd : ''; };
const forraKlar = o => { const s = o.injekt.filter(i => i.visad).at(-1); return !s || !!klarTid(s); };
function nastaNu() { const n = S.ovning?.injekt.find(i => !i.visad); if (n) { n.visad = iso(); spara(); pip(); ovningRad(); } }
const ovMin = () => S.ovning ? Math.floor((Date.now() - ms(S.ovning.start)) / MIN) : 0;
const sek = (a, b) => a && b ? Math.max(0, Math.round((ms(b) - ms(a)) / 1000)) : null;
const sekTxt = s => s == null ? '–' : s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${p2(s % 60)} s`;

function startaOvning(sid) {
  const sc = S.scenarier.find(x => x.id === sid); if (!sc?.injekt.length) return toast('Scenariot har inga händelser.');
  sparaNu(); ovVerklig = structuredClone(S);
  if (LAGRING) try { localStorage.setItem(VERKLIG, JSON.stringify(packa(S))); } catch { ovVerklig = null; return toast('Övningen kunde inte starta eftersom lagringen är full. Spara en kopia till fil och töm gamla ärenden.'); }
  S = { ...structuredClone(S), arenden: [], utkast: [], logg: [], nr: 1, hall: S.hall.map(h => ({ ...h, klar: '' })),
    ovning: { namn: sc.namn, tempo: sc.tempo === 'tid' ? 'tid' : 'foljd', start: iso(), slut: '', aktiv: '', injekt: [...sc.injekt].sort((a, b) => a.min - b.min).map(i => ({ ...i, visad: '', mottagen: '', arende: '', skapad: '' })) } };
  spara(); ga(''); toast('Övningen har startat. De riktiga uppgifterna ligger sparade och kommer tillbaka när övningen är slut.');
}
function avslutaOvning() { if (!S.ovning) return; S.ovning.slut ||= iso(); S.ovning.injekt.forEach(i => { if (!i.visad) i.ejvisad = true; }); spara(); ga('ovning/resultat'); }
function aterga() {
  const v = ovVerklig || (LAGRING ? stada(lasJ(VERKLIG)) : null); if (!v) return toast('De riktiga uppgifterna hittades inte. Läs in din senaste sparade fil under Inställningar.');
  S = v; ovVerklig = null; try { localStorage.removeItem(VERKLIG); } catch { } spara(); ga('installningar/ovning'); toast('Övningen är avslutad och de riktiga uppgifterna är tillbaka.');
}
/* Kopplar ärendet som skapas till händelsen som operatören just tog emot */
function ovningKoppla(a) { const o = S.ovning; if (!o?.aktiv) return; const i = o.injekt.find(x => x.id === o.aktiv); if (i) { i.arende = a.id; i.skapad = iso(); } o.aktiv = ''; }
function taEmot(iid) {
  const i = S.ovning?.injekt.find(x => x.id === iid); if (!i) return; i.mottagen = iso(); S.ovning.aktiv = i.id;
  ny = { plats: i.plats || '', besk: i.text.slice(0, 200), anm: ANMALT.includes(i.kanal) && i.kanal ? i.kanal : 'Radio' }; spara(); ga('nytt');
}

/* Ljud när en händelse kommer in */
function pip() { try { const c = new AudioContext(), o = c.createOscillator(), g = c.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(.12, c.currentTime); g.gain.exponentialRampToValueAtTime(.001, c.currentTime + .5); o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + .5); } catch { } }
function ovningTick() {
  const o = S?.ovning; if (!o || o.slut) return ovningRad(); let ny_ = false;
  if (o.tempo === 'tid') o.injekt.forEach(i => { if (!i.visad && ovMin() >= i.min) { i.visad = iso(); ny_ = true; } });
  else if (forraKlar(o)) { const n = o.injekt.find(i => !i.visad); if (n) { n.visad = iso(); ny_ = true; } }
  if (ny_) { spara(); pip(); } ovningRad();
}
/* Rad under menyn och rutor för inkommande händelser */
function ovningRad() {
  const r = $('#rad'); if (!r?.firstChild) return; let b = $('.ovbar', r); const o = S.ovning;
  if (!o) { b?.remove(); $('#inkommande')?.remove(); return; }
  if (!b) { b = document.createElement('p'); b.className = 'ovbar'; r.insertBefore(b, r.children[1] || null); }
  const v = o.injekt.filter(i => i.visad).length, allaKlara = o.injekt.every(i => klarTid(i)), txt = o.slut ? `Övningen är slut. <a class="btn liten" href="#ovning/resultat">Visa resultatet</a> <button class="btn liten" data-ovnater>Återgå till riktiga uppgifter</button>` : allaKlara ? `Alla ${o.injekt.length} händelser är klara. <button class="btn liten" data-ovnslut>Avsluta och visa resultatet</button>` : `${ovMin()} min, ${v} av ${o.injekt.length} händelser har kommit in${o.tempo === 'tid' ? '' : ', nästa kommer när ärendet är avslutat'}. ${v < o.injekt.length ? '<button class="btn liten" data-ovnnasta>Nästa händelse nu</button>' : ''}<button class="btn liten" data-ovnslut>Avsluta övningen</button>`;
  const h = `<b>Övning</b> <span>${esc(o.namn)}.</span> ${txt}`; if (b.dataset.h !== h) { b.innerHTML = h; b.dataset.h = h; }
  let k = $('#inkommande'); const vant = o.slut ? [] : o.injekt.filter(i => i.visad && !i.mottagen);
  if (!vant.length) { k?.remove(); return; } if (!k) { k = document.createElement('div'); k.id = 'inkommande'; document.body.append(k); }
  const hk = vant.map(i => `<div class="inkort" role="alert"><b>Inkommande, ${esc(i.kanal.toLowerCase())}</b><p>${i.fran ? `<span>${esc(i.fran)}${i.plats ? `, ${esc(i.plats)}` : ''}:</span> ` : ''}${esc(i.text)}</p><button class="btn pri" data-ovnta="${i.id}">Ta emot</button> <small>väntat ${sekTxt(sek(i.visad, iso()))}</small></div>`).join('');
  k.innerHTML = hk;
}
setInterval(ovningTick, 1000);

/* ---------- Resultat och scenarier ---------- */
function ovningResultat() {
  const o = S.ovning, rad = o.injekt.map(i => { const a = S.arenden.find(x => x.id === i.arende); return { i, a, svar: sek(i.visad, i.mottagen), till: sek(i.mottagen, i.skapad), klar: sek(i.visad, klarTid(i)), ratt: a ? a.rutin === i.rutin || a.guide?.vag.some(v => v[0] === i.rutin) || a.guide?.r === i.rutin : null }; });
  return { o, rad, medSvar: median(rad.map(x => x.svar)), medTill: median(rad.map(x => x.till)), medKlar: median(rad.map(x => x.klar)), mottagna: rad.filter(x => x.i.mottagen).length, ratt: rad.filter(x => x.ratt).length };
}
const rutNamn = rid => rutin(rid)?.namn || '–';
function vOvning(i) {
  if (i === 'resultat') {
    if (!S.ovning) return `<div class="inre"><h1>Ingen övning</h1><p class="ing">Det finns inget övningsresultat. Starta en övning under Inställningar.</p></div>`;
    const r = ovningResultat();
    return `<div class="inre"><header class="topp2"><h1>Resultat av övningen</h1>${r.o.slut ? '' : '<button class="btn" data-ovnslut>Avsluta övningen</button>'}<button class="btn" data-ovnexcel>Excel</button>${r.o.slut ? '<button class="btn pri" data-ovnater>Återgå till riktiga uppgifter</button>' : ''}</header>
    <p class="ing">${esc(r.o.namn)}. Startad ${klDag(ms(r.o.start))}${r.o.slut ? `, avslutad ${klDag(ms(r.o.slut))}` : ', pågår'}. Ladda ner resultatet innan du återgår, eftersom övningens ärenden försvinner då.</p>
    <div class="rptalrad"><div class="rptal"><b>${r.mottagna} av ${r.rad.length}</b><span>händelser mottagna</span></div><div class="rptal"><b>${sekTxt(r.medSvar)}</b><span>till svar</span><small>median, från att händelsen kom in</small></div><div class="rptal"><b>${sekTxt(r.medTill)}</b><span>till ärende</span><small>median, från svar till öppnat ärende</small></div><div class="rptal"><b>${sekTxt(r.medKlar)}</b><span>till avslutat</span><small>median, från att händelsen kom in</small></div><div class="rptal"><b>${r.ratt} av ${r.rad.filter(x => x.a).length}</b><span>rätt rutin</span></div></div>
    <div class="tw"><table class="ovtab"><thead><tr><th>${r.o.tempo === 'tid' ? 'Min' : 'Nr'}</th><th>Händelse</th><th>Svar</th><th>Till ärende</th><th>Till avslutat</th><th>Förväntad rutin</th><th>Vald rutin</th><th>Status</th></tr></thead><tbody>${r.rad.map((x, n) => `<tr><td>${r.o.tempo === 'tid' ? x.i.min : n + 1}</td><td>${esc(x.i.text)}</td><td>${x.i.mottagen ? sekTxt(x.svar) : x.i.visad ? '<b class="ovej">Inte mottagen</b>' : 'Kom aldrig in'}</td><td>${sekTxt(x.till)}</td><td>${x.a ? (x.klar != null ? sekTxt(x.klar) : 'Inte avslutat') : '–'}</td><td>${esc(rutNamn(x.i.rutin))}</td><td>${x.a ? `<a href="#arende/${x.a.id}">${esc(rutNamn(x.a.rutin))}</a> ${x.ratt ? '✓' : '<b class="ovej">Annan</b>'}` : '–'}</td><td>${x.a ? esc(x.a.stat) : '–'}</td></tr>`).join('')}</tbody></table></div></div>`;
  }
  const sc = S.scenarier.find(x => x.id === i); if (!sc) return vInst();
  const rut = Object.fromEntries(S.rutiner.map(r => [r.id, r.namn])), tid = sc.tempo === 'tid';
  return `<div class="inre"><header class="topp2"><h1>Scenario</h1><a class="btn" href="#installningar/ovning">Tillbaka</a><button class="btn pri" data-ovnstart="${sc.id}" ${S.ovning ? 'disabled' : ''}>Starta övningen</button></header>
  <div class="rutn ovhuv"><label class="b3">Namn<input data-ovs="namn" value="${esc(sc.namn)}" maxlength="80"></label><label class="b3">Tempo<select data-ovs="tempo">${opt({ foljd: 'I följd: nästa när ärendet är avslutat', tid: 'Efter tid: vid bestämda minuter' }, tid ? 'tid' : 'foljd')}</select></label></div>
  <p class="ing">${tid ? 'Varje rad kommer in som ett samtal eller anrop när så många minuter har gått sedan övningen startade.' : 'Första raden kommer in direkt när övningen startar. Nästa kommer så fort operatören har avslutat ärendet för den förra.'} Operatören ser vem det är och vad som sägs, men inte vilken rutin som förväntas.</p>
  <div class="tw"><table class="ovred"><thead><tr><th>${tid ? 'Minut' : 'Ordning'}</th><th>Kommer in via</th><th>Från</th><th>Plats</th><th>Vad som sägs</th><th>Förväntad rutin</th><th></th></tr></thead><tbody>${[...sc.injekt].sort((a, b) => a.min - b.min).map(j => `<tr data-ovi="${j.id}"><td data-l="${tid ? 'Minut' : 'Ordning'}"><input data-ovf="min" type="number" min="0" max="600" value="${esc(j.min)}" aria-label="${tid ? 'Minut' : 'Ordning'}"></td><td data-l="Kommer in via"><select data-ovf="kanal" aria-label="Kommer in via">${opt(ANMALT.slice(1), j.kanal)}</select></td><td data-l="Från"><input data-ovf="fran" value="${esc(j.fran)}" maxlength="60" aria-label="Från"></td><td data-l="Plats"><input data-ovf="plats" value="${esc(j.plats)}" maxlength="80" aria-label="Plats"></td><td data-l="Vad som sägs"><textarea data-ovf="text" rows="2" maxlength="300" aria-label="Vad som sägs">${esc(j.text)}</textarea></td><td data-l="Förväntad rutin"><select data-ovf="rutin" aria-label="Förväntad rutin">${opt(rut, j.rutin)}</select></td><td><button class="btn liten" data-ovnrbort="${j.id}">Ta bort</button></td></tr>`).join('')}</tbody></table></div>
  <p class="lagg"><button class="btn" data-ovnrad="${sc.id}">Lägg till händelse</button> <button class="btn" data-ovnsbort="${sc.id}">Ta bort scenariot</button></p></div>`;
}
function ovningExcel() {
  const r = ovningResultat(), D = t => t ? { d: ms(t) } : '';
  xlsxBok(`ovning-${stampel()}`, [
    { namn: 'Händelser', rader: [['Minut', 'Kom in via', 'Från', 'Plats', 'Händelse', 'Kom in', 'Mottagen', 'Sekunder till svar', 'Sekunder till ärende', 'Sekunder till avslutat', 'Förväntad rutin', 'Vald rutin', 'Rätt rutin', 'Ärende', 'Status'], ...r.rad.map(x => [x.i.min, x.i.kanal, x.i.fran, x.i.plats, x.i.text, D(x.i.visad), D(x.i.mottagen), x.svar ?? '', x.till ?? '', x.klar ?? '', rutNamn(x.i.rutin), x.a ? rutNamn(x.a.rutin) : '', x.a ? (x.ratt ? 'Ja' : 'Nej') : '', x.a ? x.a.nr : '', x.a ? x.a.stat : ''])], bredd: [7, 10, 20, 20, 50, 17, 17, 10, 10, 10, 24, 24, 8, 7, 10] },
    { namn: 'Ärenden', rader: [['Nr', 'Typ', 'Plats', 'Prioritet', 'Status', 'Öppnat', 'Åtgärder och anteckningar'], ...S.arenden.map(a => [a.nr, a.typ, a.plats, a.prio, a.stat, D(a.oppnad), a.logg.map(l => `${kl(ms(l.tid))} ${l.text}${l.not ? ` (${l.not})` : ''}`).join('\n')])], bredd: [6, 24, 24, 10, 10, 17, 90] }]);
}
const ovningBlock = () => block('Starta en övning', 'Träna operatörerna med ett scenario där händelser kommer in vid bestämda tider. De riktiga uppgifterna sparas undan under övningen och kommer tillbaka efteråt.', S.ovning
  ? `<p>${S.ovning.slut ? 'En övning är avslutad men inte stängd.' : 'En övning pågår.'} <a class="btn" href="#ovning/resultat">Visa resultatet</a></p>`
  : `<div class="rutn"><label class="b4">Scenario<select id="ovval">${opt(Object.fromEntries(S.scenarier.map(s => [s.id, `${s.namn}, ${s.injekt.length} händelser${s.tempo === 'tid' ? ', efter tid' : ', i följd'}`])), S.scenarier[0]?.id)}</select></label></div><p class="lagg"><button class="btn pri" data-ovnstart ${S.scenarier.length ? '' : 'disabled'}>Starta övningen</button> <button class="btn" data-ovnandra ${S.scenarier.length ? '' : 'disabled'}>Ändra scenariot</button> <button class="btn" data-ovnny>Nytt scenario</button></p>`);

addEventListener('click', e => {
  const b = e.target.closest?.('button'); if (!b) return; const d = b.dataset;
  if ('ovnta' in d) return taEmot(d.ovnta);
  if ('ovnslut' in d) return avslutaOvning();
  if ('ovnnasta' in d) return nastaNu();
  if ('ovnater' in d) return aterga();
  if ('ovnexcel' in d) { try { ovningExcel(); } catch (f) { console.error(f); toast('Exporten misslyckades. Försök igen.'); } return; }
  if ('ovnstart' in d) return startaOvning(d.ovnstart || $('#ovval')?.value);
  if ('ovnandra' in d) return ga('ovning/' + $('#ovval').value);
  if ('ovnny' in d) { const s = { id: 's' + id(), namn: 'Nytt scenario', injekt: [] }; S.scenarier.push(s); spara(); return ga('ovning/' + s.id); }
  const sc = S.scenarier.find(x => x.id === vag()[1]);
  if ('ovnrad' in d && sc) { const m = Math.max(0, ...sc.injekt.map(x => +x.min || 0)); sc.injekt.push({ id: 'i' + id(), min: sc.injekt.length ? m + (sc.tempo === 'tid' ? 5 : 1) : 1, kanal: 'Radio', fran: '', plats: '', text: '', rutin: S.rutiner[0]?.id || '' }); spara(); rita(); return alla$('[data-ovf="text"]').at(-1)?.focus(); }
  if ('ovnrbort' in d && sc) { sc.injekt = sc.injekt.filter(x => x.id !== d.ovnrbort); spara(); return rita(); }
  if ('ovnsbort' in d && sc) { const u = angerbart('Scenariot är borttaget.', 'scenarier'); S.scenarier = S.scenarier.filter(x => x !== sc); spara(); ga('installningar/ovning'); return u(); }
});
$('#sida').addEventListener('change', e => {
  const t = e.target, sc = S.scenarier.find(x => x.id === vag()[1]); if (!sc || vag()[0] !== 'ovning') return;
  if (t.dataset.ovs === 'namn') { sc.namn = t.value.trim() || 'Scenario'; return spara(); }
  if (t.dataset.ovs === 'tempo') { sc.tempo = t.value; spara(); return rita(); }
  const f = t.dataset.ovf, j = f && sc.injekt.find(x => x.id === t.closest('[data-ovi]')?.dataset.ovi); if (!j) return;
  j[f] = f === 'min' ? Math.max(0, Math.min(600, hel(t.value))) : t.value.trim(); spara(); if (f === 'min') rita();
});
