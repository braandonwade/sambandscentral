/* ---------- Processlinjen: ändra rutiner direkt i flödet ---------- */
let ed = { r: '', z: 0, hist: [], mer: '', tid: 0, pre: '', x: 0, y: 0, ikon: false };
const edR = () => rutin(ed.r), edN = i => edR()?.steg.find(n => n.id === i);
const nySteg = a => ({ id: 's' + id(), rub: '', f: '', h: '', g: [], gi: [], s: '', p: '', r: [], t: '', a });
const lokalt = (r, t) => t?.startsWith(r.id + ':') ? t.slice(r.id.length + 1) : t;
function djup(r) { // avstånd från första steget, och i vilken ordning stegen numreras
  const d = new Map(), los = new Set(), ko = []; const ga1 = n => { d.set(n.id, 0); ko.push(n); while (ko.length) { const m = ko.shift(); m.a.forEach(s => { const q = r.steg.find(x => x.id === lokalt(r, s[1])); if (q && !d.has(q.id)) { d.set(q.id, d.get(m.id) + 1); ko.push(q); } }); } };
  ga1(r.steg[0]); r.steg.forEach(n => { if (!d.has(n.id)) { los.add(n.id); ga1(n); } }); return { d, los, nr: new Map([...d.keys()].map((k, i) => [k, i + 1])) };
}
const hamtadAv = i => S.rutiner.some(q => q.id !== ed.r && q.steg.some(n => n.a.some(s => s[1] === `${ed.r}:${i}`)));
function malval(r, v, nr) {
  const own = lokalt(r, v); return `<option value="" ${v ? '' : 'selected'}>Välj nästa steg</option><option value="ny">Nytt steg</option><option value="slut" ${v === 'slut' ? 'selected' : ''}>Rutinen är klar</option><optgroup label="Steg i den här rutinen">${[...nr].map(([k, n]) => `<option value="${k}" ${own === k ? 'selected' : ''}>${n}. ${esc(stegNamn(r.steg.find(x => x.id === k)))}</option>`).join('')}</optgroup>${S.rutiner.filter(q => q !== r).map(q => `<optgroup label="${esc(q.namn)}">${q.steg.map((n, i) => `<option value="${q.id}:${n.id}" ${v === q.id + ':' + n.id ? 'selected' : ''}>${esc(q.namn)}: ${i ? esc(stegNamn(n)) : 'från början'}</option>`).join('')}</optgroup>`).join('')}`;
}
function kort(r, n, nr, los) {
  const m = ed.mer === n.id, sam = [n.p && `${n.p} prioritet`, n.t && `följ upp efter ${n.t} min`].filter(Boolean).join(', '), forsta = r.steg[0] === n;
  return `<article class="kort ${los.has(n.id) && !hamtadAv(n.id) ? 'los' : ''}" data-s="${n.id}" id="k-${n.id}"><header><b>${nr.get(n.id)}</b><span>${forsta ? 'Här börjar rutinen' : los.has(n.id) ? (hamtadAv(n.id) ? 'Nås från en annan rutin' : 'Inget svar leder hit') : ''}</span><button data-ed="mer" aria-expanded="${m}">${m ? 'Färre val' : 'Fler val'}</button>${forsta ? '' : '<button data-ed="sbort">Ta bort</button>'}</header>
  <input class="rubr" id="n-${n.id}" data-e="rub" value="${esc(n.rub)}" placeholder="Namn på steget" aria-label="Stegets namn" maxlength="60">
  ${n.h || m ? `<label>Hjälptext<textarea id="h-${n.id}" data-e="h" rows="1">${esc(n.h)}</textarea></label>` : ''}
  ${n.g.length ? `<h4>Gör nu</h4>${n.g.map((t, i) => { const [x, w] = t.split('|'); return `<div class="ka" data-i="${i}"><textarea id="g-${n.id}-${n.gi[i]}" data-e="gt" rows="1" placeholder="Vad ska göras?" aria-label="Åtgärd">${esc(x.trim())}</textarea><input id="v-${n.id}-${n.gi[i]}" data-e="gv" value="${esc((w || '').trim())}" placeholder="Vem ansvarar?" list="ansvariga" aria-label="Ansvarig"><span><button data-ed="gupp" ${i ? '' : 'disabled'} aria-label="Flytta upp">↑</button><button data-ed="gner" ${i < n.g.length - 1 ? '' : 'disabled'} aria-label="Flytta ner">↓</button><button data-ed="gbort" aria-label="Ta bort åtgärden">×</button></span></div>`; }).join('')}` : ''}<button class="plus" data-ed="gny">+ Åtgärd</button>
  ${n.s || m ? `<label class="upp">Läs upp<textarea id="s-${n.id}" data-e="s" rows="1">${esc(n.s)}</textarea></label>` : ''}
  ${m ? `<div class="mer2"><label>Sätt prioritet<select id="p-${n.id}" data-e="p">${opt({ '': 'Ändra inte', Medel: 'Medel', Hög: 'Hög' }, n.p)}</select></label><label>Följ upp, minuter<input id="t-${n.id}" type="number" min="0" data-e="t" value="${esc(n.t)}"></label></div>` : sam ? `<p class="sam">${esc(sam[0].toUpperCase() + sam.slice(1))}</p>` : ''}
  <textarea class="fr" id="f-${n.id}" data-e="f" rows="1" placeholder="Vad ska operatören svara på?" aria-label="Fråga">${esc(n.f)}</textarea>
  ${n.a.map((s, j) => `<div class="svr" data-j="${j}"><input id="a-${n.id}-${j}" data-e="at" value="${esc(s[0])}" placeholder="Svar" aria-label="Svar"><button data-ed="abort" aria-label="Ta bort svaret" ${n.a.length > 1 ? '' : 'disabled'}>×</button><select id="m-${n.id}-${j}" data-e="am" aria-label="Svaret leder till" class="${s[1] ? '' : 'saknas'}">${malval(r, s[1], nr)}</select><i class="port" title="Dra till ett annat steg"></i></div>`).join('')}<button class="plus" data-ed="any">+ Svar</button></article>`;
}
function vRedigera(i) {
  const r = rutin(i); if (!r) return vRutiner(); if (ed.r !== i) ed = { r: i, z: ed.z, hist: [], mer: '', tid: 0, pre: '', x: 0, y: 0, ikon: false };
  const { los, nr } = djup(r), sakn = r.steg.reduce((s, n) => s + n.a.filter(a => !a[1]).length, 0), ansv = [...new Set(S.rutiner.flatMap(q => q.steg.flatMap(n => n.g.map(t => (t.split('|')[1] || '').trim()))))].filter(Boolean).sort();
  return `<div class="edit"><div class="edtop"><button class="ikval" data-ed="ikon" aria-expanded="${ed.ikon}" aria-label="Byt ikon">${ikonFor(r)}</button><input id="ednamn" data-rf="namn" value="${esc(r.namn)}" aria-label="Rutinens namn"><label class="fast">Fastställd av<span class="lang"> och datum</span><input id="edfast" data-rf="fast" value="${esc(r.fast)}" placeholder="Tomt betyder utkast"></label><span id="edstatus" role="status">${edStatus()}</span><button class="btn" data-ed="angra" ${ed.hist.length ? '' : 'disabled'}>Ångra</button><a class="btn" href="#rutin/${i}">Prova</a><button class="btn" data-rbort="${i}">Ta bort<span class="lang"> rutinen</span></button><span class="zoom"><button class="btn" data-ed="zut" aria-label="Zooma ut">−</button><button class="btn" data-ed="zhel">Visa hela</button><button class="btn" data-ed="zin" aria-label="Zooma in">+</button></span></div>
  ${ed.ikon ? `<div class="ikoner">${Object.keys(IKON).map(k => `<button data-ed="valjikon" data-k="${k}" aria-label="${k}" aria-pressed="${(r.ikon || STDIKON[r.id]) === k}">${ikonSvg(k)}</button>`).join('')}</div>` : ''}
  ${sakn ? `<p class="varna">${sakn === 1 ? 'Ett svar saknar' : sakn + ' svar saknar'} nästa steg. <button data-ed="visasakn">Visa</button></p>` : ''}
  <div class="duk" id="duk"><div class="plan" id="plan"><svg id="linjer"></svg>${r.steg.map(n => kort(r, n, nr, los)).join('')}</div></div><datalist id="ansvariga">${ansv.map(x => `<option value="${esc(x)}">`).join('')}</datalist></div>`;
}
const edStatus = () => ed.tid ? `Sparat ${kl(ed.tid)}` : 'Ändringar sparas direkt';
const vaxer = t => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px'; };
/* Placerar korten från vänster till höger och drar linjerna mellan dem */
function ritaFlode() {
  const plan = $('#plan'), r = edR(); if (!plan || !r) return; alla$('textarea', plan).forEach(vaxer); alla$('.lnk', plan).forEach(x => x.remove());
  const svg = $('#linjer'), { d, nr } = djup(r), el = k => $('#k-' + k), rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  if (form === 'smal') { svg.innerHTML = ''; plan.style = ''; alla$('.kort', plan).forEach(k => k.style = ''); return; }
  const W = 22 * rem, G = 7 * rem, V = 1.8 * rem, topp = new Map(), under = []; let mx = 0, my = 0;
  const forald = new Map(); [...nr.keys()].forEach(k => { const n = r.steg.find(x => x.id === k); n.a.forEach(s => { const m = lokalt(r, s[1]); if (d.get(m) === d.get(k) + 1 && !forald.has(m)) forald.set(m, k); }); });
  [...nr.keys()].sort((a, b) => d.get(a) - d.get(b) || nr.get(a) - nr.get(b)).forEach(k => { const c = d.get(k), e = el(k), y = Math.max(under[c] || 0, topp.get(forald.get(k)) ?? 0); topp.set(k, y); under[c] = y + e.offsetHeight + V; e.style.left = c * (W + G) + 'px'; e.style.top = y + 'px'; e.style.width = W + 'px'; mx = Math.max(mx, c * (W + G) + W + G); my = Math.max(my, under[c]); });
  let p = '', l = '';
  r.steg.forEach(n => { const e = el(n.id), x0 = d.get(n.id) * (W + G) + W; alla$('.svr', e).forEach((sv, j) => {
    const t = n.a[j][1], m = lokalt(r, t), y0 = topp.get(n.id) + sv.offsetTop + sv.offsetHeight / 2; let x = x0 + .7 * rem;
    if (t && !t.includes(':') || m !== t) { if (d.get(m) === d.get(n.id) + 1) { const x1 = x0 + G, y1 = topp.get(m) + 1.5 * rem, b = G * .5; p += `<path d="M${x0} ${y0}C${x0 + b} ${y0} ${x1 - b} ${y1} ${x1} ${y1}"/><path class="pil" d="M${x1 - 9} ${y1 - 6}L${x1} ${y1}L${x1 - 9} ${y1 + 6}"/>`; } else { p += `<path d="M${x0} ${y0}h${.7 * rem + 22}"/>`; l += `<button class="lnk mal" data-ed="hopp" data-k="${m === 'slut' ? '' : m}" style="left:${x + 26}px;top:${y0}px">${m === 'slut' ? 'Klar' : 'Steg ' + (nr.get(m) ?? '?')}</button>`; } }
    else if (t) { p += `<path d="M${x0} ${y0}h${.7 * rem + 22}"/>`; const q = rutin(t.split(':')[0]); l += `<a class="lnk mal" href="#redigera/${esc(t.split(':')[0])}" title="${esc(q?.namn)}" aria-label="Till rutinen ${esc(q?.namn)}" style="left:${x + 26}px;top:${y0}px">${ikonFor(q)}</a>`; }
    l += `<button class="lnk in" data-ed="infoga" data-n="${n.id}" data-j="${j}" style="left:${x}px;top:${y0}px" title="Lägg in ett steg här" aria-label="Lägg in ett steg efter svaret ${esc(n.a[j][0])}">+</button>`;
  }); });
  const z = ed.z || 1; plan.style.width = mx + 'px'; plan.style.height = my + 'px'; plan.style.transform = `scale(${z})`; svg.setAttribute('width', mx); svg.setAttribute('height', my); svg.innerHTML = p + '<path id="drag"/>'; plan.insertAdjacentHTML('beforeend', l); plan.style.marginRight = mx * (z - 1) + 'px'; plan.style.marginBottom = my * (z - 1) + 'px'; kanter();
}
function edMinns(h) { if (ed.hist.at(-1) !== h) ed.hist.push(h); if (ed.hist.length > 60) ed.hist.shift(); const b = $('[data-ed=angra]'); if (b) b.disabled = false; }
function edSparat(fast) { const r = edR(); if (!fast && r.fast) { r.fast = ''; $('#edfast').value = ''; } spara(); ed.tid = Date.now(); const s = $('#edstatus'); if (s) s.textContent = sparFel ? 'Kunde inte spara' : edStatus(); ritaRad(); }
/* Ändring som lägger till, flyttar eller tar bort något */
function edGor(f, fokus) { edMinns(JSON.stringify(S.rutiner)); f(); edSparat(); rita(); if (fokus) { const e = $('#' + fokus); e?.focus({ preventScroll: true }); e?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } }
const bytMal = (n, j, t) => edGor(() => { if (t === 'ny') { const s = nySteg([['Klart', 'slut']]); edR().steg.push(s); n.a[j][1] = s.id; ed.ny = s.id; } else n.a[j][1] = t; }, t === 'ny' ? '' : `m-${n.id}-${j}`);
function visaKort(k, fokus) { const e = $('#k-' + k); if (!e) return; e.scrollIntoView({ block: 'nearest', inline: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); e.classList.add('lyst'); setTimeout(() => e.classList.remove('lyst'), 1600); if (fokus) $('#n-' + k)?.focus({ preventScroll: true }); }
const edNytt = () => { if (ed.ny) { const k = ed.ny; ed.ny = ''; visaKort(k, true); } };
function edKlick(b) {
  const d = b.dataset, r = edR(), n = edN(b.closest('.kort')?.dataset.s), i = +b.closest('.ka')?.dataset.i, j = +b.closest('.svr')?.dataset.j;
  switch (d.ed) {
    case 'mer': ed.mer = ed.mer === n.id ? '' : n.id; return rita();
    case 'ikon': ed.ikon = !ed.ikon; return rita();
    case 'valjikon': edMinns(JSON.stringify(S.rutiner)); r.ikon = d.k; ed.ikon = false; edSparat(true); return rita();
    case 'gny': { const k = id(); return edGor(() => { n.g.push(''); n.gi.push(k); }, `g-${n.id}-${k}`); }
    case 'gbort': return edGor(() => { n.g.splice(i, 1); n.gi.splice(i, 1); });
    case 'gupp': case 'gner': { const t = i + (d.ed === 'gupp' ? -1 : 1); return edGor(() => { for (const l of [n.g, n.gi]) [l[i], l[t]] = [l[t], l[i]]; }, `g-${n.id}-${n.gi[i]}`); }
    case 'any': return edGor(() => n.a.push(['', '']), `a-${n.id}-${n.a.length}`);
    case 'abort': return edGor(() => n.a.splice(j, 1));
    case 'infoga': { const m = edN(d.n), s = nySteg([['Klart', m.a[+d.j][1] || 'slut']]); edGor(() => { r.steg.push(s); m.a[+d.j][1] = s.id; }); return visaKort(s.id, true); }
    case 'sbort': { const t = n.a.length === 1 && lokalt(r, n.a[0][1]) !== n.id ? n.a[0][1] : ''; edGor(() => { r.steg = r.steg.filter(x => x !== n); S.rutiner.forEach(q => q.steg.forEach(x => x.a.forEach(y => { if (mal({ r: q.id }, y[1]).join(':') === `${r.id}:${n.id}`) y[1] = q === r || !t || t === 'slut' || t.includes(':') ? t : `${r.id}:${t}`; }))); }); return toast('Steget är borttaget. Tryck på Ångra om det blev fel.'); }
    case 'hopp': return d.k && visaKort(d.k);
    case 'visasakn': { const s = $('select.saknas'); s?.scrollIntoView({ block: 'center', inline: 'center' }); return s?.focus({ preventScroll: true }); }
    case 'angra': { const h = ed.hist.pop(); if (!h) return; S.rutiner = JSON.parse(h); ed.pre = ''; if (!edR()) return ga('rutiner'); edSparat(true); return rita(); }
    case 'zin': case 'zut': ed.z = Math.min(1.4, Math.max(.3, Math.round(((ed.z || 1) + (d.ed === 'zin' ? .15 : -.15)) * 100) / 100)); return ritaFlode();
    case 'zhel': { const p = $('#plan'), k = $('#duk'); ed.z = Math.min(1, Math.max(.25, Math.min((k.clientWidth - 40) / p.offsetWidth, (k.clientHeight - 40) / p.offsetHeight))); ritaFlode(); k.scrollTo(0, 0); }
  }
}
function edSkriv(t) {
  const n = edN(t.closest('.kort')?.dataset.s), d = t.dataset, r = edR(); if (!(d.e || d.rf) || d.e === 'am') return; if (ed.pre) { edMinns(ed.pre); ed.pre = ''; }
  if (d.rf) { r[d.rf] = t.value; return edSparat(true); }
  const i = +t.closest('.ka')?.dataset.i;
  if (d.e === 'gt' || d.e === 'gv') { const rad = t.closest('.ka'), x = $('[data-e=gt]', rad).value.replace(/[|\n]/g, ' '), w = $('[data-e=gv]', rad).value.replace(/\|/g, ' ').trim(); n.g[i] = x.trim() + (w ? ` | ${w}` : ''); }
  else if (d.e === 'at') n.a[+t.closest('.svr').dataset.j][0] = t.value; else if (d.e === 't') n.t = hel(t.value) || ''; else n[d.e] = t.value.replace(/\n/g, ' ');
  if (d.e === 'f' || d.e === 'rub') { const k = djup(r).nr.get(n.id); alla$(`#plan option[value="${n.id}"]`).forEach(o => { o.textContent = `${k}. ${stegNamn(n)}`; }); }
  edSparat(); if (t.tagName === 'TEXTAREA') ritaFlode();
}
function edAndra(t) { const n = edN(t.closest('.kort')?.dataset.s); if (t.dataset.e === 'am') { bytMal(n, +t.closest('.svr').dataset.j, t.value); edNytt(); } else if (t.dataset.sr) { edMinns(JSON.stringify(S.rutiner)); n.r = t.checked ? [...n.r, t.dataset.sr] : n.r.filter(x => x !== t.dataset.sr); edSparat(); } }
function edTangent(e) {
  const t = e.target, n = edN(t.closest?.('.kort')?.dataset.s), k = t.dataset?.e; if (!n) return;
  if (e.key === 'Enter' && t.tagName === 'TEXTAREA') e.preventDefault();
  if (e.key === 'Enter' && k === 'gt') { const i = +t.closest('.ka').dataset.i, q = id(); edGor(() => { n.g.splice(i + 1, 0, ''); n.gi.splice(i + 1, 0, q); }, `g-${n.id}-${q}`); }
  if (e.key === 'Enter' && k === 'at') { e.preventDefault(); const j = +t.closest('.svr').dataset.j; edGor(() => n.a.splice(j + 1, 0, ['', '']), `a-${n.id}-${j + 1}`); }
  if (e.key === 'Backspace' && k === 'gt' && !t.value) { e.preventDefault(); const i = +t.closest('.ka').dataset.i, f = n.gi[i - 1]; edGor(() => { n.g.splice(i, 1); n.gi.splice(i, 1); }, f ? `g-${n.id}-${f}` : `f-${n.id}`); }
}
/* Dra från punkten vid ett svar till steget som ska komma efter, eller flytta hela ytan */
function edPek(e) {
  const duk = e.target.closest?.('#duk'); if (!duk || e.button) return; const port = e.target.closest('.port');
  if (port) {
    e.preventDefault(); const n = edN(port.closest('.kort').dataset.s), j = +port.closest('.svr').dataset.j, pl = $('#plan'), o = () => pl.getBoundingClientRect(), z = ed.z || 1, s = port.getBoundingClientRect(), b = o(), x0 = (s.x + s.width / 2 - b.x) / z, y0 = (s.y + s.height / 2 - b.y) / z; let flyttad = false, over = null;
    const ror = q => { if (Math.hypot(q.clientX - s.x, q.clientY - s.y) > 12) flyttad = true; const c = o(), x = (q.clientX - c.x) / z, y = (q.clientY - c.y) / z; $('#drag').setAttribute('d', `M${x0} ${y0}C${x0 + 60} ${y0} ${x - 60} ${y} ${x} ${y}`); const k = document.elementFromPoint(q.clientX, q.clientY)?.closest('.kort'); if (k !== over) { over?.classList.remove('traff'); over = k; k?.classList.add('traff'); } };
    const slut = q => { removeEventListener('pointermove', ror); removeEventListener('pointerup', slut); removeEventListener('pointercancel', slut); $('#drag').removeAttribute('d'); over?.classList.remove('traff'); if (q.type === 'pointercancel') return; const p = document.elementFromPoint(q.clientX, q.clientY); if (!flyttad) return $('select', port.parentElement).focus(); if (over) bytMal(n, j, over.dataset.s); else if (p?.closest('#duk')) { bytMal(n, j, 'ny'); edNytt(); } };
    addEventListener('pointermove', ror); addEventListener('pointerup', slut); addEventListener('pointercancel', slut); return;
  }
  if (e.target.closest('.kort, .lnk') || e.pointerType === 'touch') return; const x = e.clientX + duk.scrollLeft, y = e.clientY + duk.scrollTop; duk.classList.add('flyttar');
  const ror = q => duk.scrollTo(x - q.clientX, y - q.clientY), slut = () => { removeEventListener('pointermove', ror); removeEventListener('pointerup', slut); duk.classList.remove('flyttar'); }; addEventListener('pointermove', ror); addEventListener('pointerup', slut);
}
