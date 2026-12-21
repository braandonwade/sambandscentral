/* ---------- Automatiska säkerhetskopior och besked om ny version ---------- */

/* Kopior i webbläsaren (IndexedDB): var tionde minut om något har ändrats, och före uppdatering, tömning och inläsning.
   De skyddar mot misstag och fel i en ny version. Kopian i en mapp (drift.js) skyddar om datorn går sönder. */
const KOPTID = 10 * 60e3, KOPMAX = 150, VERNYCKEL = 'sambandsskarm-version';
const VIDSTART = LAGRING ? localStorage.getItem(NYCKEL) : null; /* läses innan den nya versionen hinner ändra något */
let kopKo = Promise.resolve(), kopFel = false, kopAlla = false, kopDb = null;
const kopOppna = () => kopDb ||= new Promise((ok, nej) => { const r = indexedDB.open('sambandscentral-kopior', 1); r.onupgradeneeded = () => { r.result.createObjectStore('lista', { keyPath: 'id' }); r.result.createObjectStore('data'); }; r.onerror = () => { kopDb = null; nej(r.error); }; r.onsuccess = () => ok(r.result); });
const kopTx = async (lage, fn) => { const db = await kopOppna(); return new Promise((ok, nej) => { const tx = db.transaction(['lista', 'data'], lage), q = fn(tx.objectStore('lista'), tx.objectStore('data')); tx.oncomplete = () => ok(q?.result); tx.onerror = tx.onabort = () => nej(tx.error); }); };
const kopLista = async () => (await kopTx('readonly', l => l.getAll())).sort((a, b) => b.id - a.id);
/* Under en övning kopieras de riktiga uppgifterna, inte övningen */
const kopData = () => S.ovning ? (LAGRING ? localStorage.getItem(VERKLIG) : null) : JSON.stringify(packa(S));
function taKopia(skal, text) {
  let data; try { data = text ?? kopData(); } catch { } if (!data) return Promise.resolve(false);
  return kopKo = kopKo.then(async () => {
    if (raderar) return false;
    const o = JSON.parse(data); if (o.exempel) return false;
    const l = await kopLista(); if (l[0] && await kopTx('readonly', (_, d) => d.get(l[0].id)) === data) return true;
    const nu = Math.max(Date.now(), (l[0]?.id || 0) + 1), ny_ = { id: nu, skal, ver: VERSION, ar: o.arenden?.length || 0, logg: o.logg?.length || 0 };
    /* Alla kopior från de senaste sex timmarna sparas, sedan en per timme i en vecka */
    const bort = [], timmar = new Set(); l.forEach((k, i) => { const h = Math.floor(k.id / 36e5), auto = k.skal === 'Automatisk'; if (nu - k.id > 7 * 864e5 || i >= KOPMAX || (auto && nu - k.id > 6 * 36e5 && timmar.has(h))) bort.push(k.id); else timmar.add(h); });
    await kopTx('readwrite', (a, d) => { a.put(ny_); d.put(data, nu); bort.forEach(k => { a.delete(k); d.delete(k); }); }); kopFel = false; visaKopior(); return true;
  }).catch(x => { console.error(x); kopFel = true; visaKopior(); return false; });
}
/* Raderar allt på den här datorn, även kopiorna. Går inte att ångra. Filer i en vald mapp kan sidan inte veta om någon behöver, så de lämnas. */
async function raderaAllt() {
  const m = FIL.h?.name;
  if (!await fraga('Radera allt från datorn?', `<p>Allt som är inmatat i verktyget tas bort: ärenden, loggbok, schema, organisation, talgrupper, inställningar och egna ändringar i rutinerna. Även alla säkerhetskopior i webbläsaren raderas.</p><p><b>Det går inte att ångra.</b> Spara till fil först om något ska arkiveras.</p>${m ? `<p>Filerna i mappen ${esc(m)} ligger kvar. Radera dem själv om de inte behövs.</p>` : ''}`, 'Avbryt', 'Radera allt')) return;
  raderar = true; clearTimeout(sparTimer); ny = { ...ny, plats: '', besk: '' }; let fel = false;
  FIL.h = null; FIL.status = 'ingen'; await kopKo;
  try { await kopTx('readwrite', (l, d) => { l.clear(); d.clear(); }); } catch (x) { console.error(x); fel = true; }
  if (FILSTOD) try { await idb(s => s.clear()); } catch (x) { console.error(x); fel = true; }
  const bort = l => Object.keys(l).filter(k => k.startsWith('sambandsskarm-') && ![NYCKEL, VERNYCKEL].includes(k)).forEach(k => l.removeItem(k)); /* huvuduppgifterna skrivs över med tomma nedan */
  if (LAGRING) try { bort(localStorage); bort(sessionStorage); } catch (x) { console.error(x); fel = true; }
  if (fel) { raderar = false; return toast('Allt gick inte att radera. Rensa webbplatsens data i webbläsarens inställningar.'); }
  S = stada(tomt()); ovVerklig = null; ed.hist = []; runLast = null; sok = lgSok = oSok = ''; raderar = false; sparaNu(); ga('installningar/systemet'); $('.toast')?.remove(); toast('Allt är raderat från den här datorn.');
}
async function visaKopior() {
  if (!$('.koplista')) return; let l = null; try { l = await kopLista(); } catch { } const p = $('.koplista'); if (!p) return;
  const st = $('.kopstatus'); if (st) {
    const w = l?.[0] ? `Senaste kopian i webbläsaren ${klDag(l[0].id)}.` : '', m = FIL.h ? `Mappen ${FIL.h.name}` : '';
    const [ok, rub, txt] = S.exempel ? [1, 'Exempeldata kopieras inte', 'Kopiorna börjar när ni har lagt in egna uppgifter.'] : !l || kopFel ? [0, 'Kopiorna i webbläsaren fungerar inte', 'Spara till fil längre ner på sidan.'] : FIL.status === 'ok' ? [1, 'Allt är säkerhetskopierat', `${w} ${m} ${kl(FIL.tid)}.`] : FIL.status === 'behorighet' ? [0, 'Kopieringen till mappen är pausad', `${w} Tryck på Fortsätt spara kopior.`] : FIL.status === 'fel' ? [0, 'Mappen gick inte att spara i', `${w} Kontrollera att mappen finns kvar och går att nå.`] : [0, 'Kopior finns bara i webbläsaren', FIL.status === 'stods-ej' ? `${w} Spara till fil ibland, eller använd Chrome eller Edge för att spara i en mapp.` : `${w} Välj en mapp, så finns uppgifterna kvar även om datorn går sönder.`];
    st.className = `kopstatus ${ok ? '' : 'obs'}`; st.innerHTML = `<b>${rub}</b><span>${esc(txt.trim())}</span>`;
  }
  p.innerHTML = !l || kopFel ? '<p class="kopvarn">Webbläsaren kan inte spara automatiska kopior just nu. Spara till fil i stället.</p>' : !l.length ? `<p>${S.exempel ? 'Inga kopior tas av exempeldata.' : 'Ingen kopia ännu. Den första tas inom tio minuter.'}</p>`
    : `<ul>${l.slice(0, kopAlla ? KOPMAX : 5).map(k => `<li><span><b>${klDag(k.id)}</b> ${esc(k.skal)}<small>${k.ar} ${k.ar === 1 ? 'ärende' : 'ärenden'}, ${k.logg} ${k.logg === 1 ? 'loggrad' : 'loggrader'}</small></span><button class="btn liten" data-kopater="${k.id}">Återställ</button><button class="btn liten" data-kopfil="${k.id}">Spara till fil</button></li>`).join('')}</ul>${l.length > 5 ? `<button class="btn liten" data-kopalla>${kopAlla ? 'Visa färre' : `Visa alla ${l.length}`}</button>` : ''}`;
}
async function aterstall(k) {
  if (S.ovning) return toast('Avsluta övningen först.');
  const x = await kopTx('readonly', (_, d) => d.get(k)).catch(() => null); let n = null; try { n = stada(JSON.parse(x)); } catch { } if (!n) return toast('Kopian gick inte att läsa.');
  if (!await taKopia('Före återställning') && !S.exempel) return toast('Det gick inte att spara en kopia av det du har nu. Spara till fil först.');
  const u = angerbart(`Kopian från ${klDag(k)} är återställd.`); S = n; spara(); rita(); u();
}
document.addEventListener('click', async e => {
  const b = e.target.closest?.('[data-kopater],[data-kopfil],[data-kopalla],[data-uppdatera],[data-uppsenare]'); if (!b) return; const d = b.dataset;
  if ('kopater' in d) aterstall(+d.kopater);
  else if ('kopfil' in d) { const x = await kopTx('readonly', (_, q) => q.get(+d.kopfil)).catch(() => null); try { ladda(`sambandscentral-${lok(+d.kopfil).replace('T', '-').replace(':', '')}.json`, JSON.stringify(stada(JSON.parse(x)), null, 1), 'application/json'); } catch { toast('Kopian gick inte att läsa.'); } }
  else if ('kopalla' in d) { kopAlla = !kopAlla; visaKopior(); }
  else if ('uppsenare' in d) { nyTyst = Date.now() + 30 * 60e3; visaNy(); }
  else uppdatera();
});

/* Ny version: servern har en liten fil med versionens namn. Inget byts förrän operatören väljer det. */
let nyVer = '', nyTyst = 0, nyPagar = false;
async function kollaVersion() {
  if (!location.protocol.startsWith('http') || document.hidden) return;
  try { const r = await fetch('version.txt', { cache: 'no-store' }), t = r.ok ? (await r.text()).trim() : ''; if (/^\d{4}-\d\d-\d\d \d\d\.\d\d$/.test(t)) nyVer = t > VERSION ? t : ''; } catch { } visaNy();
}
function visaNy() { const p = $('.nyver'); if (!p) return; const dold = !nyVer || Date.now() < nyTyst; if (p.hidden !== dold) { p.hidden = dold; rita(true); } }
/* Text som inte har sparats. Ett påbörjat nytt ärende följer med över omladdningen och räknas inte. */
function oskrivet() {
  const l = [], har = (q, namn) => alla$(q).forEach(f => { if (/\p{L}/u.test(f.value)) l.push([namn, f.value.trim()]); });
  har('#logtext', 'Anteckning i ärendet'); har('#lgtext', 'Loggboken'); har('[data-snabb]', 'Schemat'); return l;
}
function fraga(rub, html, nej, ja) {
  return new Promise(ok => { const d = document.createElement('dialog'); d.className = 'dlg'; d.innerHTML = `<div><h2>${rub}</h2>${html}<p class="lagg"><button class="btn pri" data-nej autofocus>${nej}</button> <button class="btn" data-ok>${ja}</button></p></div>`; document.body.append(d);
    d.onclick = e => { if (e.target.closest('[data-ok]')) d.close('ok'); else if (e.target.closest('[data-nej]')) d.close(''); }; d.onclose = () => { d.remove(); ok(d.returnValue === 'ok'); }; d.showModal(); });
}
const fragaOskrivet = l => fraga('Du har text som inte är sparad', `<ul class="oskr">${l.map(([n, t]) => `<li><b>${esc(n)}:</b> ${esc(t.slice(0, 120))}</li>`).join('')}</ul><p>Den försvinner om du uppdaterar nu.</p>`, 'Gå tillbaka och spara', 'Uppdatera ändå');
async function uppdatera() {
  if (nyPagar) return; document.activeElement?.blur?.(); await new Promise(r => setTimeout(r, 30));
  if ($('dialog[open]')) return; const l = oskrivet(); if (l.length && !await fragaOskrivet(l)) return;
  if (!navigator.onLine) return toast('Det finns inget nät just nu. Uppdatera när det är tillbaka.');
  nyPagar = true; sparaNu(); if (sparFel) { nyPagar = false; return toast('Det gick inte att spara. Spara till fil under Inställningar innan du uppdaterar.'); }
  const grans = p => Promise.race([p, new Promise(r => setTimeout(() => r(false), 5000))]);
  if (!await grans(taKopia('Före uppdatering')) && !S.exempel) { nyPagar = false; return toast('Säkerhetskopian gick inte att spara. Spara till fil under Inställningar innan du uppdaterar.'); }
  await grans(filSpara()); location.reload();
}
/* Ett påbörjat nytt ärende överlever en omladdning */
const NYSPAR = 'sambandsskarm-nytt';
addEventListener('pagehide', () => { try { if (ny.plats || ny.besk) sessionStorage.setItem(NYSPAR, JSON.stringify(ny)); else sessionStorage.removeItem(NYSPAR); } catch { } });

setTimeout(() => {
  try { const n = JSON.parse(sessionStorage.getItem(NYSPAR)); if (n && !ny.plats && !ny.besk) { ny = { plats: String(n.plats || ''), besk: String(n.besk || ''), anm: String(n.anm || 'Radio') }; if (vag()[0] === 'nytt') rita(); } sessionStorage.removeItem(NYSPAR); } catch { }
  if (LAGRING) { const f = localStorage.getItem(VERNYCKEL); if (f !== VERSION) { if (VIDSTART) { let ov = false; try { ov = !!JSON.parse(VIDSTART).ovning; } catch { } taKopia('Före ny version', ov ? undefined : VIDSTART); if (f) toast('Verktyget är uppdaterat. Alla uppgifter är kvar.'); } try { localStorage.setItem(VERNYCKEL, VERSION); } catch { } } }
  visaKopior(); kollaVersion();
}, 0);
setInterval(() => { taKopia('Automatisk'); if (FIL.status === 'fel') filSpara(); }, KOPTID);
setInterval(kollaVersion, 5 * 60e3); addEventListener('online', kollaVersion); document.addEventListener('visibilitychange', kollaVersion);
