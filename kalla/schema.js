/* ---------- Schema: artistprogram och att göra, en dag i taget ----------
   Ett evenemangsdygn räknas från 06.00, så att en spelning 00.30 hör till kvällen innan.
   Raderna visas som lista. Ett klick fäller ut raden så att den går att ändra. */
const DAGBRYT = 6;
let sch = { dag: '', oppen: '', kaskad: true };
const dagAv = t => lok(t - DAGBRYT * TIM).slice(0, 10);
const dagStart = d => new Date(`${d}T00:00`).getTime();
const vidKl = (d, m) => { const x = new Date(`${d}T00:00`); x.setMinutes(m + (m < DAGBRYT * 60 ? 1440 : 0)); return x.getTime(); };
const minAv = t => { const d = new Date(t); return d.getHours() * 60 + d.getMinutes(); };
/* Godtar 20, 2000, 20.00, 20:00 och 9.30 */
const tolkKl = s => { const m = String(s ?? '').trim().match(/^(\d{1,2})(?:[.:,]?(\d{2}))?$/); if (!m || +m[1] > 24 || +(m[2] || 0) > 59) return null; return (+m[1] % 24) * 60 + +(m[2] || 0); };
const dagNamn = d => { const t = dagTxt(dagStart(d)).replace(/\.$/, ''); return t[0].toUpperCase() + t.slice(1); };
const ST = { spel: { a: 'a', e: 'e', namn: 'artist' }, hall: { a: 'tid', e: 'slut', namn: 'namn' } };

function schDagar() {
  const s = new Set();
  if (S.inst.start) { const st = new Date(`${S.inst.start}T00:00`); for (let i = 0; i < Math.max(1, Math.min(14, +S.inst.dagar || 1)); i++) { const d = new Date(st); d.setDate(d.getDate() + i); s.add(lok(d).slice(0, 10)); } }
  for (const g of S.spel) if (ms(g.a)) s.add(dagAv(ms(g.a)));
  for (const h of S.hall) if (ms(h.tid)) s.add(dagAv(ms(h.tid)));
  if (!s.size) s.add(dagAv(Date.now()));
  return [...s].sort();
}
const valdDag = l => l.includes(sch.dag) ? sch.dag : l.includes(dagAv(Date.now())) ? dagAv(Date.now()) : l[0];
const paDag = (t, d) => isNaN(t) || dagAv(t) === d;
const tidTxt = (a, e) => isNaN(a) ? 'Ingen tid' : kl(a) + (e ? '–' + kl(e) : '');

/* Förslag på nästa starttid på en scen: 30 minuter efter den senaste spelningen den dagen */
function forslag(sc, d) {
  const e = S.spel.filter(g => g.sc === sc && paDag(ms(g.a), d) && ms(g.e)).map(g => ms(g.e));
  return e.length ? kl(Math.max(...e) + 30 * MIN) + ' ' : '';
}

function schSpelRad(g, nu) {
  const a = ms(g.a), e = ms(g.e), o = sch.oppen === g.id, pagar = a <= nu && nu < e, forbi = e < nu;
  return `<li id="${esc(g.id)}" class="schrad ${pagar ? 'snu' : ''} ${forbi ? 'sforbi' : ''} ${o ? 'soppen' : ''}" data-sid="${esc(g.id)}" data-st="spel">
  <button class="schhuvud" data-sch="oppna" aria-expanded="${o}"><span class="stid">${tidTxt(a, e)}</span><i class="prick ${g.klass || 'ej'}" title="${KLASS[g.klass || '']}"></i><b>${esc(g.artist) || '<i class="saknas">Namn saknas</i>'}</b><span class="santal">${pagar ? '<em class="pagar">Pågår</em> ' : ''}${num(g.antal) ? 'ca ' + tal(num(g.antal)) : ''}</span></button>${o ? schSpelForm(g) : ''}</li>`;
}
function dagVal(id, d) { const l = schDagar(); return `<select id="f-${id}-dag" data-sf="dag">${l.map(x => `<option value="${x}" ${x === d ? 'selected' : ''}>${esc(dagNamn(x))}</option>`).join('')}</select>`; }
function schSpelForm(g) {
  const i = esc(g.id), a = ms(g.a), e = ms(g.e);
  return `<div class="schform"><div class="rutn">
  <label class="b3">Artist<input id="f-${i}-artist" data-sf="artist" value="${esc(g.artist)}" autocomplete="off"></label>
  <label class="b3">Scen<select id="f-${i}-sc" data-sf="sc">${opt({ ...(S.scener.some(s => s.id === g.sc) ? {} : { '': 'Välj scen' }), ...Object.fromEntries(S.scener.map(s => [s.id, s.namn])) }, g.sc)}</select></label>
  <label class="b1">Börjar<input id="f-${i}-a" data-sf="a" inputmode="decimal" value="${isNaN(a) ? '' : kl(a)}" placeholder="20.00"></label>
  <label class="b1">Slutar<input id="f-${i}-e" data-sf="e" inputmode="decimal" value="${isNaN(e) ? '' : kl(e)}" placeholder="21.00"></label>
  <label class="b2">Dag${dagVal(i, isNaN(a) ? sch.dag : dagAv(a))}</label>
  <label class="b2">Väntad publik<input id="f-${i}-antal" data-sf="antal" type="number" min="0" step="100" value="${esc(g.antal)}"></label></div>
  <div class="schrad2"><span class="etik">Artistanalys</span><span class="klassval">${['gron', 'gul', 'org', 'rod', ''].map(k => `<button class="kv ${k || 'ej'}" data-sch="klass" data-v="${k}" aria-pressed="${(g.klass || '') === k}">${KLASS[k]}</button>`).join('')}</span></div>
  <div class="schrad2"><span class="etik">Försenad</span><button class="btn liten" data-sch="skjut" data-v="5">+5 min</button><button class="btn liten" data-sch="skjut" data-v="15">+15 min</button><label class="ochk"><input type="checkbox" data-sf="kaskad" ${sch.kaskad ? 'checked' : ''}> Skjut även senare spelningar på samma scen</label></div>
  <p class="schknappar"><button class="btn pri" data-sch="stang">Klar</button><button class="btn" data-sch="bort">Ta bort spelningen</button></p></div>`;
}

function schHallRad(h, nu) {
  const t = ms(h.tid), sl = ms(h.slut), o = sch.oppen === h.id, sen = !h.klar && t < nu - MIN;
  return `<li id="${esc(h.id)}" class="schrad shp ${h.klar ? 'sklar' : ''} ${sen ? 'ssen' : ''} ${o ? 'soppen' : ''}" data-sid="${esc(h.id)}" data-st="hall">
  <button class="schhuvud" data-sch="oppna" aria-expanded="${o}"><span class="stid">${tidTxt(t, sl)}</span><span class="stext"><b>${esc(h.namn) || '<i class="saknas">Text saknas</i>'}</b>${h.info ? `<small>${esc(h.info)}</small>` : ''}</span><span class="sansv">${esc(h.ansv)}</span></button>
  <span class="schsnabb">${h.klar ? `<span class="klart">Klart ${kl(ms(h.klar))}</span> <button class="btn liten" data-sch="ater">Ångra</button>` : `<button class="btn liten" data-sch="klar">Klart</button>`}</span>${o ? schHallForm(h) : ''}</li>`;
}
function schHallForm(h) {
  const i = esc(h.id), t = ms(h.tid), sl = ms(h.slut);
  return `<div class="schform"><div class="rutn">
  <label class="b4">Vad ska göras<input id="f-${i}-namn" data-sf="namn" value="${esc(h.namn)}" autocomplete="off"></label>
  <label class="b2">Ansvarig<input id="f-${i}-ansv" data-sf="ansv" value="${esc(h.ansv)}" autocomplete="off"></label>
  <label class="b1">När<input id="f-${i}-tid" data-sf="tid" inputmode="decimal" value="${isNaN(t) ? '' : kl(t)}" placeholder="21.00"></label>
  <label class="b1">Till<input id="f-${i}-slut" data-sf="slut" inputmode="decimal" value="${isNaN(sl) ? '' : kl(sl)}" placeholder="Valfritt"></label>
  <label class="b2">Dag${dagVal(i, isNaN(t) ? sch.dag : dagAv(t))}</label>
  <label class="b2">Påminn, minuter före<input id="f-${i}-pam" data-sf="pam" type="number" min="0" value="${esc(h.pam ?? '')}" placeholder="${esc(S.inst.hallpam)} (standard)"></label>
  <label class="b6">Övrig information<input id="f-${i}-info" data-sf="info" value="${esc(h.info)}" autocomplete="off"></label></div>
  <p class="schknappar"><button class="btn pri" data-sch="stang">Klar</button><button class="btn" data-sch="skjut" data-v="15">Skjut upp 15 min</button><button class="btn" data-sch="bort">Ta bort hållpunkten</button></p></div>`;
}

function vSchema(i) {
  /* En länk från översikten öppnar rätt dag och rad, men bara första gången sidan visas */
  if (i && i !== 'hall' && forra !== rutt) { const x = S.spel.find(q => q.id === i) || S.hall.find(q => q.id === i); if (x && ms(x.a || x.tid)) { sch.dag = dagAv(ms(x.a || x.tid)); sch.oppen = x.id; } }
  const dagar = schDagar(), d = valdDag(dagar), nu = Date.now(); sch.dag = d;
  const spel = S.spel.filter(g => paDag(ms(g.a), d)).sort((p, q) => (ms(p.a) || 0) - (ms(q.a) || 0));
  const hall = S.hall.filter(h => paDag(ms(h.tid), d)).sort((p, q) => (ms(p.tid) || 0) - (ms(q.tid) || 0));
  const antal = x => [S.spel.filter(g => !isNaN(ms(g.a)) && dagAv(ms(g.a)) === x).length, S.hall.filter(h => !isNaN(ms(h.tid)) && dagAv(ms(h.tid)) === x).length];
  const flikar = `<div class="dagflik">${dagar.map(x => { const [s, h] = antal(x); return `<button data-sch="dag" data-v="${x}" aria-pressed="${x === d}">${esc(dagNamn(x))}<small>${s} ${s === 1 ? 'spelning' : 'spelningar'} · ${h} att göra</small></button>`; }).join('')}</div>`;
  const scener = [...S.scener, ...(spel.some(g => !S.scener.some(s => s.id === g.sc)) ? [{ id: '', namn: 'Utan scen' }] : [])];
  const prog = !S.scener.length
    ? `<div class="schtom"><p>Lägg in evenemangets scener först. De går att ändra under Inställningar.</p><div class="snabb"><input id="nyscen" data-snabb="scen" placeholder="Scenens namn, till exempel Huvudscenen" autocomplete="off"><button class="btn pri" data-sch="snabb" data-v="scen">Lägg till scen</button></div></div>${spel.length ? `<ul class="schlista">${spel.map(g => schSpelRad(g, nu)).join('')}</ul>` : ''}`
    : scener.map(s => { const l = spel.filter(g => s.id ? g.sc === s.id : !S.scener.some(x => x.id === g.sc)); return `<section class="schscen"><h3>${esc(s.namn)}<small>${l.length ? `${l.length} ${l.length === 1 ? 'spelning' : 'spelningar'}` : 'Inga spelningar'}</small></h3><ul class="schlista">${l.map(g => schSpelRad(g, nu)).join('')}</ul>${s.id ? `<div class="snabb"><input id="snabb-${esc(s.id)}" data-snabb="${esc(s.id)}" placeholder="Lägg till på ${esc(s.namn)}, till exempel 21.45 Artistnamn" aria-label="Ny spelning på ${esc(s.namn)}: klockslag och artist" autocomplete="off"><button class="btn" data-sch="snabb" data-v="${esc(s.id)}">Lägg till</button></div>` : ''}</section>`; }).join('');
  const att = `<ul class="schlista">${hall.map(h => schHallRad(h, nu)).join('') || '<li class="schinget">Inget att göra den här dagen.</li>'}</ul><div class="snabb"><input id="snabb-hall" data-snabb="hall" placeholder="Klockslag och vad som ska göras, till exempel 21.00 Kontrollera utryckningsvägar" aria-label="Ny hållpunkt: klockslag och vad som ska göras" autocomplete="off"><input id="snabb-ansv" class="ansvin" data-snabb="hall" placeholder="Ansvarig" aria-label="Ansvarig" autocomplete="off"><button class="btn" data-sch="snabb" data-v="hall">Lägg till</button></div>`;
  const scrad = S.scener.length ? `<p class="schscener">Scener: ${S.scener.map(s => `<b>${esc(s.namn)}</b>`).join(', ')} <a href="#installningar/evenemanget">Ändra under Inställningar</a></p>` : '';
  return `<div class="inre schema"><header class="topp2"><h1>Schema</h1>${runLast ? '' : runKnapp()}</header>${runsheetBlock()}${flikar}${scrad}
  ${block('Artistprogram', `Klicka på en spelning för att ändra den. Färgen visar artistanalysen: ${['gron', 'gul', 'org', 'rod', ''].map(k => `<span class="fkl ${k || 'ej'}">${KLASS[k]}</span>`).join(' ')}`, prog)}
  ${block('Att göra', 'Hållpunkter för sådant som ska utföras. De ligger kvar på översikten tills någon bockar av dem.', att, 'hall')}</div>`;
}

/* Ritar om först när ett klick är klart. Annars tappar webbläsaren klicket när knappen byts ut. */
function schRita(fokus) { if (nere) return setTimeout(() => schRita(fokus), 40); rita(); if (fokus) $('#' + CSS.escape(fokus))?.focus(); }
const schRad = el => { const r = el?.closest?.('[data-sid]'); return r ? { typ: r.dataset.st, r: S[r.dataset.st]?.find(x => x.id === r.dataset.sid) } : {}; };

function skjut(typ, r, m) {
  const f = ST[typ], fore = ms(r[f.a]), flytt = [r];
  if (typ === 'spel' && sch.kaskad) flytt.push(...S.spel.filter(g => g !== r && g.sc === r.sc && ms(g.a) >= fore));
  const u = angerbart(flytt.length > 1 ? `${flytt.length} spelningar flyttade ${m} min.` : `Flyttad ${m} min.`, typ);
  for (const x of flytt) for (const k of [f.a, f.e]) if (ms(x[k])) x[k] = lok(ms(x[k]) + m * MIN);
  spara(); rita(); krock(typ, r); if (typ !== 'spel' || !$('.toast')) u();
}

function snabb(v) {
  if (v === 'scen') { const t = $('#nyscen'), n = t.value.trim(); if (!n) return t.focus(); S.scener.push({ id: id(), namn: n }); spara(); rita(); return $('#nyscen')?.focus(); }
  const inp = $(v === 'hall' ? '#snabb-hall' : '#snabb-' + CSS.escape(v)), m = inp.value.trim().match(/^(\S+?)(?:\s*[-–]\s*(\S+))?\s+(.+)$/), a = m && tolkKl(m[1]), e = m?.[2] ? tolkKl(m[2]) : null;
  if (!inp.value.trim()) return inp.focus();
  if (a == null || (m[2] && e == null)) { toast('Börja med klockslaget, till exempel 21.45 och sedan texten.'); return inp.focus(); }
  const t = vidKl(sch.dag, a); let slut = e == null ? null : vidKl(sch.dag, e); if (slut != null && slut <= t) slut += 864e5;
  if (v === 'hall') {
    const ansv = $('#snabb-ansv').value.trim(); S.hall.push({ id: id(), namn: m[3].trim(), tid: lok(t), slut: slut ? lok(slut) : '', ansv, info: '', klar: '' });
    spara(); rita(); toast(`Lagt till ${kl(t)} ${m[3].trim()}.`); return $('#snabb-hall')?.focus();
  }
  const g = { id: id(), sc: v, artist: m[3].trim(), a: lok(t), e: lok(slut ?? t + TIM), klass: '', antal: '' }; S.spel.push(g);
  spara(); rita(); krock('spel', g); if (!$('.toast')) toast(`${g.artist} ${kl(t)}–${kl(ms(g.e))} är tillagd. Klicka på raden för att sätta artistanalys.`);
  const n = $('#snabb-' + CSS.escape(v)); if (n) { n.value = forslag(v, sch.dag); n.focus(); }
}

$('#sida').addEventListener('click', e => {
  const b = e.target.closest?.('[data-sch]'); if (!b || vag()[0] !== 'schema') return; const k = b.dataset.sch, v = b.dataset.v, { typ, r } = schRad(b);
  if (k === 'dag') { sch.dag = v; sch.oppen = ''; return rita(); }
  if (k === 'snabb') return snabb(v);
  if (!r) return;
  if (k === 'oppna') { const o = sch.oppen === r.id; sch.oppen = o ? '' : r.id; return schRita(o ? '' : `f-${r.id}-${ST[typ].namn}`); }
  if (k === 'stang') { sch.oppen = ''; rita(); return $(`#${CSS.escape(r.id)} .schhuvud`)?.focus(); }
  if (k === 'klass') { r.klass = v; spara(); return rita(); }
  if (k === 'skjut') return skjut(typ, r, +v);
  if (k === 'klar') { r.klar = iso(); spara(); return rita(); }
  if (k === 'ater') { r.klar = ''; spara(); return rita(); }
  if (k === 'bort') { const u = angerbart(`${typ === 'spel' ? 'Spelningen' : 'Hållpunkten'} är borttagen.`, typ); S[typ] = S[typ].filter(x => x !== r); sch.oppen = ''; spara(); rita(); return u(); }
});
$('#sida').addEventListener('focusin', e => { const t = e.target; if (t.dataset?.snabb && t.dataset.snabb !== 'hall' && t.dataset.snabb !== 'scen' && !t.value) t.value = forslag(t.dataset.snabb, sch.dag); });
$('#sida').addEventListener('keydown', e => {
  const t = e.target; if (e.key !== 'Enter' || vag()[0] !== 'schema') return;
  if (t.dataset?.snabb) { e.preventDefault(); return snabb(t.dataset.snabb); }
  if (t.dataset?.sf && t.tagName === 'INPUT' && t.type !== 'checkbox') { e.preventDefault(); t.blur(); const { r } = schRad(t); if (r) { sch.oppen = ''; rita(); $(`#${CSS.escape(r.id)} .schhuvud`)?.focus(); } }
});
$('#sida').addEventListener('keydown', e => { if (e.key !== 'Escape' || vag()[0] !== 'schema' || !sch.oppen) return; const i = sch.oppen; sch.oppen = ''; rita(); $(`#${CSS.escape(i)} .schhuvud`)?.focus(); });
$('#sida').addEventListener('change', e => {
  const t = e.target, f = t.dataset?.sf; if (!f || vag()[0] !== 'schema') return;
  if (f === 'kaskad') { sch.kaskad = t.checked; return; }
  const { typ, r } = schRad(t); if (!r) return; const st = ST[typ], fore = r[f];
  if (f === 'pam') { const v = parseInt(t.value, 10); r.pam = v >= 0 ? v : ''; t.value = r.pam; }
  else if (['artist', 'namn', 'ansv', 'info'].includes(f)) r[f] = t.value.trim();
  else if (f === 'sc' || f === 'antal') r[f] = t.value;
  else if (f === 'dag') { const a = ms(r[st.a]); if (isNaN(a)) r[st.a] = lok(vidKl(t.value, 20 * 60)); else { const ny = vidKl(t.value, minAv(a)), dt = ny - a; r[st.a] = lok(ny); if (ms(r[st.e])) r[st.e] = lok(ms(r[st.e]) + dt); } sch.dag = t.value; }
  else {
    const m = tolkKl(t.value), dag = isNaN(ms(r[st.a])) ? sch.dag : dagAv(ms(r[st.a]));
    if (m == null) { if (f === st.e && !t.value.trim() && typ === 'hall') r[f] = ''; else { toast('Skriv klockslaget som 20.00.'); t.value = ms(fore) ? kl(ms(fore)) : ''; return; } }
    else if (f === st.a) { const ny = vidKl(dag, m), dt = ny - ms(fore); r[f] = lok(ny); if (ms(r[st.e])) r[st.e] = isNaN(dt) ? (ms(r[st.e]) > ny ? r[st.e] : '') : lok(ms(r[st.e]) + dt); if (typ === 'spel' && !(ms(r.e) > ny)) r.e = lok(ny + TIM); } /* sluttiden följer med, så att längden behålls */
    else { let ny = vidKl(dag, m); if (ny <= ms(r[st.a])) ny += 864e5; if (ny - ms(r[st.a]) > 864e5) { toast('Sluttiden ligger före starttiden.'); t.value = ms(fore) ? kl(ms(fore)) : ''; return; } r[f] = lok(ny); }
  }
  spara(); if (['a', 'e', 'sc', 'dag'].includes(f)) krock(typ, r); schRita();
});
