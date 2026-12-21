/* ---------- Läs in runsheet från Excel ----------
   Filen läses bara i webbläsaren. Inget skickas någonstans och inget hamnar i koden. */
let runLast = null;
async function packaUpp(buf) {
  const b = new Uint8Array(buf), v = new DataView(buf), ut = {};
  let e = b.length - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('Filen är inte en Excel-fil.');
  let p = v.getUint32(e + 16, true); const n = v.getUint16(e + 10, true), dek = new TextDecoder();
  for (let i = 0; i < n; i++) {
    const metod = v.getUint16(p + 10, true), stor = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), kl_ = v.getUint16(p + 32, true), off = v.getUint32(p + 42, true);
    const namn = dek.decode(b.subarray(p + 46, p + 46 + nl)); p += 46 + nl + xl + kl_;
    if (!/^(xl\/workbook\.xml|xl\/_rels\/workbook\.xml\.rels|xl\/sharedStrings\.xml|xl\/worksheets\/[^/]+\.xml)$/.test(namn)) continue;
    const start = off + 30 + v.getUint16(off + 26, true) + v.getUint16(off + 28, true), data = b.subarray(start, start + stor);
    if (metod === 0) ut[namn] = dek.decode(data);
    else if (metod === 8) ut[namn] = await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
  }
  return ut;
}
const xmlDok = t => new DOMParser().parseFromString(t, 'application/xml');
async function lasXlsx(buf) {
  const f = await packaUpp(buf), wb = xmlDok(f['xl/workbook.xml'] || ''), rel = xmlDok(f['xl/_rels/workbook.xml.rels'] || '');
  const strangar = f['xl/sharedStrings.xml'] ? [...xmlDok(f['xl/sharedStrings.xml']).getElementsByTagName('si')].map(si => [...si.getElementsByTagName('t')].map(t => t.textContent).join('')) : [];
  const mal = Object.fromEntries([...rel.getElementsByTagName('Relationship')].map(r => [r.getAttribute('Id'), r.getAttribute('Target')]));
  return [...wb.getElementsByTagName('sheet')].map(s => {
    const rid = s.getAttribute('r:id') || [...s.attributes].find(a => /:id$/.test(a.name))?.value, vag = 'xl/' + String(mal[rid] || '').replace(/^\/?xl\//, '').replace(/^\//, '');
    const d = f[vag] ? xmlDok(f[vag]) : null, rader = [];
    if (d) for (const r of d.getElementsByTagName('row')) { const rad = []; for (const c of r.getElementsByTagName('c')) { const ref = c.getAttribute('r') || '', kol = [...ref.replace(/\d/g, '')].reduce((s, ch) => s * 26 + ch.charCodeAt(0) - 64, 0) - 1, t = c.getAttribute('t'), vv = c.getElementsByTagName('v')[0]?.textContent;
      rad[kol] = t === 's' ? strangar[+vv] ?? '' : t === 'inlineStr' ? [...c.getElementsByTagName('t')].map(x => x.textContent).join('') : t === 'str' || t === 'e' ? vv ?? '' : vv == null ? '' : +vv; } rader.push(rad); }
    return { namn: s.getAttribute('name'), rader };
  });
}
/* Klockslag kan vara Excel-tal (andel av dygnet) eller text som 03.00 */
const minuter = v => { if (typeof v === 'number') return Math.round((v % 1) * 1440) % 1440; const m = String(v ?? '').trim().match(/^(\d{1,2})[.:](\d{2})/); return m ? (+m[1] % 24) * 60 + +m[2] : null; };
const FORK = new Set(['TLC', 'OV', 'RK', 'FBG', 'SÄKC', 'VIP', 'MAP', 'TNR']);
const lugn = t => { const s = String(t ?? '').replace(/\s+/g, ' ').trim(), ord = s.split(' ').filter(w => /\p{L}/u.test(w)); if (ord.length < 2 || ord.some(w => w !== w.toUpperCase())) return s.split(' ').map(w => w.split(/([-/])/).map(p => p.length >= 4 && p === p.toUpperCase() && /\p{L}{4}/u.test(p) && !FORK.has(p) ? p[0] + p.slice(1).toLowerCase() : p).join('')).join(' ');
  const l = s.toLowerCase().split(' ').map(w => FORK.has(w.toUpperCase().replace(/[^\p{L}]/gu, '')) ? w.toUpperCase() : w).join(' '); return l[0].toUpperCase() + l.slice(1); };
const titel = t => t.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase());
const VECKODAG = { mandag: 1, måndag: 1, tisdag: 2, onsdag: 3, torsdag: 4, fredag: 5, lördag: 6, lordag: 6, söndag: 0, sondag: 0 };
function tolkaRunsheet(blad) {
  const spel = [], hall = [], dagar = [];
  for (const { namn, rader } of blad) {
    const hi = rader.findIndex(r => r?.some(c => /tid\s*fr[åa]n/i.test(String(c ?? '')))); if (hi < 0) continue;
    const kol = re => rader[hi].findIndex(c => re.test(String(c ?? '')));
    const kF = kol(/tid\s*fr[åa]n/i), kT = kol(/tid\s*till/i), kA = kol(/ansvarig/i), kH = kol(/h[äa]ndelse/i), kI = kol(/[öo]vrig/i);
    const rub = rader.slice(0, hi).flat().join(' '), dm = rub.match(/(?:TNR\s*)?(\d{2})(\d{2})(\d{2})\b/);
    let dag = dm ? new Date(2000 + +dm[1], +dm[2] - 1, +dm[3]) : null;
    if (!dag && S.inst.start) { const vd = VECKODAG[namn.trim().toLowerCase()], st = new Date(`${S.inst.start}T00:00`); if (vd != null) { dag = new Date(st); while (dag.getDay() !== vd) dag.setDate(dag.getDate() + 1); } }
    if (!dag || isNaN(dag)) continue;
    dagar.push(dag.getTime()); let sett12 = false;
    for (const r of rader.slice(hi + 1)) {
      const h = lugn(r?.[kH]), fr = minuter(r?.[kF]); if (!h || fr == null) continue;
      const etikett = r.slice(0, Math.max(0, kF)).filter(x => x !== '' && x != null).join(' ');
      if (fr >= 12 * 60) sett12 = true;
      const ad = new Date(dag); ad.setHours(0, fr + (sett12 && fr < 6 * 60 ? 1440 : 0), 0, 0); const a = ad.getTime();
      const ti = minuter(r?.[kT]); let e = null; if (ti != null) { const x = new Date(ad); x.setHours(0, 0, 0, 0); e = x.getTime() + ti * MIN; if (e <= a) e += 864e5; }
      const ansv = lugn(r?.[kA]), info = [lugn(r?.[kI]), etikett ? lugn(etikett) : ''].filter(Boolean).join('. ');
      const art = /^artist$/i.test(ansv.trim()) && h.match(/^(.+?)\s+börjar spela/i);
      if (art) { const k = /röd/i.test(h + info) ? 'rod' : /orange/i.test(h + info) ? 'org' : /gul/i.test(h + info) ? 'gul' : /grön/i.test(h + info) ? 'gron' : '';
        spel.push({ artist: titel(art[1].trim()), a: lok(a + 15 * MIN), e: e ? lok(e) : lok(a + 75 * MIN), klass: k, antal: '' }); }
      hall.push({ namn: h, tid: lok(a), slut: e ? lok(e) : '', ansv: art ? 'TLC' : ansv, info, klar: '' });
    }
  }
  return { spel, hall, dagar: [...new Set(dagar)].sort((a, b) => a - b) };
}
function runsheetBlock() {
  const r = runLast; if (!r) return `<p class="runrad"><button class="btn" data-runsheet>Läs in runsheet från Excel</button> <span class="tips">Artister hamnar i artistprogrammet och övriga rader under Att göra. Filen läses bara på den här datorn.</span><input type="file" id="runfil" accept=".xlsx" hidden></p>`;
  const sc = S.scener.find(s => /fiskartorget/i.test(s.namn)) || S.scener[0], d0 = r.dagar[0], dn = r.dagar.at(-1);
  return `<section class="block runimp"><h2>Läs in ${esc(r.fil)}</h2><p>Jag hittade <b>${r.spel.length} spelningar</b> och <b>${r.hall.length} hållpunkter</b> för ${r.dagar.map(dagTxt).join(', ')}.</p>
  <div class="rutn"><label class="b4">Scen för artisterna<select id="runsc">${opt({ ...Object.fromEntries(S.scener.map(s => [s.id, s.namn])), '+': 'Ny scen: Huvudscenen' }, sc ? sc.id : '+')}</select></label>
  <label class="b4">Nuvarande schema<select id="runsatt">${opt({ ersatt: 'Ersätt artistprogram och att göra', lagg: 'Lägg till i det som finns' }, S.spel.length || S.hall.length ? 'ersatt' : 'lagg')}</select></label>
  <label class="ochk b4"><input type="checkbox" id="rundat" ${S.inst.start !== lok(d0).slice(0, 10) ? 'checked' : ''}> Sätt evenemanget till ${dagTxt(d0)}–${dagTxt(dn)}</label></div>
  <details><summary>Visa vad som läses in</summary><table class="runtab"><thead><tr><th>När</th><th>Ansvarig</th><th>Händelse</th></tr></thead><tbody>${r.hall.map(h => `<tr><td>${dagTxt(ms(h.tid))} ${kl(ms(h.tid))}${h.slut ? '–' + kl(ms(h.slut)) : ''}</td><td>${esc(h.ansv)}</td><td>${esc(h.namn)}</td></tr>`).join('')}</tbody></table></details>
  <p class="lagg"><button class="btn pri" data-runok>Läs in</button> <button class="btn" data-runavbryt>Avbryt</button></p></section>`;
}
$('#sida').addEventListener('click', e => {
  const b = e.target.closest?.('button'); if (!b) return;
  if ('runsheet' in b.dataset) $('#runfil')?.click();
  else if ('runavbryt' in b.dataset) { runLast = null; rita(); }
  else if ('runok' in b.dataset && runLast) {
    const r = runLast, scv = $('#runsc')?.value, satt = $('#runsatt')?.value, dat = $('#rundat')?.checked, u = angerbart('Runsheetet är inläst.', 'schema');
    let sc = scv; if (!sc || sc === '+') { const x = { id: id(), namn: 'Huvudscenen' }; S.scener.push(x); sc = x.id; }
    if (satt === 'ersatt') { S.spel = []; S.hall = []; }
    S.spel.push(...r.spel.map(g => ({ id: id(), sc, ...g }))); S.hall.push(...r.hall.map(h => ({ id: id(), ...h })));
    if (dat) { S.inst.start = lok(r.dagar[0]).slice(0, 10); S.inst.dagar = Math.round((r.dagar.at(-1) - r.dagar[0]) / 864e5) + 1; }
    runLast = null; spara(); rita(); u();
  }
});
$('#sida').addEventListener('change', async e => {
  if (e.target.id !== 'runfil') return; const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const r = tolkaRunsheet(await lasXlsx(await f.arrayBuffer())); if (!r.hall.length) return toast('Hittade inga rader med Tid från, Ansvarig och Händelse i filen.'); runLast = { ...r, fil: f.name }; rita(); }
  catch (x) { console.error(x); toast('Filen gick inte att läsa. Spara den som .xlsx och försök igen.'); }
});
