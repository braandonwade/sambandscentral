
/* ---------- Ärenden och guide: logik ---------- */
const oppna = () => S.arenden.filter(a => a.stat !== 'Avslutat');
const arende = i => S.arenden.find(a => a.id === i), rutin = i => S.rutiner.find(r => r.id === i);
const forsenad = a => a.folj ? ms(a.folj) <= Date.now() : Date.now() - ms(a.upd) >= (+S.inst.paminn || 15) * MIN;
const sorterade = () => oppna().sort((a, b) => (b.prio === 'Hög') - (a.prio === 'Hög') || forsenad(b) - forsenad(a) || ms(a.upd) - ms(b.upd));
const opIni = () => S.op?.ini || '';
function logga(a, text, k) { const t = iso(), av = opIni(); a.logg.push({ tid: t, text, ...(k ? { k } : {}), ...(av ? { av } : {}) }); a.upd = t; return t; }
const notis = (a, k) => a.logg.findLast(l => l.k === k);
/* Bockar av en åtgärd. Samma klockslag visas i guiden och sparas i ärendet. */
const bocka = (a, k, t) => { a.guide.gjort[k] = logga(a, `Klart: ${rent(t)}`, k); if (a.stat === 'Ny') a.stat = 'Pågår'; };
const blank = (rid, plats = '', besk = '', anm = '') => ({ id: id(), nr: 0, rutin: rid, typ: rutin(rid).namn, plats, besk, anm, prio: 'Medel', stat: 'Ny', oppnad: iso(), upd: iso(), folj: '', res: {}, logg: [], guide: null });
function skapa(rid, plats, besk, anm) { const a = blank(rid, plats, besk, anm); a.nr = S.nr++; logga(a, 'Ärendet öppnat'); S.arenden.push(a); starta(a, rid); ovningKoppla(a); return a; }
/* En rutin som öppnas under Rutiner ligger som utkast tills den sparas i ett ärende */
const paborjad = a => a && (a.guide.vag.length || Object.keys(a.guide.gjort).length || a.logg.some(l => l.egen));
function utkast(rid) { let a = S.utkast.find(x => x.rutin === rid); if (!paborjad(a)) { S.utkast = S.utkast.filter(x => x !== a); a = blank(rid, a?.plats, a?.besk); starta(a, rid); S.utkast.push(a); } return a; }
function sparaUtkast(u, till) {
  S.utkast = S.utkast.filter(x => x !== u); let a = till;
  if (!a) { a = u; a.nr = S.nr++; a.logg.unshift({ tid: a.oppnad, text: 'Ärendet öppnat', ...(opIni() ? { av: opIni() } : {}) }); S.arenden.push(a); if (a.stat === 'Ny' && paborjad(a)) a.stat = 'Pågår'; return a; }
  a.logg = [...a.logg, { tid: u.oppnad, text: `Startade rutinen ${u.typ}`, ...(opIni() ? { av: opIni() } : {}) }, ...u.logg].sort((x, y) => ms(x.tid) - ms(y.tid));
  const f = a.guide; a.guide = { ...u.guide, vag: [...(f?.vag || []), ...(f?.s ? [[f.r, f.s, 'Bytte rutin']] : []), ...u.guide.vag], gjort: { ...a.guide?.gjort, ...u.guide.gjort } }; a.folj = u.folj; a.upd = iso(); if (a.stat === 'Ny') a.stat = 'Pågår';
  if (PRIO.indexOf(u.prio) > PRIO.indexOf(a.prio)) a.prio = u.prio; if (!a.plats) a.plats = u.plats; if (!a.besk) a.besk = u.besk; return a;
}
function starta(a, rid) { a.guide = { r: rid, s: rutin(rid).steg[0].id, vag: [], gjort: a.guide?.gjort || {} }; intrade(a); }
const steget = g => rutin(g?.r)?.steg.find(n => n.id === g.s);
/* Det som händer när operatören kommer till ett nytt steg */
function intrade(a) { const n = steget(a.guide); if (!n) return; if (n.p && PRIO.indexOf(n.p) > PRIO.indexOf(a.prio)) { a.prio = n.p; logga(a, `Prioritet: ${n.p.toLowerCase()}`); } a.folj = n.t ? new Date(Date.now() + n.t * MIN).toISOString() : ''; }
const mal = (g, till) => till === 'slut' ? ['', 'slut'] : till?.includes(':') ? till.split(':') : [g.r, till];
function svara(g, i, a) {
  const n = steget(g), [text, till] = n.a[i], [r, s] = mal(g, till);
  if (s !== 'slut' && !rutin(r)?.steg.some(x => x.id === s)) return toast('Det svaret leder inte vidare. Rätta rutinen under Rutiner.');
  g.vag.push([g.r, g.s, text]); if (s === 'slut') g.s = ''; else { g.r = r; g.s = s; }
  if (a) { if (a.stat === 'Ny') a.stat = 'Pågår'; logga(a, `${n.f} ${text}`); if (g.s) intrade(a); else a.folj = a.prio === 'Hög' && a.stat !== 'Avslutat' ? new Date(Date.now() + 10 * MIN).toISOString() : ''; }
}
const stegNyckel = (r, s, i) => `${r}:${s}:${i}`;
const ater = g => { const seen = new Set(); return g.vag.flatMap(([r, s]) => { const k = r + ':' + s; if (seen.has(k) || (r === g.r && s === g.s)) return []; seen.add(k); return (n => n ? n.g.map((t, i) => ({ t, k: stegNyckel(r, s, n.gi[i]) })) : [])(rutin(r)?.steg.find(n => n.id === s)); }).filter(x => !g.gjort[x.k]); };
const ifyll = t => esc(t).replace(/\{([^}]+)\}/g, (_, p) => S.inst.platser[p.toLowerCase()] ? esc(S.inst.platser[p.toLowerCase()]) : `<span class="plsak">${esc(p)} saknas</span>`);
const rent = t => t.split('|')[0].trim().replace(/\{([^}]+)\}/g, (_, p) => S.inst.platser[p.toLowerCase()] || p);
const atg = (t, k, klar, a) => { const [x, w] = t.split('|'); return `<div class="atgrad ${klar ? 'klar' : ''}"><button class="atg" data-gor="${k}" aria-pressed="${!!klar}"><i></i><span>${ifyll(x.trim())}${w ? `<small>${esc(w.trim())}${vemNu(w) ? ': ' + esc(vemNu(w)) : ''}</small>` : ''}</span>${klar ? `<time>${kl(ms(klar))}</time>` : ''}</button>${klar && a ? `<input data-not="${k}" value="${esc(notis(a, k)?.not)}" maxlength="300" placeholder="Anteckna om åtgärden" aria-label="Anteckning: ${esc(rent(t))}" autocomplete="off">` : ''}</div>`; };
const loggLista = a => [...a.logg].reverse().map(l => `<li class="${l.k ? 'kl' : ''}"><time>${klDag(ms(l.tid))}${l.av ? `<small class="av">${esc(l.av)}</small>` : ''}</time><span>${esc(l.text)}${l.not ? `<q>${esc(l.not)}</q>` : ''}${l.hist?.length ? `<i class="andr" title="${esc(l.hist.map(h => `${klDag(ms(h.tid))}${h.av ? ' ' + h.av : ''}: ${h.not || '(tom)'}`).join('\n'))}">Anteckningen ändrad ${kl(ms(l.hist.at(-1).tid))}${l.hist.at(-1).av ? ' av ' + esc(l.hist.at(-1).av) : ''}. Tidigare: ${esc(l.hist.at(-1).not || '(tom)')}</i>` : ''}</span></li>`).join('') || '<li class="ltom">Inget registrerat ännu.</li>';
const logform = (kn) => `<div id="logform"><input id="logtext" maxlength="300" placeholder="Skriv vad som görs eller har hänt" aria-label="Ny anteckning" autocomplete="off"><button class="btn pri" data-logg>${kn}</button></div>`;

/* ---------- Delar ---------- */
const FLIKAR = [['', 'Översikt'], ['arenden', 'Ärenden'], ['rutiner', 'Rutiner'], ['schema', 'Schema'], ['org', 'Organisation'], ['installningar', 'Inställningar']];
let form = '', filter = 'oppna', sok = '', ny = { plats: '', besk: '', anm: 'Radio' };
let rutt = location.hash.slice(1);
const vag = () => rutt.replace(/^oversikt$/, '').split('/');
const ga = h => { rutt = h || 'oversikt'; try { if (location.hash.slice(1) !== rutt) location.hash = rutt; } catch { } rita(); };
function matt() {
  const w = innerWidth, h = innerHeight; let px; const ov = !vag()[0];
  if (w < 700) { form = 'smal'; px = 15; } else if (w / h >= 1.35) { form = 'bred'; px = 17.6 * Math.min(w / 1920, h / 1080); } else { form = 'halv'; px = 16 * Math.min(w / 960, h / 1080); }
  document.documentElement.style.fontSize = Math.max(ov ? 8.5 : 14, px) + 'px'; document.body.className = `${form} ${ov ? 'oversikt' : 'sida'}`; skarmLage();
}
/* Tonar kanten på menyn och på rutineditorns yta när det finns mer att scrolla till */
function kanter() { for (const e of [$('#rad nav'), $('#duk'), $('.trad')]) { if (!e) continue; const v = e.scrollLeft > 2, h = e.scrollLeft + e.clientWidth < e.scrollWidth - 2; e.classList.toggle('mer-v', v); e.classList.toggle('mer-h', h); } }
addEventListener('scroll', e => { if (e.target?.matches?.('#rad nav, #duk, .trad')) kanter(); }, true); addEventListener('resize', kanter);
/* Menyn byggs en gång och uppdateras på plats. Byts länkarna ut mitt i ett klick tappar webbläsaren klicket. */
function ritaRad() {
  const r = $('#rad'); if (!r.firstChild) r.innerHTML = `<header class="rad"><b class="ur"></b><nav>${FLIKAR.map(([h, t]) => `<a href="#${h || 'oversikt'}" data-h="${h}">${t}${h === 'arenden' ? '<em></em>' : ''}</a>`).join('')}</nav><button class="filst" data-kopflik hidden></button><button class="opknapp" data-op></button><a class="nytt" href="#nytt" title="Nytt ärende. Kortkommando N">Nytt ärende</a></header><p class="opfel" hidden>Inget operatörspass är startat, så loggen visar inte vem som gör vad. <button class="btn liten" data-op>Starta pass</button></p><p class="nyver" hidden>Det finns en ny version. Uppdatera när det passar, alla uppgifter följer med. <button class="btn liten" data-uppdatera>Uppdatera nu</button> <button class="btn liten" data-uppsenare>Senare</button></p><p class="kopfel" hidden></p><p class="fel" hidden>Det gick inte att spara, webbläsarens lagring är full. Spara till fil under Inställningar.</p><p class="natfel" hidden>Ingen nätanslutning. Allt du gör sparas på den här datorn. Väder och VMA uppdateras när nätet är tillbaka.</p>${LAGRING ? '' : '<p class="fh">Förhandsvisning. Du kan prova allt, men inget sparas här. Öppna sidan via er länk när ni ska använda den.</p>'}`;
  const n = oppna().length + S.utkast.filter(paborjad).length, nu = vag()[0], akt = { overlamning: 'arenden', arende: 'arenden', rutin: 'rutiner', redigera: 'rutiner', logg: 'arenden', rapport: 'arenden', analys: 'arenden', utrop: 'rutiner', vader: '', ovning: 'installningar' }[nu] ?? nu, em = $('em', r);
  skarmLage(); $('.ur', r).textContent = kl(Date.now()); em.textContent = n; em.hidden = !n; em.className = oppna().some(forsenad) ? 'sen' : ''; $('.fel', r).hidden = !sparFel; const op = $('.opknapp', r); op.innerHTML = S.op?.ini ? `<span class="lang">Operatör </span>${esc(S.op.ini)}` : 'Starta pass'; op.title = S.op?.ini ? `Operatör ${S.op.ini}. Klicka för att byta eller avsluta pass.` : ''; op.classList.toggle('utan', !S.op?.ini); op.hidden = !S.op?.ini && LAGRING; /* utan pass finns knappen i den gula raden */ $('.opfel', r).hidden = !!S.op?.ini || !LAGRING; visaFil();
  alla$('nav a', r).forEach(a => a.dataset.h === akt ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  const nv = $('nav', r), ak = $('nav a[aria-current]', r); if (ak && nv.scrollWidth > nv.clientWidth) { const v = ak.offsetLeft - nv.offsetLeft; if (v < nv.scrollLeft) nv.scrollLeft = v; else if (v + ak.offsetWidth > nv.scrollLeft + nv.clientWidth) nv.scrollLeft = v + ak.offsetWidth - nv.clientWidth; } kanter();
}
function larm() {
  let l = ''; (data('vma') || []).forEach(v => l += `<div class="vma"><b>VMA ${kl(v.tid)}</b><p>${esc(v.text)}</p></div>`);
  varnNu().forEach(v => l += `<div class="varn n-${v.niva.toLowerCase()}"><b>${{ YELLOW: 'Gul', ORANGE: 'Orange', RED: 'Röd' }[v.niva]} varning från SMHI</b><p>${esc(v.hand)}, från ${klDag(v.fran)}</p></div>`);
  if (LAGRING && live.vma?.fel && !farsk('vma')) l += `<div class="stab"><b>VMA kan inte hämtas</b><p>Kontrollera nätet. Vid behov, lyssna på Sveriges Radio P4.</p></div>`;
  if (!S.exempel && saknasPlatser()) l += `<div class="stab"><b>Platser saknas</b><p>${saknasPlatser()} platser som rutinerna använder är inte ifyllda. <a href="#installningar/platser">Fyll i under Inställningar</a></p></div>`;
  if (S.medd) l += `<div class="stab"><b>Från staben ${kl(ms(S.meddTid))}</b><p>${esc(S.medd)}</p></div>`; return l;
}

/* ---------- Översikt ---------- */
const vaderText = () => live.smhi?.ok ? `Vädret är för gammalt.<br>Senast hämtat ${klDag(live.smhi.ok)}` : !live.smhi?.fel ? 'Hämtar väder' : LAGRING ? 'SMHI svarar inte just nu.<br>Nytt försök görs automatiskt.' : 'Vädret visas när sidan<br>öppnas via er länk.';
function vOversikt() {
  const nu = Date.now(), dag = S.inst.start ? Math.round((dagStart(dagAv(nu)) - dagStart(S.inst.start)) / 864e5) + 1 : 0;
  const ar = sorterade(), hp = S.hall.filter(h => !h.klar && ms(h.tid) < nu + 14 * TIM).sort((a, b) => ms(a.tid) - ms(b.tid));
  return `<section class="band" data-l="0"><button class="lage" data-lage title="Meddelande från staben"><b>${esc(S.inst.namn)}</b><span>${dag >= 1 && dag <= +S.inst.dagar ? `Dag ${dag} av ${S.inst.dagar}` : ''}</span><em class="stabkn">${S.medd ? 'Ändra meddelandet från staben' : 'Meddelande från staben'}</em></button>
  ${vadKort(nu)}</section>
  <div class="larm" role="status">${larm()}</div>
  <section class="falt prog"><header><h2>Schema</h2>${tlNav()}<a class="knapp" href="#schema">Ändra schema</a></header><div class="tidram">${tidslinje(nu)}</div></section>
  <div class="tre"><section class="falt arenden"><header><h2>Öppna ärenden</h2><span>${(ar.length + S.utkast.filter(paborjad).length) || ''}</span><a class="knapp mer" href="#arenden" hidden></a><a class="knapp" href="#arenden">Alla ärenden</a></header><div class="fit lista">${S.utkast.filter(paborjad).map(utkRad).join('')}${ar.map(arRad).join('') || '<p class="tom">Inga öppna ärenden. Tryck på Nytt ärende när något kommer in.</p>'}</div></section>
  <section class="falt hall"><header><h2>Att göra</h2>${(n => n ? `<span class="hsnart">${n} snart</span>` : '')(hp.filter(h => hallSnart(h, nu)).length)}<a class="mer" href="#schema/hall" hidden></a><a class="knapp" href="#schema/hall">Ändra</a></header><div class="fit">${hp.map(h => { const s = ms(h.tid) < nu - MIN, sn = !s && hallSnart(h, nu); return `<div class="it hp2 ${s ? 'sen' : ''} ${sn ? `snart${blinka(h.id) ? ' blink' : ''}` : ''}"><button class="bock" data-hklar="${h.id}" aria-label="Klart: ${esc(h.namn)}"></button><time>${kl(ms(h.tid))}${klDag(ms(h.tid)) === kl(ms(h.tid)) ? '' : `<small>${new Date(ms(h.tid)).toLocaleDateString('sv-SE', { weekday: 'short' })}</small>`}</time><span title="${esc(h.info || '')}"><b>${esc(h.namn)}</b><small>${esc(h.ansv)}${h.ansv ? ', ' : ''}${omTid(ms(h.tid))}${h.slut ? `, till ${kl(ms(h.slut))}` : ''}${h.info ? ` · ${esc(h.info.length > 70 ? h.info.slice(0, 68) + '…' : h.info)}` : ''}</small></span></div>`; }).join('') || '<p class="tom">Inget kvar att göra i schemat.</p>'}</div></section>
  <section class="falt res"><header><h2>Vem har rollen</h2><a class="mer" href="#org" hidden></a><a class="knapp" href="#org">Organisation</a></header><div class="fit">${tjanst().map(n => `<div class="it tj"><span><b>${esc(n.roll)}</b><small>${esc(n.namn || '')}</small></span><span class="tjtel">${esc(n.tel || '')}</span>${n.kanal ? `<em title="${esc(n.kanal)}">${esc(kanKort(n))}</em>` : '<em class="tom"></em>'}</div>`).join('') || '<p class="tom">Inga namn är ifyllda. Fyll i vem som har rollen under Organisation.</p>'}</div></section></div>`;
}
/* En uppgift som snart ska göras blinkar i 10 sekunder och har sedan en fast markering */
const blinkSedan = new Map(), blinka = id => { if (!blinkSedan.has(id)) blinkSedan.set(id, Date.now()); return Date.now() - blinkSedan.get(id) < 10000; };
/* Roller med namn ifyllt, i organisationens ordning. Externa parter visas inte. */
const tjanst = () => S.org.filter(n => !ext(n) && harNamn(n));
/* En rutin som har påbörjats under Rutiner men inte sparats i ett ärende visas överst, så att den inte glöms bort */
const utkRad = u => `<a class="it ar ejsparad" href="#rutin/${u.rutin}"><span class="nr">–</span>${ikonFor(rutin(u.rutin))}<span class="vd"><b>${esc(u.typ)}${u.plats ? ', ' + esc(u.plats) : ''}</b><small>Påbörjad under Rutiner</small></span><span class="st"><u>Inte sparat</u><small>${sedan(ms(u.upd || u.oppnad))} sedan</small></span></a>`;
function arRad(a) {
  const slut = a.stat === 'Avslutat', f = !slut && forsenad(a), s = (slut && a.besk) || a.logg.at(-1)?.text || '';
  return `<a class="it ar ${a.prio === 'Hög' ? 'hog' : ''} ${f ? 'sen' : ''}" href="#arende/${a.id}"><span class="nr">${a.nr}</span>${ikonFor(rutin(a.rutin))}<span class="vd"><b>${esc(a.typ)}${a.plats ? ', ' + esc(a.plats) : ''}</b><small>${esc(s)}</small></span><span class="st">${a.prio === 'Hög' ? '<u>Hög</u> ' : ''}${esc(a.stat)}<small>${slut ? `${kl(ms(a.oppnad))}–${kl(ms(stangd(a)))}` : a.folj ? `följ upp ${kl(ms(a.folj))}` : `${sedan(ms(a.upd))} sedan`}</small></span></a>`;
}
/* Schemat på översikten går att flytta i tid. Efter fem minuter utan att någon rör det går det tillbaka till nu. */
let tlSkift = 0, tlRord = 0;
const tlBredd = () => ((form === 'bred' ? 360 : 240) * MIN);
function tlFlytta(ms_) { tlSkift = ms_ === null ? 0 : tlSkift + ms_; tlRord = Date.now(); ritaTid(); }
function tlTill(t) { tlSkift = t - (form === 'bred' ? 30 : 20) * MIN - Date.now(); tlRord = Date.now(); ritaTid(); }
function ritaTid() { const p = $('.prog .tidram'); if (p) { p.innerHTML = tidslinje(Date.now()); passa(); } const k = $('.prog .tlnav'); if (k) k.outerHTML = tlNav(); }
const tlNav = () => { const v = Date.now() + tlSkift, dag = new Date(v).toDateString() !== new Date().toDateString(); return `<span class="tlnav"><button class="btn liten" data-tl="-1" aria-label="Visa tidigare">‹ Tidigare</button>${tlSkift ? `<button class="btn liten" data-tl="0">Nu</button>` : ''}<button class="btn liten" data-tl="1" aria-label="Visa senare">Senare ›</button>${dag || Math.abs(tlSkift) > 864e5 / 2 ? `<b class="tldag">${dagTxt(v)}</b>` : ''}</span>`; };
function tidslinje(nu) {
  if (tlSkift && Date.now() - tlRord > 5 * 60 * MIN) tlSkift = 0;
  /* Linjen ritas tre fönster bred (ett på var sida om det som syns) så att den kan dras mjukt utan att ritas om */
  const vy = nu + tlSkift, a = vy - (form === 'bred' ? 45 : 30) * MIN, e = vy + (form === 'bred' ? 315 : 210) * MIN, W = e - a, A = a - W, E = e + W, X = t => (t - A) / (E - A) * 100, inom = (p, q) => q > a && p < e, inomX = (p, q) => q > A && p < E;
  let ax = ''; for (let t = Math.ceil(A / TIM) * TIM; t < E; t += TIM) if (Math.abs(X(t) - X(nu)) > 1.2) ax += `<i style="left:${X(t)}%">${p2(new Date(t).getHours())}</i>`;
  for (let d = new Date(A).setHours(12, 0, 0, 0) - 864e5; d < E + 864e5; d += 864e5) { const sol = solned(d); if (sol && sol > A && sol < E && Math.abs(X(sol) - X(nu)) > 3.3) ax += `<i class="sol" style="left:${X(sol)}%">Solen ner ${kl(sol)}</i>`; }
  let h = `<span></span><div class="axel"><div class="spar">${ax}</div></div>`;
  S.scener.forEach(s => {
    const g = S.spel.filter(q => q.sc === s.id && ms(q.a) && ms(q.e)), syn = g.filter(q => inom(ms(q.a), ms(q.e))), alla = g.filter(q => inomX(ms(q.a), ms(q.e))), nst = g.filter(q => ms(q.a) >= e).sort((p, q) => ms(p.a) - ms(q.a))[0], fore = g.filter(q => ms(q.e) <= a).sort((p, q) => ms(q.e) - ms(p.e))[0];
    h += `<span class="namn">${esc(s.namn)}</span><div class="bana"><div class="spar">${alla.map(q => { const l = Math.max(0, X(ms(q.a))), r = Math.min(100, X(ms(q.e))); const in_ = X(a) - l; /* börjar spelningen före det synliga fönstret flyttas namnet in till kanten */ return `<a href="#schema/${esc(q.id)}" ${r - l < 1 ? 'tabindex="-1" aria-hidden="true" ' : ''}class="gig ${q.klass || 'ej'} ${ms(q.e) < nu && !tlSkift ? 'slut' : ''}" style="left:${l}%;width:${r - l}%${in_ > 0 ? `;padding-left:calc(${in_}% + .6rem)` : ''}"><b>${esc(q.artist)}</b><span>${form === 'bred' ? kl(ms(q.a)) : ''}–${kl(ms(q.e))}</span>${num(q.antal) && form === 'bred' ? `<span>ca ${tal(num(q.antal))}</span>` : ''}</a>`; }).join('')}</div>${syn.length ? '' : `<div class="inget">${nst ? `<button class="tlhopp" data-tltill="${ms(nst.a)}">Nästa: ${esc(nst.artist)}, ${klDag(ms(nst.a))} ›</button>` : fore ? `<button class="tlhopp" data-tltill="${ms(fore.a)}">‹ Senast: ${esc(fore.artist)}, ${klDag(ms(fore.a))}</button>` : 'Inget i programmet'}</div>`}</div>`;
  });
  if (!S.scener.length) h += '<span class="namn">Program</span><div class="bana"><div class="inget">Lägg in scener och spelningar under Schema.</div></div>';
  const kol = { bred: 10, halv: 8, smal: 6 }[form];
  return `<div class="tid">${h}<div class="tlager" style="left:${kol}rem"><div class="spar">${nu > A && nu < E ? `<div class="nu" style="left:${X(nu)}%"></div>` : ''}</div></div></div>`;
}
function passa() {
  alla$('.gig').forEach(g => { const s = alla$('span', g); while (s.length && g.scrollWidth > g.clientWidth + 1) s.pop().hidden = true; }); if (form === 'smal') return;
  alla$('.oversikt .fit, .dvanster .fit').forEach(f => {
    const it = alla$('.it', f), m = $('.mer', f.parentElement), full = () => f.scrollHeight > f.clientHeight + 1;
    if (full()) f.classList.add('tat'); let n = 0;
    if (f.classList.contains('lista')) { const b = f.getBoundingClientRect().bottom + 2; n = it.filter(i => i.getBoundingClientRect().bottom > b).length; } else while (full() && n < it.length) it[it.length - 1 - n++].hidden = true;
    if (m) { m.hidden = !n; m.textContent = `Visa alla ${it.length}`; }
  });
}

/* ---------- Nytt ärende ---------- */
const vNytt = () => `<div class="nyar"><h1>Nytt ärende</h1><div class="falten"><label>Var är det?<input id="nplats" value="${esc(ny.plats)}" maxlength="80" autocomplete="off" list="platslista"></label><label>Vad säger den som ringer?<input id="nbesk" value="${esc(ny.besk)}" maxlength="200" autocomplete="off"></label><label>Kom in via<select id="nanm">${opt(ANMALT.slice(1), ny.anm)}</select></label></div>${platsval()}<datalist id="platslista">${[...new Set([...S.scener.map(s => s.namn), ...platsVarden().filter(Boolean), ...S.arenden.map(a => a.plats)])].filter(Boolean).map(p => `<option value="${esc(p)}">`).join('')}</datalist>
  <h2>Vad har hänt?</h2><div class="val">${S.rutiner.map(r => `<button data-skapa="${r.id}" class="${r.akut ? 'akut' : ''}">${ikonFor(r)}<span>${esc(r.namn)}</span></button>`).join('')}</div><p class="tips">Valet öppnar ärendet och startar guiden. Du kan fylla i plats och beskrivning efteråt. Skriv inte namn, personnummer eller uppgifter om någons hälsa. <button class="lank" data-kortk>Kortkommandon</button></p></div>`;

/* ---------- Guide ---------- */
function guide(g, a, utk) {
  const r = rutin(g.r), n = steget(g);
  const spar = g.vag.length ? `<ol class="spar">${g.vag.map(([rr, s, t], i) => { const q = rutin(rr)?.steg.find(x => x.id === s); return `<li><button data-back="${i}" title="Gå tillbaka hit"><span>${esc(q?.f || '')}</span> <b>${esc(t)}</b></button></li>`; }).join('')}</ol>` : '';
  const huv = `<header>${ikonFor(r)}<h2>${esc(r?.namn || 'Rutin')}</h2>${r && !r.fast && !g.vag.length ? '<span class="utk" title="Någon hos er behöver granska och fastställa rutinen under Rutiner">Rutinen är inte fastställd</span>' : ''}${g.vag.length ? '<button class="btn liten" data-back="-1">Tillbaka ett steg</button>' : ''}</header>`;
  if (g.s && !n) return `<div class="guide">${huv}<p>Steget finns inte längre i rutinen. Välj en rutin på nytt.</p>${utk ? '' : valjrutin()}</div>`;
  if (!n) { const kv = ater(g), k = kv.length; return `<div class="guide">${huv}${spar}<p class="fraga">Rutinen är klar.</p>${k ? `<p class="hj">Inte avprickat: ${kv.slice(0, 3).map(x => esc(rent(x.t))).join('; ')}${k > 3 ? `, och ${k - 3} till` : ''}.</p><p class="hj">${k} ${k === 1 ? 'åtgärd är' : 'åtgärder är'} inte avprickade.</p>` : ''}<div class="svar">${utk ? '<button data-nytt>Spara som nytt ärende</button><button class="ljus" data-rensa>Rensa utan att spara</button>' : '<button data-stang>Avsluta ärendet</button><button class="ljus" data-vantar>Håll ärendet öppet</button>'}</div>${utk ? '' : valjrutin()}</div>`; }
  return `<div class="guide">${huv}${spar}
  ${n.rub ? `<p class="stegn">${esc(n.rub)}</p>` : ''}${n.h && n.g.length ? `<p class="hj">${ifyll(n.h)}</p>` : ''}${n.g.length ? `<section class="gor"><h3>Gör nu</h3>${n.g.map((t, i) => atg(t, stegNyckel(g.r, g.s, n.gi[i]), g.gjort[stegNyckel(g.r, g.s, n.gi[i])], a)).join('')}</section>` : ''}
  ${n.s ? `<blockquote><b>${/^Till 112:/.test(n.s) ? 'Säg till 112' : 'Läs upp'}</b>${ifyll(n.s.replace(/^Till 112:\s*/, ''))}</blockquote>` : ''}
  <div class="beslut"><div class="gnot">${logform('Anteckna')}</div><p class="fraga">${esc(n.f)}</p>${n.h && !n.g.length ? `<p class="hj">${ifyll(n.h)}</p>` : ''}
  <div class="svar">${n.a.map((s, i) => `<button data-svar="${i}"><kbd>${i + 1}</kbd>${esc(s[0])}</button>`).join('')}</div></div></div>`;
}
const valjrutin = () => `<label class="byt">Starta en annan rutin<select data-byt><option value="">Välj rutin</option>${S.rutiner.map(r => `<option value="${r.id}">${esc(r.namn)}</option>`).join('')}</select></label>`;

/* ---------- Ett ärende ---------- */
/* Ett avslutat ärende visas som ett förlopp i hela bredden, från början till slut */
function forlopp(a) {
  const o = ms(a.oppnad), fa = forstaAtg(a), kvar = a.guide ? ater(a.guide) : [], tal = (v, t) => `<div><b>${v}</b><span>${t}</span></div>`;
  const rad = l => { const m = !l.k && l.text.match(/^(.+\?) (.+)$/), min = Math.round((ms(l.tid) - o) / MIN);
    return `<li class="${l.k ? 'fgjort' : m ? 'ffraga' : 'fnot'}"><time>${kl(ms(l.tid))}<small>${min < 1 ? 'start' : `+${langd(min)}`}</small></time><i></i><span>${m ? `<small>${esc(m[1])}</small>${esc(m[2])}` : esc(l.k ? l.text.replace(/^Klart: /, '') : l.text)}${l.not ? `<q>${esc(l.not)}</q>` : ''}${l.hist?.length ? `<small>Anteckningen ändrad. Tidigare: ${esc(l.hist.at(-1).not || '(tom)')}</small>` : ''}</span><em>${esc(l.av || '')}</em></li>`; };
  return `<div class="inre forlopp"><header class="topp2"><div><p class="fnr">Ärende ${a.nr}, ${dagRub(dagAv(o)).toLowerCase()}</p><h1>${esc(a.typ)}${a.plats ? ', ' + esc(a.plats) : ''}</h1></div><button class="btn" data-oppna>Öppna igen</button><button class="btn" data-exp="excel">Excel</button><button class="btn" data-exp="pdf">PDF</button></header>
  ${a.besk ? `<p class="fbesk">${esc(a.besk)}</p>` : ''}
  <div class="ftal ${a.prio === 'Hög' ? 'hog' : ''}">${tal(`${kl(o)}–${kl(ms(stangd(a)))}`, 'öppnat och avslutat')}${tal(langd(oppetI(a)), 'öppet')}${tal(fa == null ? '–' : fa < 1 ? 'Under 1 min' : langd(fa), 'till första åtgärd')}${tal(esc(a.prio), 'prioritet')}${tal(esc(a.anm || '–'), 'kom in via')}</div>
  <h2>Förloppet</h2><ol class="flinje">${a.logg.map(rad).join('')}</ol>
  ${kvar.length ? `<details class="fextra"><summary>Åtgärder som inte bockades av, ${kvar.length}</summary><ul>${kvar.map(q => `<li>${ifyll(q.t.split('|')[0].trim())}</li>`).join('')}</ul></details>` : ''}
  <details class="fextra"><summary>Ändra uppgifter</summary><div class="rutn"><label class="b4">Plats<input data-af="plats" value="${esc(a.plats)}" maxlength="80"></label><label class="b2">Prioritet<select data-af="prio">${opt(PRIO, a.prio)}</select></label><label class="b4">Vad har hänt<textarea data-af="besk" rows="2" maxlength="400">${esc(a.besk)}</textarea></label><label class="b2">Kom in via<select data-af="anm">${opt(ANMALT, a.anm)}</select></label></div></details>
  <h2>Lägg till i efterhand</h2>${logform('Lägg till')}</div>`;
}
function vArende(i) {
  const a = arende(i); if (!a) return '<div class="inre"><h1>Ärendet finns inte</h1><p><a class="btn" href="#arenden">Till alla ärenden</a></p></div>';
  if (a.stat === 'Avslutat') return forlopp(a);
  const kvar = a.guide ? ater(a.guide) : [];
  return `<div class="duo"><div class="vanster">${a.guide ? guide(a.guide, a) : `<div class="guide"><header><h2>Ingen rutin vald</h2></header>${valjrutin()}</div>`}</div>
  <div class="hoger" data-a="${a.id}"><header><h1>Ärende ${a.nr}</h1><span>öppnat ${klDag(ms(a.oppnad))}</span><span class="exph"><button class="btn liten" data-exp="excel">Excel</button> <button class="btn liten" data-exp="pdf">PDF</button></span></header>
  <div class="statusval" role="group" aria-label="Status">${STATUS.map(x => `<button data-stat="${x}" aria-pressed="${a.stat === x}">${x}</button>`).join('')}</div>
  <div class="rutn"><label class="b4">Plats<input data-af="plats" value="${esc(a.plats)}" maxlength="80"></label><label class="b2">Prioritet<select data-af="prio">${opt(PRIO, a.prio)}</select></label><label class="b4">Vad har hänt<textarea data-af="besk" rows="2" maxlength="400">${esc(a.besk)}</textarea></label><label class="b2">Kom in via<select data-af="anm">${opt(ANMALT, a.anm)}</select></label></div>
  ${`<div class="folj ${a.folj && forsenad(a) ? 'sen' : ''}"><span>${a.folj ? `Följ upp ${kl(ms(a.folj))}, ${omTid(ms(a.folj))}` : 'Ingen uppföljning satt'}</span>${[5, 10, 15, 30].map(m => `<button class="btn liten" data-folj="${m}">${m} min</button>`).join('')}</div>`}
  ${kvar.length ? `<section class="kvar"><h3>Inte avprickat</h3>${kvar.map(q => atg(q.t, q.k, '', null)).join('')}</section>` : ''}
  <section><h3>Åtgärder och anteckningar</h3>${a.guide?.s && steget(a.guide) ? '' : logform('Lägg till')}<ul class="logg">${loggLista(a)}</ul></section></div></div>`;
}

/* ---------- Alla ärenden ---------- */
let arTyp = '', arPrio = '';
/* Rubrik för en dag. Dygnet räknas från 06.00, som i schemat, så att natten hör till kvällen före. */
const dagRub = d => { const i = dagAv(Date.now()); return `${d === i ? 'I dag, ' : d === dagAv(dagStart(i) - 6 * TIM) ? 'I går, ' : ''}${d === i || d === dagAv(dagStart(i) - 6 * TIM) ? dagNamn(d).toLowerCase() : dagNamn(d)}`; };
const perDag = (l, tid) => { const m = new Map(); l.forEach(x => { const d = dagAv(ms(tid(x))); if (!m.has(d)) m.set(d, []); m.get(d).push(x); }); return [...m]; };
const iStatus = () => filter === 'oppna' ? sorterade() : S.arenden.filter(a => filter === 'alla' || a.stat === 'Avslutat').sort((a, b) => b.nr - a.nr);
function urval() {
  const q = sok.toLowerCase();
  return iStatus().filter(a => (!arTyp || a.typ === arTyp) && (!arPrio || a.prio === arPrio) && (!q || `${a.nr} ${a.typ} ${a.plats} ${a.besk} ${a.logg.map(x => `${x.text} ${x.not || ''}`).join(' ')}`.toLowerCase().includes(q)));
}
function vArenden() {
  const l = urval(), alla = iStatus(), aktiv = arTyp || arPrio || sok, antal = f => { const m = new Map(); alla.forEach(a => m.set(a[f], (m.get(a[f]) || 0) + 1)); return m; }, t = antal('typ'), p = antal('prio');
  if (arTyp && !t.has(arTyp)) t.set(arTyp, 0);
  const typer = Object.fromEntries([['', 'Alla typer'], ...[...t].sort((a, b) => a[0].localeCompare(b[0], 'sv')).map(([k, n]) => [k, `${k} (${n})`])]), prion = Object.fromEntries([['', 'Alla prioriteter'], ...[...PRIO].reverse().map(k => [k, `${k} (${p.get(k) || 0})`])]);
  const lista = !l.length ? `<p>${aktiv ? 'Inget ärende matchar ditt urval.' : 'Inga ärenden här.'}</p>` : filter === 'oppna' ? l.map(arRad).join('') : perDag(l, a => a.oppnad).map(([d, x]) => `<h2 class="dagrub">${dagRub(d)}<small>${x.length} ${x.length === 1 ? 'ärende' : 'ärenden'}</small></h2>${x.map(arRad).join('')}`).join('');
  return `<div class="inre"><header class="topp2"><h1>Ärenden</h1><a class="btn pri" href="#nytt">Nytt ärende</a></header>${arFlikar('arenden')}<div class="filter">${[['oppna', 'Öppna'], ['slut', 'Avslutade'], ['alla', 'Alla']].map(([k, n]) => `<button data-filter="${k}" aria-pressed="${filter === k}">${n} ${k === 'oppna' ? oppna().length : k === 'slut' ? S.arenden.length - oppna().length : S.arenden.length}</button>`).join('')}<input id="sok" type="search" placeholder="Sök plats, typ eller åtgärd" aria-label="Sök" value="${esc(sok)}"></div>
  <div class="arval"><select id="artyp" aria-label="Typ" class="${arTyp ? 'vald' : ''}">${opt(typer, arTyp)}</select><select id="arprio" aria-label="Prioritet" class="${arPrio ? 'vald' : ''}">${opt(prion, arPrio)}</select>${aktiv ? `<button class="btn rensaval" data-rensaval>Rensa urvalet</button>` : ''}<span class="arant">${aktiv ? `Visar ${l.length} av ${alla.length}` : ''}</span><span class="exp2">Exportera listan<button class="btn" data-exp="excel" ${l.length ? '' : 'disabled'}>Excel</button><button class="btn" data-exp="pdf" ${l.length ? '' : 'disabled'}>PDF</button></span></div><div class="arlista">${lista}</div></div>`;
}

/* ---------- Rutiner ---------- */
const vRutiner = () => { const f = S.rutiner.filter(r => r.fast).length, n = S.rutiner.length;
  return `<div class="inre"><header class="topp2"><h1>Rutiner</h1><button class="btn" data-nyrutin>Lägg till rutin</button></header>${rutFlikar('rutiner')}<p class="ing">Öppna en rutin och börja direkt. Det du bockar av och antecknar kan du sedan spara i ett nytt eller ett öppet ärende, med klockslagen kvar.</p><p class="rstatus">${f === n ? `Alla ${n} rutiner är fastställda.` : `${f ? `${f} av ${n} rutiner är fastställda, övriga` : `Alla ${n} rutiner`} är utkast tills någon hos er har granskat och fastställt dem under Ändra.`}</p><ul class="rrutor">${[...S.rutiner].sort((a, b) => a.namn.localeCompare(b.namn, 'sv')).map(r => { const u = S.utkast.find(x => x.rutin === r.id); return `<li class="${r.akut ? 'akut' : ''}"><a class="rruta" href="#rutin/${r.id}">${ikonFor(r)}<b>${esc(r.namn)}</b>${paborjad(u) ? `<small class="pab">Påbörjad ${klDag(ms(u.oppnad))}, inte sparad i ett ärende</small>` : ''}</a><span class="rfot">${r.fast ? `<em class="rfast" title="Fastställd av ${esc(r.fast)}">Fastställd</em>` : '<em class="rutk">Utkast</em>'}<a class="rand" href="#redigera/${r.id}" aria-label="Ändra ${esc(r.namn)}">Ändra</a></span></li>`; }).join('')}</ul></div>`; };
function vRutin(i) {
  if (!rutin(i)) return vRutiner(); const a = utkast(i), o = sorterade();
  return `<div class="duo"><div class="vanster">${guide(a.guide, a, true)}</div><div class="hoger"><header><h1>Inte sparat i ett ärende</h1></header><p>Avprickade åtgärder, anteckningar och klockslag följer med när du sparar.</p>
  <section class="sparutk"><div class="rutn"><label class="b6">Plats<input data-af="plats" value="${esc(a.plats)}" maxlength="80"></label><label class="b6">Vad har hänt<input data-af="besk" value="${esc(a.besk)}" maxlength="400"></label></div><p class="lagg"><button class="btn pri" data-nytt>Spara som nytt ärende</button>${paborjad(a) ? ' <button class="btn" data-rensa>Rensa och börja om</button>' : ''}</p></section>
  ${o.length ? `<section><h3>Eller spara i ett öppet ärende</h3>${o.map(x => `<button class="koppla" data-koppla="${x.id}"><b>${x.nr}</b><span>${esc(x.typ)}${x.plats ? ', ' + esc(x.plats) : ''}</span></button>`).join('')}</section>` : ''}
  <section><h3>Åtgärder och anteckningar</h3><ul class="logg">${loggLista(a)}</ul></section></div></div>`;
}
/* ---------- Tabeller och inställningar ---------- */
const opt = (o, v) => (Array.isArray(o) ? o.map(x => [x, x]) : Object.entries(o)).map(([k, n]) => `<option value="${esc(k)}" ${String(v ?? '') === k ? 'selected' : ''}>${esc(n) || 'Inte angivet'}</option>`).join('');
const TAB = {
  scener: { ny: 'Lägg till scen', gor: () => ({ namn: '' }), kol: [['namn', 'Scen', 'text', 16]] },
};
function tabell(k) {
  const t = TAB[k];
  return `<div class="tw"><table><thead><tr>${t.kol.map(c => `<th>${c[1]}</th>`).join('')}<th></th></tr></thead><tbody>${S[k].map(x => `<tr data-t="${k}" data-id="${x.id}">${t.kol.map(c => `<td><input data-f="${c[0]}" aria-label="${c[1]}" type="${c[2]}" value="${esc(x[c[0]])}" style="min-width:${c[3]}rem"></td>`).join('')}<td> <button class="btn liten" data-bort>Ta bort</button></td></tr>`).join('') || '<tr><td colspan="9">Inget inlagt ännu.</td></tr>'}</tbody></table></div><button class="btn lagg" data-ny="${k}">${t.ny}</button>`;
}
const block = (rub, txt, inne, i = '') => `<section class="block" ${i ? `id="${i}"` : ''}><h2>${rub}</h2>${txt ? `<p>${txt}</p>` : ''}${inne}</section>`;
/* Inställningar i flikar, sorterade efter vad man vill göra. Den senast öppna fliken kommer ihåg. */
const INSFLIKAR = { evenemanget: 'Evenemanget', platser: 'Platser', kopior: 'Säkerhetskopior', ovning: 'Övning', systemet: 'Systemet' };
let insFlik = (() => { try { return localStorage.getItem('sambandsskarm-insflik') || ''; } catch { return ''; } })();
const saknasPlatser = () => PLATSER.filter(p => !S.inst.platser[p]).length, insAnt = () => { const n = saknasPlatser(); return n ? `${n} saknas` : ''; };
const insRad = (rub, txt, k, enhet, attr) => `<label class="insrad"><span><b>${rub}</b><small>${txt}</small></span><span class="enh"><input data-i="${k}" value="${esc(S.inst[k])}" ${attr}>${enhet}</span></label>`;
const INSVY = {
  evenemanget: () => `${block('Namn och datum', '', `<div class="rutn"><label class="b3">Namn<input data-i="namn" value="${esc(S.inst.namn)}"></label><label class="b2">Första dagen<input data-i="start" type="date" value="${esc(S.inst.start)}"></label><label class="b1">Antal dagar<input data-i="dagar" type="number" min="1" value="${esc(S.inst.dagar)}"></label></div>`)}${block('Scener', 'Scenerna visas i den här ordningen i schemat och på översikten. Tar du bort en scen försvinner också dess spelningar.', tabell('scener'), 'scener')}${block('Påminnelser och gränser', '', insRad('Ärende utan uppföljning', 'Påminn när inget har hänt i ärendet på så här länge', 'paminn', 'min', 'type="number" min="1"') + insRad('Att göra', 'Börja blinka så här långt före', 'hallpam', 'min', 'type="number" min="0"') + insRad('Vindgräns för scener och tält', 'Vind i byarna. Står i leverantörens dokumentation', 'vind', 'm/s', 'inputmode="decimal"'))}`,
  platser: () => `${block('Platser och avstånd i rutinerna', 'Guiden skriver ut uppgifterna i åtgärderna. Ett tomt fält står som Saknas.', `<div class="rutn">${PLATSER.map(p => `<label class="b3">${p[0].toUpperCase() + p.slice(1)}<input data-pl="${p}" value="${esc(S.inst.platser[p])}" placeholder="Saknas" class="${S.inst.platser[p] ? '' : 'saknas'}"></label>`).join('')}</div>`)}${block('Fler snabbval i nytt ärende', 'Scenerna och platserna ovan visas redan som knappar när ett nytt ärende skapas. Lägg till fler här, en per rad.', `<textarea data-snabbpl rows="5" aria-label="Fler platser för snabbval, en per rad" placeholder="Entré 1&#10;Entré 2&#10;Serveringen">${esc((S.inst.snabbplatser || []).join('\n'))}</textarea>`)}`,
  kopior: () => `<div class="kopstatus"></div>${block('Gå tillbaka till en tidigare kopia', 'Kopior tas automatiskt var tionde minut när något har ändrats, och före varje uppdatering, tömning och inläsning.', '<div class="koplista"></div>')}${block('Mapp på datorn', '', filPanel())}${block('Flytta till en annan dator', 'Spara allt till en fil och läs in den på den andra datorn. Filen innehåller även era rutiner.', '<p><button class="btn" data-export>Spara till fil</button> <button class="btn" data-import>Läs in från fil</button></p><input type="file" id="fil" accept=".json" hidden>')}${LAGRING && localStorage.getItem('sambandsskarm-raddad') ? block('Räddad kopia', 'Vid ett tillfälle gick sparade uppgifter inte att läsa. De finns kvar i den här kopian.', '<p><button class="btn" data-raddad>Ladda ner kopian</button></p>') : ''}`,
  ovning: () => ovningBlock(),
  systemet: () => `${systemBlock()}${block('Kortkommandon', 'Tangenterna fungerar när markören inte står i ett textfält. Tryck ? var som helst för att se dem.', `<p><button class="btn" data-kortk>Visa kortkommandona</button></p>`)}${block('Väder och VMA', '', `${Object.entries(KALLA).map(([k, q]) => `<p>${q.namn}: ${live[k]?.ok ? `hämtat ${klDag(live[k].ok)}${farsk(k) ? '' : ', för gammalt'}` : 'inte hämtat'}${live[k]?.fel ? ', senaste försöket misslyckades' : ''}</p>`).join('')}<p class="lagg"><button class="btn" data-hamta>Hämta nu</button></p>`)}${block('Version', '', `<p>${VERSION}</p>`)}${block('Börja om', 'Tömmer schema, ärenden, loggbok och namnen på dem som har rollerna. Rutiner, roller, platser och evenemangets namn finns kvar.', '<p><button class="btn" data-tom>Töm allt</button> <button class="btn" data-ex>Läs in exempeldata</button></p>')}${block('Radera allt från datorn', 'Använd efter evenemanget eller när datorn ska lämnas vidare. Till skillnad från Töm allt raderas även säkerhetskopiorna i webbläsaren, och det går inte att ångra.', '<p><button class="btn fara" data-radera>Radera allt från datorn</button></p>')}` };
function vInst(i) {
  const f = INSVY[i] ? i : INSVY[insFlik] ? insFlik : 'evenemanget'; if (f !== insFlik) { insFlik = f; try { localStorage.setItem('sambandsskarm-insflik', f); } catch { } }
  return `<div class="inre"><h1>Inställningar</h1>${S.exempel ? '<p class="exrad">Exempeldata visas. <button class="btn liten" data-tom>Töm och börja med egna uppgifter</button></p>' : ''}<nav class="underflik" aria-label="Inställningar">${Object.entries(INSFLIKAR).map(([k, n]) => `<a href="#installningar/${k}" ${k === f ? 'aria-current="page"' : ''}>${n}${k === 'platser' ? `<em class="insant">${insAnt()}</em>` : ''}</a>`).join('')}</nav><div class="ins">${INSVY[f]()}</div></div>`;
}
const KORT = [['N', 'Nytt ärende'], ['L', 'Anteckna i loggboken'], ['U', 'Utrop'], ['1–9', 'Svara på frågan i guiden'], ['Esc', 'Lämna ett fält, eller gå till översikten'], ['?', 'Visa kortkommandona']];
function visaKortkommandon() { $('.dlg')?.remove(); const d = document.createElement('dialog'); d.className = 'dlg kortk'; d.innerHTML = `<div><h2>Kortkommandon</h2><p>Fungerar när markören inte står i ett textfält.</p><dl>${KORT.map(([k, t]) => `<div><dt><kbd>${k}</kbd></dt><dd>${t}</dd></div>`).join('')}</dl><p><button class="btn pri" data-nej>Stäng</button></p></div>`; document.body.append(d); d.onclick = e => { if (e.target.closest('[data-nej]') || e.target === d) d.close(); }; d.onclose = () => d.remove(); d.showModal(); }
function vLage() { $('.dlg')?.remove(); const d = document.createElement('dialog'); d.className = 'dlg'; d.innerHTML = `<div><h2>Meddelande från staben</h2><label>Meddelandet visas på översikten<input id="medd" value="${esc(S.medd)}" maxlength="160"></label><p><button class="btn pri" data-ok>Spara</button> <button class="btn" data-nej>Avbryt</button></p></div>`; document.body.append(d); d.onkeydown = e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') d.close('ok'); }; d.onclick = e => { if (e.target.closest('[data-ok]')) return d.close('ok'); if (e.target.closest('[data-nej]')) return d.close('');}; d.onclose = () => { if (d.returnValue === 'ok') { const m = $('#medd', d).value.trim(); if (m !== S.medd) { S.medd = m; S.meddTid = m ? iso() : ''; } spara(); rita(); } d.remove(); }; d.showModal(); }

/* ---------- Rita ---------- */
const VY = { '': vOversikt, nytt: vNytt, arende: vArende, arenden: vArenden, rutiner: vRutiner, rutin: vRutin, redigera: vRedigera, schema: vSchema, logg: vLogg, rapport: vRapport, analys: vAnalys, overlamning: vOverlamning, utrop: vUtrop, vader: vVader, ovning: vOvning, org: vOrg, installningar: vInst };
let forra = '', ritad = '', nere = false, vantar = false;
function rita(tyst) {
  const [v, i] = vag(), f = document.activeElement, skriver = f && $('#sida').contains(f) && /INPUT|TEXTAREA|SELECT/.test(f.tagName);
  ritaRad(); if (tyst && nere) { vantar = true; return; } if (tyst && (skriver || (v && !['arende', 'arenden', 'org'].includes(v)))) return;
  const duk = $('#duk'); if (duk) { ed.x = rutt === forra ? duk.scrollLeft : 0; ed.y = rutt === forra ? duk.scrollTop : 0; }
  const nyckel = rutt, samma = nyckel === forra, y = $('#sida').scrollTop, ly = $('.lista')?.scrollTop, hy = $('.dhoger')?.scrollTop, orull = ['.orgvanster', '.orgpanel'].map(q => $(q)?.scrollTop), sbx = $('.sbram')?.scrollLeft;
  const fk = samma && f && $('#sida').contains(f) ? (f.id ? '#' + f.id : [...f.attributes].filter(a => a.name.startsWith('data-')).map(a => `[${a.name}="${CSS.escape(a.value)}"]`).join('')) : '', rid = f?.closest?.('[data-id]')?.dataset.id;
  matt(); const delad = form === 'bred' && innerWidth >= 1500 && ['nytt', 'arende', 'rutin'].includes(v) && (v !== 'arende' || arende(i)); document.body.classList.toggle('dela', delad);
  /* Bakgrundsuppdateringar byter bara ut sidan om något, eller fönstrets storlek, har ändrats */
  try { const html = delad ? `<div class="delad"><div class="dvanster">${vOversikt()}</div><div class="dhoger"><a class="dstang" href="#oversikt">Stäng</a>${VY[v](i)}</div></div>` : (VY[v] || vOversikt)(i); nu = `${innerWidth} ${innerHeight} ${html}`; if (tyst && samma && nu === ritad) return; ritad = nu; $('#sida').innerHTML = html; if (delad && v === 'arende') $(`.dvanster a.ar[href="#arende/${CSS.escape(i)}"]`)?.classList.add('aktiv'); } catch (f) { console.error(f); ritad = ''; $('#sida').innerHTML = '<div class="inre"><h1>Sidan gick inte att visa</h1><p class="ing">Dina uppgifter är kvar. Gå till översikten, eller spara en fil under Inställningar.</p></div>'; return; } document.title = `${oppna().length ? `(${oppna().length}) ` : ''}${FLIKAR.find(x => x[0] === v)?.[1] || (v === 'arende' ? 'Ärende ' + (arende(i)?.nr ?? '') : 'Sambandscentral')}`;
  ovningRad(); kanter(); if (v === 'redigera') { ritaFlode(); $('#duk')?.scrollTo(ed.x, ed.y); } if (v === 'org') { orgEfter(); if (sbx && $('.sbram')) $('.sbram').scrollLeft = sbx; const [a, b] = orull; if (a && $('.orgvanster')) $('.orgvanster').scrollTop = a; if (b && samma && $('.orgpanel')) $('.orgpanel').scrollTop = b; } if (!v || delad) passa(); if (v === 'installningar') visaKopior(); if (samma) { $('#sida').scrollTop = y; if (hy && $('.dhoger')) $('.dhoger').scrollTop = hy; if (ly && $('.lista')) $('.lista').scrollTop = ly; if (fk) try { $((rid ? `[data-id="${rid}"] ` : '') + fk)?.focus({ preventScroll: true }); } catch { } }
  else { $('#sida').scrollTop = 0; if (v === 'nytt') $('#nplats').focus(); if (v === 'schema' && i) $('#' + CSS.escape(i))?.scrollIntoView(); }
  forra = nyckel;
}
function toast(text, gor) { $('.toast')?.remove(); const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.innerHTML = `<span>${esc(text)}</span>${gor ? '<button>Ångra</button>' : ''}`; if (gor) $('button', d).onclick = () => { gor(); d.remove(); }; document.body.append(d); setTimeout(() => d.remove(), gor ? 12000 : 4500); }
/* Ångra återställer bara den del som ändrades, så att annat som hunnit registreras ligger kvar */
const angerbart = (text, ...del) => { const f = JSON.stringify(del.length ? Object.fromEntries(del.map(k => [k, S[k]])) : S); return () => toast(text, () => { S = del.length ? { ...S, ...JSON.parse(f) } : JSON.parse(f); spara(); rita(); }); };
const ladda = (namn, text, typ) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: typ })); a.download = namn; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
const stampel = () => lok(Date.now()).replace('T', '-').replace(':', '');
function avsluta(a) { const v = angerbart(`Ärende ${a.nr} är avslutat.`, 'arenden'); a.stat = 'Avslutat'; a.folj = ''; logga(a, 'Ärendet avslutat'); spara(); ga(''); v(); }

function klick(e) {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset, [v, vi] = vag(), a = v === 'arende' ? arende(vi) : v === 'rutin' ? S.utkast.find(x => x.rutin === vi) : null, g = a?.guide;
  const tr = b.closest('tr[data-id]'), rad = tr && S[tr.dataset.t].find(x => x.id === tr.dataset.id), klar = () => { spara(); rita(); };
  if ('lage' in d) return vLage(); if ('kortk' in d) return visaKortkommandon(); if ('logg' in d) return anteckna(); if ('ed' in d) return edKlick(b); if (v === 'org' && orgKlick(d)) return;
  if ('skapa' in d) { const n = skapa(d.skapa, $('#nplats').value.trim(), $('#nbesk').value.trim(), $('#nanm').value); ny = { plats: '', besk: '', anm: 'Radio' }; spara(); return ga('arende/' + n.id); }
  if ('svar' in d) { svara(g, +d.svar, a); spara(); rita(); $('#sida').scrollTop = 0; return; }
  if ('back' in d) { const i = +d.back < 0 ? g.vag.length - 1 : +d.back, [r, s] = g.vag[i]; g.vag = g.vag.slice(0, i); g.r = r; g.s = s; if (a) { logga(a, `Gick tillbaka till: ${steget(g)?.f || ''}`); intrade(a); spara(); } return rita(); }
  if ('gor' in d) { const [r, s, i] = d.gor.split(':'), x = rutin(r)?.steg.find(n => n.id === s), t = x?.g[x.gi.indexOf(i)] || ''; if (g.gjort[d.gor]) { delete g.gjort[d.gor]; logga(a, `Ångrat: ${rent(t)}`); } else bocka(a, d.gor, t); return klar(); }
  if ('nytt' in d || 'koppla' in d) { const n = sparaUtkast(a, d.koppla && arende(d.koppla)); spara(); ga('arende/' + n.id); return toast(`Sparat i ärende ${n.nr}.`); }
  if ('rensa' in d) { const u = angerbart('Rensat.', 'utkast'); S.utkast = S.utkast.filter(x => x !== a); klar(); $('#sida').scrollTop = 0; return u(); }
  if ('stang' in d) return avsluta(a);
  if ('vantar' in d) { a.stat = 'Väntar'; a.folj = new Date(Date.now() + 15 * MIN).toISOString(); logga(a, 'Rutinen klar, ärendet hålls öppet'); return klar(); }
  if ('oppna' in d) { a.stat = 'Pågår'; logga(a, 'Ärendet öppnat igen'); return klar(); }
  if ('stat' in d) { if (d.stat === a.stat) return; if (d.stat === 'Avslutat') return avsluta(a); a.stat = d.stat; logga(a, `Status: ${d.stat.toLowerCase()}`); return klar(); }
  if ('folj' in d) { a.folj = new Date(Date.now() + d.folj * MIN).toISOString(); a.upd = iso(); return klar(); }
  if ('hklar' in d) { const h = S.hall.find(x => x.id === d.hklar), u = angerbart(`Klart: ${h.namn}`, 'hall'); h.klar = iso(); klar(); return u(); }
  if ('ny' in d) { const n = { id: id(), ...TAB[d.ny].gor() }; S[d.ny].push(n); klar(); return $(`tr[data-id="${n.id}"] input`)?.focus(); }
  if ('bort' in d) { const t = tr.dataset.t, u = angerbart('Borttaget.', t, ...(t === 'scener' ? ['spel'] : [])); S[t] = S[t].filter(x => x !== rad); if (t === 'scener') S.spel = S.spel.filter(q => q.sc !== rad.id); klar(); return u(); }
  if ('rensaval' in d) { arTyp = arPrio = sok = ''; return rita(); } if ('filter' in d) { filter = d.filter; return rita(); } if ('exp' in d) { const l = a ? [a] : urval().sort((x, y) => x.nr - y.nr); if (!l.length) return toast('Det finns inga ärenden att exportera här.'); try { exporten[d.exp](l); } catch (f) { console.error(f); toast('Exporten misslyckades. Försök igen eller spara till fil under Inställningar.'); } return; }
  if ('nyrutin' in d) { const r = { id: 'r' + id(), namn: 'Ny rutin', typ: 'Övrigt', fast: '', steg: [{ ...nySteg([['Klart', 'slut']]), id: 'start', f: 'Vad har hänt?' }] }; S.rutiner.push(r); spara(); return ga('redigera/' + r.id); }
  if ('rbort' in d) { if (S.rutiner.length < 2) return toast('Det måste finnas minst en rutin.'); const u = angerbart('Rutinen är borttagen.', 'rutiner'); S.rutiner = S.rutiner.filter(r => r.id !== d.rbort); spara(); ga('rutiner'); return u(); }
  if ('export' in d) return ladda(`sambandscentral-${stampel()}.json`, JSON.stringify(S, null, 1), 'application/json');
  if ('raddad' in d) return ladda(`raddad-${stampel()}.json`, localStorage.getItem('sambandsskarm-raddad'), 'application/json');
  if ('import' in d) return $('#fil').click();
  if ('radera' in d) return raderaAllt();
  if ('tom' in d) { if (!S.exempel && !d.ja) return fraga('Töm allt?', `<p>Det här tas bort: ${S.arenden.length} ärenden, ${S.logg.length} rader i loggboken, ${S.spel.length} spelningar, ${S.hall.length} saker att göra, scenerna och namnen på dem som har rollerna.</p><p>En säkerhetskopia tas först och finns kvar i webbläsaren.</p>`, 'Avbryt', 'Töm allt').then(ja => { if (ja) { b.dataset.ja = '1'; b.click(); delete b.dataset.ja; } }); taKopia('Före tömning'); const u = angerbart('Allt är tömt.'), o = S; S = { ...tomt(), inst: { ...o.inst, start: '' }, rutiner: o.rutiner, org: o.org.map(n => ({ ...n, res: '', namn: '', tel: '', ...(o.exempel ? { tg: {}, kanal: '', tfnNas: false } : {}) })), talgrupper: o.exempel ? nyaTalgrupper() : o.talgrupper }; klar(); return u(); }
  if ('ex' in d) { if (!S.exempel && !d.ja) return fraga('Ersätta era uppgifter med exempeldata?', '<p>Schema, ärenden, loggbok och organisation byts ut. En säkerhetskopia tas först.</p>', 'Avbryt', 'Läs in exempeldata').then(ja => { if (ja) { b.dataset.ja = '1'; b.click(); delete b.dataset.ja; } }); taKopia('Före exempeldata'); const u = angerbart('Exempeldata har ersatt dina uppgifter.'), o = S; S = { ...exempel(), rutiner: o.rutiner }; S.arenden.forEach(a => { if (!steget(a.guide)) a.guide = null; }); klar(); return u(); }
  if ('hamta' in d) { b.textContent = 'Hämtar…'; hamta(true).then(() => rita()); }
}
function krock(t, r) { if (t !== 'spel') return; if (ms(r.e) <= ms(r.a)) return toast('Sluttiden ligger före starttiden. Kontrollera datumet.'); const k = S.spel.find(g => g !== r && g.sc === r.sc && ms(g.a) < ms(r.e) && ms(g.e) > ms(r.a)); if (k) toast(`Krockar med ${k.artist || 'en annan spelning'} på samma scen.`); }
function andra(e) {
  const t = e.target, d = t.dataset, [v, vi] = vag(), tr = t.closest('tr[data-id]');
  if (t.id === 'artyp') { arTyp = t.value; return rita(); } if (t.id === 'arprio') { arPrio = t.value; return rita(); }
  if (t.id === 'fil') { const f = t.files[0]; t.value = ''; f?.text().then(x => { let n = null; try { n = stada(JSON.parse(x)); } catch { } if (!n) return toast('Filen gick inte att läsa. Välj en fil som sparats härifrån.'); taKopia('Före inläsning'); const u = angerbart('Filen är inläst.'); S = n; spara(); rita(); u(); }); return; }
  if (tr && d.f) { const r = S[tr.dataset.t].find(x => x.id === tr.dataset.id); if (r) { r[d.f] = t.value; spara(); } return; }
  if (d.not) { const a = v === 'arende' ? arende(vi) : S.utkast.find(x => x.rutin === vi), l = a && notis(a, d.not); if (!l) return; const ny = t.value.trim(); if (ny === (l.not || '')) return; if (l.not) l.hist = [...(l.hist || []), { tid: iso(), not: l.not, ...(opIni() ? { av: opIni() } : {}) }]; l.not = ny; a.upd = iso(); spara(); $('.logg').innerHTML = loggLista(a); return; }
  if (v === 'rutin') { const a = S.utkast.find(x => x.rutin === vi); if (a && d.af) { a[d.af] = t.value.trim(); spara(); } return; }
  if (v === 'arende') { const a = arende(vi); if (d.af) { const fore = a[d.af] || '', ny = t.value.trim(); a[d.af] = ny; if (d.af === 'prio') logga(a, `Prioritet: ${t.value.toLowerCase()}`); else if (fore && fore !== ny) logga(a, `Ändrat ${{ plats: 'plats', besk: 'vad som har hänt', anm: 'kom in via' }[d.af] || d.af}: ”${fore}” till ”${ny || '(tomt)'}”`); a.upd = iso(); spara(); ritaRad(); if (d.af === 'prio') rita(); } if ('byt' in d && t.value) { starta(a, t.value); logga(a, `Startade rutinen ${rutin(t.value).namn}`); spara(); rita(); } return; }
  if (v === 'redigera') return edAndra(t);
  if (v === 'org' && orgAndra(t)) return;
  if (d.i === 'vind') { const v = parseFloat(String(t.value).replace(',', '.')); S.inst.vind = v > 0 ? v : ''; t.value = S.inst.vind; spara(); return; } if (d.i) { const n = ['dagar', 'paminn', 'hallpam'].includes(d.i) ? num(t.value) : t.value; if (n == null) { t.value = S.inst[d.i]; return; } S.inst[d.i] = n; spara(); } if (d.pl) { S.inst.platser[d.pl] = t.value.trim(); t.classList.toggle('saknas', !S.inst.platser[d.pl]); const m = $('.insant'); if (m) m.textContent = insAnt(); spara(); }
}

/* ---------- Start ---------- */
las(); matt();
$('#sida').addEventListener('click', klick); $('#sida').addEventListener('change', andra);
$('#sida').addEventListener('input', e => { if (e.target.id === 'sok') { sok = e.target.value; rita(); const s = $('#sok'); s.focus(); s.setSelectionRange(sok.length, sok.length); } if (e.target.id === 'nplats') ny.plats = e.target.value; if (e.target.id === 'nbesk') ny.besk = e.target.value; if (e.target.id === 'nanm') ny.anm = e.target.value; });
function anteckna() { const f = $('#logtext'), t = f?.value.trim(), [v, vi] = vag(), a = v === 'rutin' ? S.utkast.find(x => x.rutin === vi) : arende(vi); if (!t || !a) return f?.focus(); logga(a, t); a.logg.at(-1).egen = 1; if (a.stat === 'Ny') a.stat = 'Pågår'; f.value = ''; spara(); rita(); $('#logtext')?.focus(); }
$('#sida').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'logtext') { e.preventDefault(); anteckna(); } });
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (h !== rutt) { rutt = h; rita(); } });
addEventListener('click', e => { const a = e.target.closest?.('a[href^="#"]'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return; e.preventDefault(); ga(a.getAttribute('href').slice(1)); });
/* Bakgrundsuppdateringar väntar tills ett pågående klick är klart */
addEventListener('pointerdown', () => { nere = true; }, true);
for (const h of ['pointerup', 'pointercancel', 'blur']) addEventListener(h, () => setTimeout(() => { nere = false; if (vantar) { vantar = false; rita(true); } }), true);
addEventListener('resize', () => { rita(true); if (vag()[0] === 'redigera') { matt(); ritaFlode(); } });
$('#sida').addEventListener('focusin', e => { if (vag()[0] === 'redigera' && (e.target.dataset.e || e.target.dataset.rf)) ed.pre = JSON.stringify(S.rutiner); });
$('#sida').addEventListener('input', e => { if (vag()[0] === 'redigera') edSkriv(e.target); });
$('#sida').addEventListener('keydown', e => { if (vag()[0] === 'redigera') edTangent(e); });
$('#sida').addEventListener('pointerdown', edPek);
addEventListener('storage', e => { if (e.key === NYCKEL || e.key === LIVE) { las(); const f = document.activeElement; rita(/INPUT|TEXTAREA|SELECT/.test(f?.tagName)); } });
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || $('dialog[open]')) return; if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) { if (e.key === 'Escape') e.target.blur(); return; } if (e.key === '?') { e.preventDefault(); return visaKortkommandon(); } if (/^[1-9]$/.test(e.key)) { const b = $(`[data-svar="${e.key - 1}"]`); if (b) { const t = b.textContent.replace(/^\d/, '').trim(); b.click(); toast(`Svar: ${t}`, () => $('[data-back="-1"]')?.click()); } } else if (e.key === 'n') { e.preventDefault(); ga('nytt'); } else if (e.key === 'l') { e.preventDefault(); ga('logg'); setTimeout(() => $('#lgtext')?.focus()); } else if (e.key === 'u') { e.preventDefault(); ga('utrop'); } else if (e.key === 'Escape') { if (['arende', 'rutin', 'nytt', 'redigera'].includes(vag()[0]) && Date.now() - escSist > 1500) { escSist = Date.now(); return toast('Tryck Esc igen för att gå till översikten.'); } ga(''); } });
let escSist = 0;
rita(); document.fonts?.ready.then(() => { ritad = ''; rita(true); ritaFlode(); }); hamta();
let sist = ''; setInterval(() => { const k = kl(Date.now()); if (k !== sist) { sist = k; rita(true); } }, 1000); setInterval(() => hamta(), 30000);

/* Flytta schemat på översikten: knappar, mushjul eller dra i sidled */
$('#sida').addEventListener('click', e => { const b = e.target.closest?.('[data-tl],[data-tltill]'); if (!b) return; e.preventDefault(); if (b.dataset.tltill) tlTill(+b.dataset.tltill); else if (+b.dataset.tl === 0) tlFlytta(null); else { tlSatt(tlPx - +b.dataset.tl * tlBar() / 2, true); clearTimeout(tlVila); tlVila = setTimeout(tlKlar, 360); } });
/* Mjuk förflyttning: linjen flyttas med transform och ritas om först när rörelsen är klar */
let tlPx = 0, tlRam = 0, tlVila = 0, tlDra = null;
const tlBar = () => $('.prog .bana')?.getBoundingClientRect().width || 1;
const tlSatt = (px, anim) => { tlPx = Math.max(-tlBar() * .95, Math.min(tlBar() * .95, px)); cancelAnimationFrame(tlRam); tlRam = requestAnimationFrame(() => { alla$('.prog .spar').forEach(s => { s.style.transition = anim ? 'transform .35s ease' : ''; s.style.transform = `translateX(${tlPx}px)`; }); $('.prog .tid')?.classList.toggle('rors', !!tlPx); }); };
const tlKlar = () => { clearTimeout(tlVila); if (!tlPx) return; const d = -tlPx / tlBar() * tlBredd(); tlPx = 0; tlSkift = Math.round((tlSkift + d) / (5 * MIN)) * 5 * MIN; tlRord = Date.now(); ritaTid(); };
$('#sida').addEventListener('wheel', e => { const t = e.target.closest?.('.prog .tidram'); if (!t) return; e.preventDefault(); const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; tlSatt(tlPx - d * (e.deltaMode === 1 ? 16 : 1)); clearTimeout(tlVila); if (Math.abs(tlPx) > tlBar() * .8) tlKlar(); else tlVila = setTimeout(tlKlar, 220); }, { passive: false });
$('#sida').addEventListener('pointerdown', e => { const t = e.target.closest?.('.prog .tidram'); if (!t || e.button || e.target.closest('button')) return; tlKlar(); tlDra = { x: e.clientX, rord: false }; });
addEventListener('pointermove', e => { if (!tlDra) return; const dx = e.clientX - tlDra.x; if (!tlDra.rord && Math.abs(dx) < 6) return; tlDra.rord = true; document.body.classList.add('drartid'); if (Math.abs(dx) > tlBar() * .9) { tlSatt(dx); tlKlar(); tlDra.x = e.clientX; return; } tlSatt(dx); });
addEventListener('pointerup', () => { if (tlDra?.rord) { const stopp = ev => { ev.preventDefault(); ev.stopImmediatePropagation(); }; addEventListener('click', stopp, { capture: true, once: true }); setTimeout(() => removeEventListener('click', stopp, true), 60); tlKlar(); } tlDra = null; document.body.classList.remove('drartid'); });

/* Sparad kopia av sidan så att den öppnas även utan nät */
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost') && window.top === window) navigator.serviceWorker.register('sw.js').catch(() => {});
const natet = () => { const p = $('.natfel'); if (p) p.hidden = navigator.onLine; }; addEventListener('online', natet); addEventListener('offline', natet); setTimeout(natet, 0);
