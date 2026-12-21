/* ---------- Sambandsplan ----------
   Vem som ligger på vilken talgrupp och vem som hör vem. Varje roll har tg = { talgruppens id: 't' talar och lyssnar, 'l' lyssnar bara }.
   Talgrupperna döps i verktyget och sparas bara på datorn. Här i koden finns bara neutrala namn. */
const nyaTalgrupper = () => [1, 2, 3, 4, 5].map(i => ({ id: 'tg' + i, namn: `Talgrupp ${i}`, syfte: '' }));
const TGFARG = ['#00265a', '#1b5299', '#4f8fc4', '#7a5c9e', '#3d8a86', '#8a6d3b', '#6b7a90', '#a0527a'];
/* Städar sparade uppgifter. Talgrupper som tidigare var inskrivna som text på rollerna blir riktiga talgrupper. */
function stadaSamband(s) {
  const fanns = Array.isArray(s.talgrupper), sedda = new Set();
  s.talgrupper = (fanns ? s.talgrupper : []).filter(g => g && typeof g === 'object').map(g => ({ id: arId(g.id) ? g.id : id(), namn: String(g.namn || 'Talgrupp').slice(0, 30), syfte: String(g.syfte || '').slice(0, 40) })).filter(g => !sedda.has(g.id) && sedda.add(g.id));
  s.org.forEach(n => {
    const gammal = !n.tg || typeof n.tg !== 'object'; n.tfnNas = !!n.tfnNas;
    if (gammal) { n.tg = {}; String(n.kanal || '').split(/[,;/]/).map(x => x.trim()).filter(Boolean).forEach(namn => { let g = s.talgrupper.find(x => x.namn.toLowerCase() === namn.toLowerCase()); if (!g) s.talgrupper.push(g = { id: id(), namn: namn.slice(0, 30), syfte: '' }); n.tg[g.id] = 't'; }); }
  });
  if (!fanns && !s.talgrupper.length) s.talgrupper = nyaTalgrupper();
  s.org.forEach(n => { n.tg = Object.fromEntries(Object.entries(n.tg).filter(([k, v]) => ['t', 'l'].includes(v) && s.talgrupper.some(g => g.id === k))); });
  synkKanal(s);
}
/* Texten som visas i trädet, listan, rutinerna och på översikten kommer från planen */
const synkKanal = s => s.org.forEach(n => { n.kanal = s.talgrupper.filter(g => n.tg[g.id] === 't').map(g => g.namn).join(', '); });
const kanKort = n => { const l = S.talgrupper.filter(g => n.tg[g.id] === 't'); return l.length > 1 ? `${l[0].namn} +${l.length - 1}` : l[0]?.namn || ''; };
const sbSpara = () => { synkKanal(S); spara(); };

/* Vem hör vem. y hörs av x om de har en gemensam talgrupp där y talar. */
const sbHor = (x, y) => S.talgrupper.some(g => x.tg[g.id] && y.tg[g.id] === 't');
const sbBada = (x, y) => sbHor(x, y) && sbHor(y, x);
const sbCentral = n => namnFor(n).includes('operatör');
/* Kortaste vägen mellan två roller som kan tala med varandra i varje led. Sambandscentralen väljs först om flera är lika korta. */
function sbVag(x, y) {
  const fran = new Map([[x, null]]), ko = [x], alla = [...S.org].sort((a, b) => sbCentral(b) - sbCentral(a));
  while (ko.length) { const a = ko.shift(); for (const b of alla) if (!fran.has(b) && sbBada(a, b)) { fran.set(b, a); if (b === y) { const v = []; let c = a; while (c && c !== x) { v.unshift(c); c = fran.get(c); } return v; } ko.push(b); } }
  return null;
}
let sbVald = '';
const sbRader = () => { const l = [], sett = new Set(), ga_ = n => { if (sett.has(n.id)) return; sett.add(n.id); l.push(n); barnTill(n.id).forEach(ga_); }; [...rotter(), ...friRoller()].forEach(ga_); S.org.forEach(ga_);
  const c = l.filter(n => sbCentral(n)), e = l.filter(ext); return { egna: [...c, ...l.filter(n => !ext(n) && !sbCentral(n))], externa: e.filter(n => !barnTill(n.id).length) }; };
const harTg = n => Object.keys(n.tg).length > 0;
const lista_ = (l, max = 4) => l.slice(0, max).map(n => `<a href="#org/${n.id}">${esc(n.roll)}</a>`).join(', ') + (l.length > max ? ` och ${l.length - max} till` : '');
function sbLage({ egna, externa }) {
  const v = orgRoll(sbVald), antal = (n, ett, fl) => `${n} ${n === 1 ? ett : fl}`;
  if (v) {
    const alla = [...egna, ...externa].filter(n => n !== v), hor = alla.filter(n => sbHor(v, n)), hors = alla.filter(n => sbHor(n, v));
    return `<div class="sblage"><b>${esc(v.roll)}</b><span>${harTg(v) ? `Hör ${antal(hor.length, 'roll', 'roller')} direkt. Hörs av ${antal(hors.length, 'roll', 'roller')}.` : v.tfnNas ? `Nås på telefon${v.tel ? ' ' + esc(v.tel) : ', men numret saknas'}.` : 'Har ingen talgrupp.'}</span><span class="sbkn"><a class="btn liten" href="#org/${v.id}">Ändra rollen</a> <button class="btn liten" data-sbvalj="">Visa hela planen</button></span></div>`;
  }
  if (!S.org.some(harTg)) return '<div class="sblage"><b>Börja med talgrupperna</b><span>Klicka på en talgrupps namn för att döpa den. Klicka sedan i rutorna för att lägga in rollerna.</span></div>';
  const utan = [...egna, ...externa].filter(n => !harTg(n) && !n.tfnNas), nr = [...egna, ...externa].filter(n => !harTg(n) && n.tfnNas && !n.tel), c = egna.filter(sbCentral), anv = S.talgrupper.filter(g => S.org.some(n => n.tg[g.id])), tysta = c.length ? anv.filter(g => !c.some(n => n.tg[g.id])) : [], ensam = anv.filter(g => S.org.filter(n => n.tg[g.id]).length === 1 || !S.org.some(n => n.tg[g.id] === 't'));
  const r = []; if (utan.length) r.push(`<b>${antal(utan.length, 'roll saknar', 'roller saknar')} kontaktväg:</b> ${lista_(utan)}`);
  if (nr.length) r.push(`<b>Telefonnummer saknas:</b> ${lista_(nr)}`);
  if (tysta.length) r.push(`<b>Sambandscentralen hör inte:</b> ${tysta.map(g => esc(g.namn)).join(', ')}`);
  if (ensam.length) r.push(`<b>Ingen att prata med på:</b> ${ensam.map(g => esc(g.namn)).join(', ')}`);
  return r.length ? `<div class="sblage obs"><ul>${r.map(x => `<li>${x}</li>`).join('')}</ul></div>` : '<div class="sblage"><b>Planen är komplett</b><span>Alla roller har en kontaktväg och sambandscentralen hör alla talgrupper som används.</span></div>';
}
function sbStatus(n) {
  const v = orgRoll(sbVald);
  if (v && v !== n) {
    const a = sbHor(v, n), b = sbHor(n, v); if (a && b) return ['sd', 'Hör varandra']; if (a) return ['sd', 'Hörs, men hör inte'];
    const vg = sbVag(v, n), via = vg?.length ? `Via ${vg.map(x => esc(x.roll)).join(', ')}` : '';
    if (b) return ['sd', `Hör, men kan inte svara${via ? `. ${via}` : ''}`]; if (via) return ['sn', via]; return ['sn', n.tfnNas || v.tfnNas ? 'Telefon' : 'Ingen kontakt'];
  }
  if (v) return ['sv', ''];
  if (!harTg(n)) return ['', `<button class="sbtfn ${n.tfnNas ? (n.tel ? 'ok' : 'obs') : ''}" data-sbtfn="${n.id}" title="${n.tfnNas ? 'Klicka för att ta bort' : 'Klicka om rollen nås på telefon'}">${n.tfnNas ? (n.tel ? `Telefon <span class="nw">${esc(n.tel)}</span>` : 'Telefon, nummer saknas') : 'Nås på telefon?'}</button>`];
  const k = Object.keys(n.tg).length; return ['', k > 1 ? `Knyter ihop ${k}` : ''];
}
function orgSamband() {
  const R = sbRader(), G = S.talgrupper; if (sbVald && !orgRoll(sbVald)) sbVald = '';
  const rad = n => { const [kl_, t] = sbStatus(n), har = G.map(g => !!n.tg[g.id]), f = har.indexOf(true), l = har.lastIndexOf(true);
    return `<tr class="${kl_} ${oSok ? (traff(n) ? 'straff' : 'sn') : ''}"><th scope="row"><button data-sbvalj="${n.id}" aria-pressed="${n.id === sbVald}">${esc(n.roll || 'Ny roll')}${n.namn ? `<small>${esc(n.namn)}</small>` : ''}</button></th>${G.map((g, i) => { const v = n.tg[g.id] || ''; return `<td class="${i > f && i <= l ? 'lv' : ''} ${i >= f && i < l ? 'lh' : ''}" style="--tg:${TGFARG[i % TGFARG.length]}"><button data-sbcell="${n.id}|${g.id}" aria-label="${esc(n.roll)}, ${esc(g.namn)}: ${v === 't' ? 'talar och lyssnar' : v === 'l' ? 'lyssnar bara' : 'inte med'}"><i class="${v}"></i></button></td>`; }).join('')}<td class="sbst">${t}</td></tr>`; };
  return `${sbLage(R)}<p class="sbtitel">Sambandsplan, ${esc(S.inst.namn)}, ${dagTxt(Date.now())}</p><div class="sbram"><table class="sbt ${G.length > 6 ? 'fler' : ''} ${G.length > (form === 'bred' ? 12 : 6) ? 'tatt' : ''}" style="--kol:${G.length}"><colgroup><col class="sbk1">${G.map(() => '<col>').join('')}<col class="sbk2"></colgroup><thead><tr><th></th>${G.map((g, i) => { const k = S.org.filter(n => n.tg[g.id]).length; return `<th style="--tg:${TGFARG[i % TGFARG.length]}"><button data-sbtg="${g.id}" title="Ändra talgruppen"><b>${esc(g.namn)}</b>${g.syfte ? `<small>${esc(g.syfte)}</small>` : ''}<em>${k ? `${k} ${k === 1 ? 'roll' : 'roller'}` : 'tom'}</em></button></th>`; }).join('')}<th class="sbplus"><button data-sbny><b>+ Ny talgrupp</b></button></th></tr></thead>
  <tbody>${R.egna.map(rad).join('')}</tbody>${R.externa.length ? `<tbody class="sbext"><tr><th colspan="${G.length + 2}">Samverkan</th></tr>${R.externa.map(rad).join('')}</tbody>` : ''}</table></div>
  <p class="sbforkl"><span style="--tg:var(--navy)"><i class="t"></i> Talar och lyssnar</span><span style="--tg:var(--navy)"><i class="l"></i> Lyssnar bara</span><span class="sbhj">Klicka i en ruta för att ändra. Klicka på en roll för att se vem den hör.</span></p>`;
}
/* Talgrupperna i panelen för en roll */
const sbPanel = n => `<fieldset class="sbpanel"><legend>Talgrupper</legend>${S.talgrupper.map(g => { const v = n.tg[g.id] || ''; return `<label><span>${esc(g.namn)}</span><select data-o="tg" data-tgid="${g.id}">${opt({ '': 'Inte med', t: 'Talar och lyssnar', l: 'Lyssnar bara' }, v)}</select></label>`; }).join('') || ''}<button class="btn liten" data-sbny>+ Ny talgrupp</button><label class="ochk"><input type="checkbox" data-o="tfnNas" ${n.tfnNas ? 'checked' : ''}> Nås på telefon</label></fieldset>`;

function tgDialog(gid, ny_) {
  const g = S.talgrupper.find(x => x.id === gid); if (!g) return; const i = S.talgrupper.indexOf(g), d = document.createElement('dialog'); d.className = 'dlg';
  d.innerHTML = `<div><h2>${ny_ ? 'Ny talgrupp' : 'Ändra talgruppen'}</h2><label>Namn<input id="tgnamn" value="${esc(g.namn)}" maxlength="30" autocomplete="off"></label><label>Används till<input id="tgsyfte" value="${esc(g.syfte)}" maxlength="40" autocomplete="off" placeholder="Till exempel ordningsvakter"></label><p class="tips">Skriv bara namnet, inga tekniska uppgifter om radiosystemet. Det sparas på den här datorn och i er mapp för säkerhetskopior.</p><p class="lagg"><button class="btn pri" data-d="ok">Spara</button> ${ny_ ? '<button class="btn" data-d="till">Spara och lägg till en till</button> ' : ''}${i > 0 && !ny_ ? '<button class="btn" data-d="v">Flytta till vänster</button> ' : ''}${i < S.talgrupper.length - 1 && !ny_ ? '<button class="btn" data-d="h">Flytta till höger</button> ' : ''}${ny_ ? '<button class="btn" data-d="">Avbryt</button>' : '<button class="btn" data-d="bort">Ta bort</button>'}</p></div>`;
  document.body.append(d); d.onkeydown = e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); d.close('ok'); } }; d.onclick = e => { const b = e.target.closest('[data-d]'); if (b) d.close(b.dataset.d); };
  d.onclose = () => { const v = d.returnValue, namn = $('#tgnamn', d).value.trim(), syfte = $('#tgsyfte', d).value.trim(); d.remove(); if (!v) { if (ny_) { S.talgrupper = S.talgrupper.filter(x => x !== g); sbSpara(); rita(); } return; }
    if (v === 'bort') { const u = angerbart(`${g.namn} är borttagen.`, 'talgrupper', 'org'); S.talgrupper = S.talgrupper.filter(x => x !== g); S.org.forEach(n => { delete n.tg[g.id]; }); sbSpara(); rita(); return u(); }
    if (namn && S.talgrupper.some(x => x !== g && x.namn.toLowerCase() === namn.toLowerCase())) toast('Det finns redan en talgrupp med det namnet.'); else if (namn) g.namn = namn; g.syfte = syfte;
    if (v === 'v' || v === 'h') { S.talgrupper.splice(i, 1); S.talgrupper.splice(i + (v === 'h' ? 1 : -1), 0, g); } sbSpara(); rita(); if (v === 'till') sbKlick({ sbny: '' }); };
  d.showModal(); $('#tgnamn', d).select();
}
function sbKlick(d) {
  if ('sbcell' in d) { const [r, g] = d.sbcell.split('|'), n = orgRoll(r); if (n) { const v = { '': 't', t: 'l', l: '' }[n.tg[g] || '']; if (v) n.tg[g] = v; else delete n.tg[g]; sbSpara(); rita(); } return true; }
  if ('sbvalj' in d) { sbVald = d.sbvalj === sbVald ? '' : d.sbvalj; rita(); return true; }
  if ('sbtfn' in d) { const n = orgRoll(d.sbtfn); if (n) { n.tfnNas = !n.tfnNas; spara(); rita(); } return true; }
  if ('sbtg' in d) { tgDialog(d.sbtg); return true; }
  if ('sbny' in d) { let i = S.talgrupper.length + 1; while (S.talgrupper.some(g => g.namn === `Talgrupp ${i}`)) i++; const g = { id: id(), namn: `Talgrupp ${i}`, syfte: '' }; S.talgrupper.push(g); sbSpara(); rita(); const r = $('.sbram'); if (r) r.scrollLeft = r.scrollWidth; tgDialog(g.id, true); return true; }
  return false;
}
const sbBlad = () => { const { egna, externa } = sbRader(); return [{ namn: 'Sambandsplan', rader: [['Roll', 'Namn', 'Telefon', 'Nås på telefon', ...S.talgrupper.map(g => g.namn)], ...[...egna, ...externa].map(n => [n.roll, n.namn, n.tel, n.tfnNas ? 'Ja' : '', ...S.talgrupper.map(g => ({ t: 'Talar och lyssnar', l: 'Lyssnar' })[n.tg[g.id]] || '')])], bredd: [32, 24, 16, 14, ...S.talgrupper.map(() => 18)] }, { namn: 'Talgrupper', rader: [['Talgrupp', 'Används till', 'Antal roller'], ...S.talgrupper.map(g => [g.namn, g.syfte, S.org.filter(n => n.tg[g.id]).length])], bredd: [22, 34, 12] }]; };
