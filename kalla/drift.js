/* ---------- Drift: operatörspass, sparning till fil, lagring, skärm och installation ---------- */

/* Operatörspass. Initialerna följer med varje loggrad. */
function startaPass(ini) {
  ini = ini.trim().toUpperCase().slice(0, 6); if (!ini) return;
  S.pass ||= []; const t = iso(), p = S.pass.at(-1); if (p && !p.till) p.till = t;
  S.pass.push({ ini, fran: t, till: '' }); S.op = { ini, sedan: t }; spara(); stangOp(); rita(); toast(`Pass startat för ${ini}.`);
}
function avslutaPass() { S.pass ||= []; const t = iso(), p = S.pass.at(-1); if (p && !p.till) p.till = t; const ini = S.op?.ini; S.op = { ini: '', sedan: '' }; spara(); stangOp(); rita(); toast(`Passet för ${ini} är avslutat.`); }
const stangOp = () => $('.opruta')?.remove();
function visaOp() {
  if ($('.opruta')) return stangOp();
  const d = document.createElement('div'); d.className = 'opruta'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Operatörspass');
  d.innerHTML = `<label>Dina initialer<input id="opini" maxlength="6" autocomplete="off" value="" placeholder="${esc(S.op?.ini || 'AB')}"></label><p class="tips">Initialerna skrivs på varje rad i loggen tills nästa pass startar.</p><p class="lagg"><button class="btn pri" data-opstart>${S.op?.ini ? 'Byt operatör' : 'Starta pass'}</button>${S.op?.ini ? ' <button class="btn" data-opslut>Avsluta pass</button>' : ''}</p>${S.pass?.length ? `<p class="tips">Senaste pass: ${S.pass.slice(-3).reverse().map(p => `${esc(p.ini)} ${klDag(ms(p.fran))}${p.till ? '–' + kl(ms(p.till)) : ', pågår'}`).join('; ')}</p>` : ''}`;
  document.body.append(d); $('#opini').focus();
}
document.addEventListener('click', e => {
  const b = e.target.closest?.('[data-op],[data-opstart],[data-opslut],[data-filval],[data-filslut],[data-filfortsatt],[data-installera]');
  if (!b) { if ($('.opruta') && !e.target.closest('.opruta')) stangOp(); return; }
  e.preventDefault();
  if ('op' in b.dataset) visaOp();
  else if ('opstart' in b.dataset) startaPass($('#opini')?.value || '');
  else if ('opslut' in b.dataset) avslutaPass();
  else if ('filval' in b.dataset) valjFil();
  else if ('filslut' in b.dataset) slutaFil();
  else if ('filfortsatt' in b.dataset) fortsattFil();
  else if ('installera' in b.dataset) installera();
});
document.addEventListener('keydown', e => { if (e.target.id === 'opini' && e.key === 'Enter') startaPass(e.target.value); if (e.key === 'Escape' && $('.opruta')) stangOp(); });

/* Sparning till fil. Fungerar i Chrome och Edge. Filhandtaget sparas så att samma fil används efter omstart. */
/* Diskett (Lucide, ISC-licens). Visar i toppraden om allt sparas till fil. */
const SPARIKON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7"/><path d="M7 3v4a1 1 0 0 0 1 1h7"/></svg>';
const FILSTOD = 'showSaveFilePicker' in window && window.top === window;
const FIL = { h: null, status: FILSTOD ? 'ingen' : 'stods-ej', tid: 0, upptagen: false, igen: false };
const idb = (fn) => new Promise((ok, nej) => { const r = indexedDB.open('sambandscentral', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onerror = () => nej(r.error); r.onsuccess = () => { const tx = r.result.transaction('kv', 'readwrite'), q = fn(tx.objectStore('kv')); tx.oncomplete = () => ok(q?.result); tx.onerror = () => nej(tx.error); }; });
const filText = () => FIL.status === 'ok' ? `Sparat i fil ${kl(FIL.tid)}` : FIL.status === 'behorighet' ? 'Klicka för att fortsätta spara till fil' : FIL.status === 'fel' ? 'Kunde inte spara till fil' : FIL.status === 'ingen' ? 'Ingen fil vald' : '';
function visaFil() {
  const s = $('.filst'); if (s) { s.hidden = FIL.status === 'stods-ej'; if (!s.firstChild) s.innerHTML = SPARIKON; s.setAttribute('aria-label', filText()); s.className = `filst f-${FIL.status}`; s.dataset[FIL.status === 'behorighet' ? 'filfortsatt' : 'filval'] = ''; delete s.dataset[FIL.status === 'behorighet' ? 'filval' : 'filfortsatt']; s.title = filText() + (FIL.h ? `: ${FIL.h.name}` : '. Klicka för att välja en fil att spara till.'); }
  const p = $('.filpanel'); if (p) p.outerHTML = filPanel();
}
async function filSpara() {
  if (!FIL.h || FIL.status === 'behorighet' || S.ovning) return; /* övningen ska inte skriva över säkerhetskopian */ if (FIL.upptagen) { FIL.igen = true; return; } FIL.upptagen = true;
  try {
    if ((await FIL.h.queryPermission({ mode: 'readwrite' })) !== 'granted') { FIL.status = 'behorighet'; return; }
    const w = await FIL.h.createWritable(); await w.write(JSON.stringify(S, null, 1)); await w.close(); FIL.tid = Date.now(); FIL.status = 'ok';
  } catch (x) { console.error(x); FIL.status = 'fel'; }
  finally { FIL.upptagen = false; visaFil(); if (FIL.igen) { FIL.igen = false; filSpara(); } }
}
async function valjFil() {
  if (!FILSTOD) return toast('Sparning till fil fungerar i Chrome och Edge.');
  try { FIL.h = await showSaveFilePicker({ suggestedName: `sambandscentral-${(S.inst.namn || 'festival').toLowerCase().replace(/[^a-z0-9åäö]+/g, '-')}.json`, types: [{ description: 'Sambandscentral', accept: { 'application/json': ['.json'] } }] }); }
  catch { return; }
  FIL.status = 'ok'; await idb(s => s.put(FIL.h, 'fil')).catch(() => { }); await filSpara(); if (FIL.status === 'ok') toast(`Allt sparas nu också i ${FIL.h.name}.`);
}
async function fortsattFil() { if (!FIL.h) return valjFil(); try { if ((await FIL.h.requestPermission({ mode: 'readwrite' })) === 'granted') { FIL.status = 'ok'; await filSpara(); } } catch { FIL.status = 'fel'; } visaFil(); }
async function slutaFil() { FIL.h = null; FIL.status = 'ingen'; await idb(s => s.delete('fil')).catch(() => { }); visaFil(); toast('Sparningen till fil är avstängd.'); }
async function startaFil() {
  if (!FILSTOD) return visaFil();
  try { const h = await idb(s => s.get('fil')); if (h) { FIL.h = h; FIL.status = (await h.queryPermission({ mode: 'readwrite' })) === 'granted' ? 'ok' : 'behorighet'; if (FIL.status === 'ok') await filSpara(); } } catch { }
  visaFil();
}
const filPanel = () => `<div class="filpanel">${FIL.status === 'stods-ej' ? '<p>Sparning till fil fungerar i Chrome och Edge. Öppna sidan där, eller spara en kopia till fil med knappen nedan.</p>' : FIL.h ? `<p>Allt sparas automatiskt i <b>${esc(FIL.h.name)}</b>. ${FIL.status === 'ok' && FIL.tid ? `Senast ${kl(FIL.tid)}.` : FIL.status === 'behorighet' ? 'Webbläsaren behöver ditt godkännande igen efter omstart.' : FIL.status === 'fel' ? 'Senaste försöket misslyckades.' : ''}</p><p class="lagg">${FIL.status === 'behorighet' ? '<button class="btn pri" data-filfortsatt>Fortsätt spara till filen</button> ' : ''}<button class="btn" data-filval>Byt fil</button> <button class="btn" data-filslut>Sluta spara till fil</button></p>` : `<p>Välj en fil, gärna i en mapp som säkerhetskopieras, till exempel OneDrive eller en nätverksdisk. Varje ändring sparas sedan i filen. Om datorn går sönder läser du in filen på en annan dator under Spara och läsa in.</p><p class="lagg"><button class="btn pri" data-filval>Välj fil</button></p>`}</div>`;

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
const driftBlock = () => block('Drift', '', `${instPanel()}<h3>Sparning till fil</h3>${filPanel()}<h3>Skydd</h3><ul class="skydd"><li>${SKYDD.bestandig ? 'Webbläsaren rensar inte uppgifterna automatiskt.' : 'Webbläsaren kan rensa uppgifterna om disken blir full. Installera appen eller spara till fil, så minskar risken.'}</li><li>${'wakeLock' in navigator ? (S.inst.somna ? 'Skärmen får somna enligt datorns inställningar.' : 'Skärmen hålls vaken så länge verktyget är öppet.') : 'Webbläsaren kan inte hålla skärmen vaken. Ändra datorns energiinställningar.'}</li></ul><label class="ochk"><input type="checkbox" data-somna ${S.inst.somna ? '' : 'checked'}> Håll skärmen vaken</label>`);
document.addEventListener('change', e => { if (!('somna' in (e.target.dataset || {}))) return; S.inst.somna = !e.target.checked; spara(); if (S.inst.somna) slappSkarm(); else hallVaken(); rita(); });

setTimeout(() => { skyddaLagring().then(() => { if (vag()[0] === 'installningar') rita(); }); startaFil(); hallVaken(); }, 0);
