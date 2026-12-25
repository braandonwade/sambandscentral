/* ---------- Drift: operatörspass, sparning till fil, lagring, skärm och installation ---------- */

/* Mörkt läge efter solnedgång, och en rand när exempeldata visas. Körs varje gång klockan i menyn ritas. */
function skarmLage() {
  const nu = Date.now(), m = S.inst.morkt || 'auto', sol = solned(nu), h = new Date(nu).getHours();
  document.body.classList.toggle('natt', m === 'pa' || (m === 'auto' && (h < 5 || (!!sol && nu >= sol))));
  document.body.classList.toggle('exempelvy', !!S.exempel);
}

/* Operatörspass. Initialerna följer med varje loggrad. */
function startaPass(ini, ovl) {
  ini = ini.trim().toUpperCase().slice(0, 6); if (!ini) return;
  S.pass ||= []; const t = iso(), p = S.pass.at(-1), gammal = S.op?.ini || ''; if (p && !p.till) p.till = t;
  S.pass.push({ ini, fran: t, till: '' }); S.op = { ini, sedan: t };
  loggPost(gammal && gammal !== ini ? `Passbyte: ${gammal} lämnade över till ${ini}${ovl ? ' efter genomgång av överlämningen' : ''}` : `Pass startat: ${ini}`, t); spara(); stangOp(); rita(); toast(`Pass startat för ${ini}.`);
}
function avslutaPass() { S.pass ||= []; const t = iso(), p = S.pass.at(-1); if (p && !p.till) p.till = t; const ini = S.op?.ini; if (ini) loggPost(`Pass avslutat: ${ini}`, t); S.op = { ini: '', sedan: '' }; spara(); stangOp(); rita(); toast(`Passet för ${ini} är avslutat.`); }
const stangOp = () => $('.opruta')?.remove();
function visaOp() {
  if ($('.opruta')) return stangOp();
  const d = document.createElement('div'); d.className = 'opruta'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Operatörspass');
  d.innerHTML = `<label>Dina initialer<input id="opini" maxlength="6" autocomplete="off" value="" placeholder="${esc(S.op?.ini || 'AB')}"></label><p class="tips">Initialerna skrivs på varje rad i loggen tills nästa pass startar.</p><p class="lagg"><button class="btn pri" data-opstart>${S.op?.ini ? 'Byt operatör' : 'Starta pass'}</button>${S.op?.ini ? ' <button class="btn" data-opslut>Avsluta pass</button>' : ''}</p>${S.op?.ini ? '<p class="lagg"><a class="btn" href="#overlamning" data-opovl>Visa överlämningen</a></p><p class="tips">Gå igenom överlämningen tillsammans vid passbyte.</p>' : ''}${S.pass?.length ? `<p class="tips">Senaste pass: ${S.pass.slice(-3).reverse().map(p => `${esc(p.ini)} ${klDag(ms(p.fran))}${p.till ? '–' + kl(ms(p.till)) : ', pågår'}`).join('; ')}</p>` : ''}`;
  document.body.append(d); $('#opini').focus();
}
document.addEventListener('click', e => {
  const b = e.target.closest?.('[data-op],[data-opstart],[data-opslut],[data-filval],[data-filslut],[data-filfortsatt],[data-installera],[data-mappnej],[data-kopflik],[data-opovl]');
  if (!b) { if ($('.opruta') && !e.target.closest('.opruta')) stangOp(); return; }
  e.preventDefault();
  if ('op' in b.dataset) visaOp();
  else if ('opstart' in b.dataset) startaPass($('#opini')?.value || '');
  else if ('opslut' in b.dataset) avslutaPass();
  else if ('opovl' in b.dataset) { stangOp(); ga('overlamning'); }
  else if ('filval' in b.dataset) valjFil();
  else if ('filslut' in b.dataset) slutaFil();
  else if ('filfortsatt' in b.dataset) fortsattFil();
  else if ('kopflik' in b.dataset) ga('installningar/kopior');
  else if ('installera' in b.dataset) installera();
  else if ('mappnej' in b.dataset) { try { localStorage.setItem('sambandsskarm-mapp-nej', '1'); } catch { } visaFil(); }
});
document.addEventListener('keydown', e => { if (e.target.id === 'opini' && e.key === 'Enter') startaPass(e.target.value); if (e.key === 'Escape' && $('.opruta')) stangOp(); });

/* Kopia i en mapp. Fungerar i Chrome och Edge. Valet av mapp finns kvar efter omstart.
   Senaste läget skrivs vid varje ändring, och en egen fil sparas för varje timme. Den som tidigare valde en enda fil kan fortsätta med den. */
/* Diskett (Lucide, ISC-licens). Visar i toppraden om allt sparas till fil. */
const SPARIKON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7"/><path d="M7 3v4a1 1 0 0 0 1 1h7"/></svg>';
const FILSTOD = 'showDirectoryPicker' in window && window.top === window;
const FIL = { h: null, status: FILSTOD ? 'laddar' : 'stods-ej', tid: 0, timme: '', upptagen: false, igen: false };
const idb = (fn) => new Promise((ok, nej) => { const r = indexedDB.open('sambandscentral', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onerror = () => nej(r.error); r.onsuccess = () => { const tx = r.result.transaction('kv', 'readwrite'), q = fn(tx.objectStore('kv')); tx.oncomplete = () => ok(q?.result); tx.onerror = () => nej(tx.error); }; });
const filText = () => ({ ok: `Kopia sparad ${kl(FIL.tid)}`, behorighet: 'Klicka för att fortsätta spara kopior', fel: 'Kopian kunde inte sparas', ingen: 'Ingen mapp vald för säkerhetskopior' })[FIL.status] || '';
const mappDold = () => { try { return !!localStorage.getItem('sambandsskarm-mapp-nej'); } catch { return true; } };
function visaFil() {
  const s = $('.filst'); if (s) { s.hidden = ['stods-ej', 'laddar'].includes(FIL.status); if (!s.firstChild) s.innerHTML = SPARIKON; s.setAttribute('aria-label', filText()); s.className = `filst f-${FIL.status}`; s.dataset[FIL.status === 'behorighet' ? 'filfortsatt' : 'kopflik'] = ''; delete s.dataset[FIL.status === 'behorighet' ? 'kopflik' : 'filfortsatt']; s.title = filText() + (FIL.status === 'behorighet' ? '' : '. Klicka för att se säkerhetskopiorna.'); }
  const r = $('.kopfel'), t = FIL.status === 'behorighet' ? ['Säkerhetskopieringen till mappen är pausad.', 'Fortsätt', 'filfortsatt'] : FIL.status === 'fel' ? ['Säkerhetskopian i mappen kunde inte sparas. Allt finns kvar på datorn.', 'Försök igen', 'filfortsatt'] : FIL.status === 'ingen' && !S.exempel && !mappDold() ? ['Välj en mapp, så sparas kopior även utanför webbläsaren.', 'Välj mapp', 'filval'] : null;
  if (r) { const h = t ? `${t[0]} <button class="btn liten" data-${t[2]}>${t[1]}</button>${t[2] === 'filval' ? ' <button class="btn liten" data-mappnej>Inte nu</button>' : ''}` : ''; if (r.dataset.h !== h) { r.dataset.h = h; r.innerHTML = h; r.hidden = !t; } }
  const p = $('.filpanel'); if (p) { p.outerHTML = filPanel(); visaKopior(); }
}
async function filSpara() {
  if (!FIL.h || FIL.status === 'behorighet' || S.ovning) return; /* övningen ska inte skriva över säkerhetskopian */ if (FIL.upptagen) { FIL.igen = true; return; } FIL.upptagen = true;
  try {
    if ((await FIL.h.queryPermission({ mode: 'readwrite' })) !== 'granted') { FIL.status = 'behorighet'; return; }
    const text = JSON.stringify(S, null, 1), skriv = async h => { const w = await h.createWritable(); await w.write(text); await w.close(); };
    if (FIL.h.kind === 'directory') {
      await skriv(await FIL.h.getFileHandle('sambandscentral-senaste.json', { create: true }));
      const [dag, tim] = lok(Date.now()).split('T'), namn = `sambandscentral-${dag}-kl-${tim.slice(0, 2)}.json`;
      if (FIL.timme !== namn && !S.exempel) { let finns = true; try { await FIL.h.getFileHandle(namn); } catch { finns = false; } if (!finns) await skriv(await FIL.h.getFileHandle(namn, { create: true })); FIL.timme = namn; }
    } else await skriv(FIL.h); FIL.tid = Date.now(); FIL.status = 'ok';
  } catch (x) { console.error(x); FIL.status = 'fel'; }
  finally { FIL.upptagen = false; visaFil(); if (FIL.igen) { FIL.igen = false; filSpara(); } }
}
async function valjFil() {
  if (!FILSTOD) return toast('Kopior i en mapp fungerar i Chrome och Edge.');
  try { FIL.h = await showDirectoryPicker({ id: 'sambandscentral', mode: 'readwrite', startIn: 'documents' }); FIL.timme = ''; }
  catch { return; }
  FIL.status = 'ok'; await idb(s => s.put(FIL.h, 'fil')).catch(() => { }); await filSpara(); if (FIL.status === 'ok') toast(`Kopior sparas nu i ${FIL.h.name}.`);
}
async function fortsattFil() { if (!FIL.h) return valjFil(); try { if ((await FIL.h.requestPermission({ mode: 'readwrite' })) === 'granted') { FIL.status = 'ok'; await filSpara(); } } catch { FIL.status = 'fel'; } visaFil(); }
async function slutaFil() { FIL.h = null; FIL.status = 'ingen'; await idb(s => s.delete('fil')).catch(() => { }); visaFil(); toast('Kopieringen till mappen är avstängd.'); }
async function startaFil() {
  if (!FILSTOD) return visaFil();
  try { const h = await idb(s => s.get('fil')); if (h) { FIL.h = h; FIL.status = (await h.queryPermission({ mode: 'readwrite' })) === 'granted' ? 'ok' : 'behorighet'; if (FIL.status === 'ok') await filSpara(); } } catch { }
  if (FIL.status === 'laddar') FIL.status = 'ingen';
  visaFil();
}
const filPanel = () => `<div class="filpanel">${FIL.status === 'stods-ej' ? '<p>Kopior i en mapp fungerar i Chrome och Edge. Öppna sidan där, eller spara till fil själv med knappen nedan.</p>' : FIL.h ? `<p>${FIL.h.kind === 'directory' ? `Senaste läget sparas i mappen <b>${esc(FIL.h.name)}</b> vid varje ändring, och en egen fil för varje timme.` : `Allt sparas i filen <b>${esc(FIL.h.name)}</b>. Välj en mapp i stället, så får du också en kopia för varje timme.`} ${FIL.status === 'ok' && FIL.tid ? `Senast ${kl(FIL.tid)}.` : FIL.status === 'behorighet' ? 'Webbläsaren behöver ditt godkännande igen.' : FIL.status === 'fel' ? 'Senaste försöket misslyckades.' : ''}</p><p class="lagg">${['behorighet', 'fel'].includes(FIL.status) ? '<button class="btn pri" data-filfortsatt>Fortsätt spara kopior</button> ' : ''}<button class="btn" data-filval>${FIL.h.kind === 'directory' ? 'Byt mapp' : 'Välj mapp'}</button> <button class="btn" data-filslut>Sluta spara i mappen</button></p>` : `<p>Välj en mapp som ni får spara i och som gärna säkerhetskopieras, till exempel en nätverksdisk. Sedan sköter det sig självt. Går datorn sönder läser du in den senaste filen på en annan dator.</p><p class="lagg"><button class="btn pri" data-filval>Välj mapp</button></p>`}</div>`;

/* Lagringen ska inte rensas automatiskt, och skärmen ska inte somna */
const SKYDD = { bestandig: null, vaken: false, lock: null };
async function skyddaLagring() { try { SKYDD.bestandig = await navigator.storage?.persisted?.() || await navigator.storage?.persist?.() || false; } catch { SKYDD.bestandig = false; } }
async function hallVaken() {
  if (!('wakeLock' in navigator) || S.inst.somna || document.hidden) return;
  try { if (!SKYDD.lock || SKYDD.lock.released) { SKYDD.lock = await navigator.wakeLock.request('screen'); SKYDD.vaken = true; SKYDD.lock.addEventListener('release', () => { SKYDD.vaken = false; }); } } catch { SKYDD.vaken = false; }
}
function slappSkarm() { SKYDD.lock?.release?.(); SKYDD.lock = null; SKYDD.vaken = false; }
document.addEventListener('visibilitychange', () => { if (!document.hidden) hallVaken(); });
document.addEventListener('pointerdown', () => { if (!SKYDD.vaken) hallVaken(); }, { capture: true });

/* Installera som app */
let INSTALL = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); INSTALL = e; const p = $('.instpanel'); if (p) p.outerHTML = instPanel(); });
addEventListener('appinstalled', () => { INSTALL = null; toast('Appen är installerad. Du hittar den i Dock och bland programmen.'); });
const installerad = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
async function installera() { if (!INSTALL) return; INSTALL.prompt(); await INSTALL.userChoice.catch(() => { }); INSTALL = null; rita(); }
const instPanel = () => `<div class="instpanel">${installerad() ? '<p>Verktyget körs som installerad app.</p>' : INSTALL ? '<p>Installera verktyget som en app med egen ikon i Dock och eget fönster.</p><p class="lagg"><button class="btn pri" data-installera>Installera appen</button></p>' : '<p>Öppna sidan i Chrome och välj menyn med tre punkter, sedan <b>Spara och dela → Installera sidan som app</b>. I Safari: <b>Arkiv → Lägg till i Dock</b>.</p>'}</div>`;
const systemBlock = () => block('Installera som app', '', instPanel()) + block('Skärm och lagring', '', `<label class="ochk"><input type="checkbox" data-somna ${S.inst.somna ? '' : 'checked'}> Håll skärmen vaken när verktyget är öppet</label><p>${'wakeLock' in navigator ? '' : 'Webbläsaren kan inte hålla skärmen vaken. Ändra datorns energiinställningar i stället. '}${SKYDD.bestandig ? 'Webbläsaren rensar inte uppgifterna automatiskt.' : 'Webbläsaren kan rensa uppgifterna om disken blir full. Installera appen och välj en mapp för säkerhetskopior, så minskar risken.'}</p>`);
document.addEventListener('change', e => { if (!('somna' in (e.target.dataset || {}))) return; S.inst.somna = !e.target.checked; spara(); if (S.inst.somna) slappSkarm(); else hallVaken(); rita(); });

setTimeout(() => { skyddaLagring().then(() => { if (vag()[0] === 'installningar') rita(); }); startaFil(); hallVaken(); }, 0);
