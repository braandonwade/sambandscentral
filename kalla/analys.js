/* ---------- Analys för utvärdering ----------
   Svarar på fyra frågor: hanterades det viktigaste först, när var trycket störst, vad band resurser
   och vilka ärenden ska gås igenom. Allt räknas fram här i webbläsaren med fasta regler. */
let anGrans = 5;
const AN_FA = 20; /* färre ärenden än så i en jämförelse ger en varning */
const anTal = n => String(Math.round(n * 10) / 10).replace('.', ',');
const anAnt = (n, en, fl) => `${n} ${n === 1 ? en : fl}`;
const anPro = (n, av) => av ? Math.round(100 * n / av) : 0;

function analysData() {
  const r = rapportData(), nu = Date.now();
  const ar = r.ar.map((a, i) => {
    const o = ms(a.oppnad), stangt = a.stat === 'Avslutat', fa = r.fa[i], oppet = oppetI(a);
    /* Ett ärende som nyss har öppnats är inte sent bara för att ingen har hunnit skriva något */
    return { a, o, slut: stangt ? Math.max(o, ms(stangd(a))) : nu, stangt, fa, oppet, sen: fa != null && fa > anGrans, utan: fa == null && (stangt || oppet > anGrans) };
  });
  const prio = [...PRIO].reverse().map(p => { const l = ar.filter(x => x.a.prio === p), m = l.filter(x => x.fa != null); return { p, l, m, sena: m.filter(x => x.sen).length, utan: l.filter(x => x.utan).length, med: median(m.map(x => x.fa)) }; });
  const typer = [...ar.reduce((m, x) => m.set(x.a.typ, [...(m.get(x.a.typ) || []), x]), new Map())].map(([namn, l]) => { const s = l.filter(x => x.stangt); return { namn, l, sena: l.filter(x => x.sen).length, med: median(s.map(x => x.oppet)), summa: s.reduce((t, x) => t + x.oppet, 0), klara: s.length }; }).sort((a, b) => b.summa - a.summa || b.l.length - a.l.length);
  const dagar = perDag(ar, x => x.a.oppnad).map(([d, l]) => ({ d, l, ...anTryck(d, l) })).sort((a, b) => a.d < b.d ? -1 : 1);
  const folj = ar.filter(x => x.sen || x.utan || x.oppet > 60).sort((x, y) => PRIO.indexOf(y.a.prio) - PRIO.indexOf(x.a.prio) || (y.fa ?? 1e9) - (x.fa ?? 1e9) || x.a.nr - y.a.nr);
  return { r, ar, prio, typer, dagar, folj, summa: typer.reduce((t, x) => t + x.summa, 0) };
}

/* Ett dygn timme för timme: nya ärenden, sena ärenden och hur många som var öppna samtidigt */
function anTryck(d, l) {
  const fran = Math.floor(Math.min(...l.map(x => x.o)) / TIM) * TIM, dygnSlut = dagStart(d) + (24 + DAGBRYT) * TIM, till = Math.min(dygnSlut, Math.ceil((Math.max(...l.map(x => x.o)) + 1) / TIM) * TIM);
  const punkter = l.flatMap(x => [[x.o, 1], ...(x.stangt ? [[x.slut, -1]] : [])]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const tim = []; for (let t = fran; t < till; t += TIM) { const n = l.filter(x => x.o >= t && x.o < t + TIM); tim.push({ t, n: n.length, sena: n.filter(x => x.sen).length, oppna: 0 }); }
  let nu = 0, i = 0, topp = { n: 0, t: fran };
  for (const h of tim) { h.oppna = nu; while (i < punkter.length && punkter[i][0] < h.t + TIM) { nu += punkter[i][1]; if (nu > h.oppna) h.oppna = nu; if (nu > topp.n) topp = { n: nu, t: punkter[i][0] }; i++; } }
  return { fran, till, tim, topp };
}

/* ---------- Svaren i korthet ---------- */
function anSvar(d) {
  const ut = [], [hog, ...ovr] = d.prio, om = ovr.flatMap(x => x.m), omSena = ovr.reduce((t, x) => t + x.sena, 0);
  if (hog.m.length) {
    const a = anPro(hog.sena, hog.m.length), b = anPro(omSena, om.length);
    ut.push(`<b>${hog.sena} av ${hog.m.length}</b> ärenden med hög prioritet väntade längre än ${anGrans} minuter på en första åtgärd${om.length ? `. Det är ${a} procent, mot ${b} procent för övriga` : ''}.`);
  } else ut.push('Det finns inga ärenden med hög prioritet och en noterad åtgärd.');
  const utan = d.ar.filter(x => x.utan).length; if (utan) ut.push(`<b>${anAnt(utan, 'ärende', 'ärenden')}</b> saknar noterad åtgärd. Tiden till åtgärd går därför inte att räkna ut för ${utan === 1 ? 'det' : 'dem'}.`);
  const h = d.dagar.flatMap(x => x.tim.map(t => ({ ...t, d: x.d }))).sort((a, b) => b.n - a.n)[0], t = d.dagar.map(x => ({ ...x.topp, d: x.d })).sort((a, b) => b.n - a.n)[0], dag = x => d.dagar.length > 1 ? `${dagNamn(x).toLowerCase()} ` : '';
  if (h) ut.push(`Flest ärenden kom <b>${dag(h.d)}${kl(h.t)}–${kl(h.t + TIM)}</b> (${h.n}). Som mest var <b>${anAnt(t.n, 'ärende öppet', 'ärenden öppna')}</b> samtidigt, ${dag(t.d)}klockan ${kl(t.t)}.`);
  const s = d.typer[0]; if (s?.summa) ut.push(`<b>${esc(s.namn)}</b> tog mest tid, ${anPro(s.summa, d.summa)} procent av all tid som ärenden var öppna.`);
  return ut;
}

/* ---------- Diagrammen ---------- */
const anTips = x => esc(`Ärende ${x.a.nr}: ${x.a.typ}${x.a.plats ? ', ' + x.a.plats : ''}. ${x.fa < 1 ? 'Under 1' : x.fa} min till åtgärd, prioritet ${x.a.prio.toLowerCase()}`);
function anPrickar(d) {
  const TAK = Math.max(15, anGrans + 5), kol = Array.from({ length: TAK + 2 }, (_, i) => i), i = x => Math.min(x.fa, TAK + 1);
  const hogst = Math.max(1, ...d.prio.flatMap(p => kol.map(k => p.m.filter(x => i(x) === k).length)));
  return `<div class="anprick" style="--dot:${Math.max(.22, Math.min(.75, 11 / hogst)).toFixed(3)}rem">${d.prio.map(p => `<div class="anprad"><div class="anpnamn"><b>${p.p}</b><span>${anAnt(p.l.length, 'ärende', 'ärenden')}</span><span>${p.med == null ? '' : `median ${anTal(p.med)} min`}</span>${p.m.length ? `<span class="${p.sena ? 'ansen' : ''}">${p.sena} sena, ${anPro(p.sena, p.m.length)} %</span>` : ''}</div>
    <div class="ankol">${kol.map(k => `<div class="${k === anGrans ? 'angr' : ''}">${p.m.filter(x => i(x) === k).map(x => `<a href="#arende/${x.a.id}" tabindex="-1" title="${anTips(x)}" class="${x.sen ? 'sen' : ''}"></a>`).join('')}</div>`).join('')}</div></div>`).join('')}
    <div class="anprad anaxel"><span></span><div class="ankol">${kol.map(k => `<div>${k > TAK ? `>${TAK}` : k === 0 ? '<1' : k === 1 || k % 5 === 0 ? k : ''}</div>`).join('')}</div></div></div>
    <p class="anforkl"><span><i></i>I tid</span><span><i class="sen"></i>Efter gränsen</span><span>Minuter till första åtgärd. En prick är ett ärende, klicka för att öppna det.</span></p>`;
}
function anDygn(x, d) {
  const L = x.till - x.fran, pos = t => (Math.max(x.fran, Math.min(x.till, t)) - x.fran) / L * 100, maxN = Math.max(1, ...d.dagar.flatMap(q => q.tim.map(h => h.n))), maxO = Math.max(1, ...d.dagar.flatMap(q => q.tim.map(h => h.oppna)));
  const inom = t => t >= x.fran && t < x.till, spel = S.scener.map(c => [c.namn, S.spel.filter(g => g.sc === c.id && ms(g.a) < x.till && ms(g.e) > x.fran)]).filter(([, l]) => l.length);
  const hand = [...(S.pass || []).slice(1).map(p => [ms(p.fran), 'Operatörsbyte', 'byte']), ...d.r.lg.filter(l => /^Utrop uppläst/.test(l.text)).map(l => [ms(l.tid), l.text, 'utrop'])].filter(([t]) => inom(t)).sort((a, b) => a[0] - b[0]);
  const rad = (namn, html, k = '') => `<div class="antrad ${k}"><span>${namn}</span><div>${html}</div></div>`;
  return `<div class="andygn">${d.dagar.length > 1 ? `<h3>${esc(dagNamn(x.d))}</h3>` : ''}
    ${rad('Nya ärenden', x.tim.map(h => `<div class="anstol" title="${kl(h.t)}–${kl(h.t + TIM)}: ${h.n} nya, varav ${h.sena} sena"><b>${h.n || ''}</b><i style="height:${h.n / maxN * 6.5}rem"><u style="height:${h.n ? h.sena / h.n * 100 : 0}%"></u></i></div>`).join(''), 'anhog')}
    ${rad('Öppna samtidigt, som mest', x.tim.map(h => `<div class="anvarm ${h.oppna / maxO > .55 ? 'mork' : ''}" style="--v:${Math.round(h.oppna / maxO * 100)}%">${h.oppna}</div>`).join(''))}
    ${spel.map(([n, l]) => rad(esc(n), l.map(g => `<em class="anspel ${g.klass || 'ej'}" style="left:${pos(ms(g.a))}%;width:${pos(ms(g.e)) - pos(ms(g.a))}%" title="${esc(`${g.artist || 'Namn saknas'}, ${tidTxt(ms(g.a), ms(g.e))}`)}">${esc(g.artist)}</em>`).join(''), 'anlager')).join('')}
    ${hand.length ? rad('Händelser', hand.map(([t, n, k]) => `<em class="anhand ${k}" style="left:${pos(t)}%" title="${kl(t)} ${esc(n)}"></em>`).join(''), 'anlager') : ''}
    ${rad('', x.tim.map(h => `<div>${p2(new Date(h.t).getHours())}</div>`).join(''), 'anaxel')}</div>`;
}
const anTabell = (huv, rader) => `<div class="anram"><table class="antab"><thead><tr>${huv.map(([t, h]) => `<th class="${h ? 'h' : ''}">${t}</th>`).join('')}</tr></thead><tbody>${rader.map(r => `<tr>${r.map((c, i) => `<td class="${huv[i][1] ? 'h' : ''}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
function anVarfor(x) { return [x.sen && 'sen åtgärd', x.utan && 'ingen åtgärd noterad', !x.stangt && 'fortfarande öppet', x.oppet > 60 && x.stangt && 'öppet länge'].filter(Boolean).join(', '); }

/* De tjugo första visas direkt, resten på begäran. I utskriften visas alla. */
function anLista(d, helt) {
  if (!d.folj.length) return '<p class="ing">Inga ärenden sticker ut.</p>';
  const tab = l => anTabell([['Nr', 1], ['Typ och plats'], ['Prioritet'], ['Öppnat'], ['Till åtgärd', 1], ['Öppet', 1], ['Varför']], l.map(x => [x.a.nr, `<a href="#arende/${x.a.id}">${esc(x.a.typ)}${x.a.plats ? ', ' + esc(x.a.plats) : ''}</a>`, x.a.prio, `<span class="anej">${d.dagar.length > 1 ? dagTxt(x.o) + ' ' : ''}${kl(x.o)}</span>`, x.fa == null ? '–' : minTxt(x.fa), `<span class="anej">${langd(x.oppet)}</span>`, anVarfor(x)]));
  const n = helt || d.folj.length <= 25 ? d.folj.length : 20, resten = d.folj.slice(n);
  return tab(d.folj.slice(0, n)) + (resten.length ? `<details class="fextra"><summary>Visa ${resten.length} till</summary>${tab(resten)}</details>` : '');
}

function anDelar(d, helt) {
  const hogN = d.prio[0].m.length, fa = hogN < AN_FA || d.ar.length - d.prio[0].l.length < AN_FA;
  const del = (rub, html) => `<section class="andel"><h2>${rub}</h2>${html}</section>`;
  return `<ul class="ansvar">${anSvar(d).map(t => `<li>${t}</li>`).join('')}</ul>
  ${fa ? '<p class="tips">Det är få ärenden att jämföra. Enstaka ärenden påverkar procenttalen mycket.</p>' : ''}
  ${del('Hanterades det viktigaste först?', anPrickar(d))}
  ${del('När var trycket störst?', d.dagar.map(x => anDygn(x, d)).join('') + `<p class="anforkl"><span><i></i>Nya ärenden</span><span><i class="sen"></i>Varav sena</span>${S.spel.length ? '<span>Spelningarna har färg efter artistanalysen.</span>' : ''}<span><i class="utrop"></i>Utrop</span><span><i class="byte"></i>Operatörsbyte</span></p>`)}
  ${d.dagar.length > 1 ? del('Skilde sig dagarna åt?', anTabell([['Dag'], ['Ärenden', 1], ['Hög prioritet', 1], ['Sena', 1], ['Andel sena', 1], ['Öppna samtidigt, som mest', 1]], d.dagar.map(x => { const m = x.l.filter(y => y.fa != null), s = m.filter(y => y.sen).length; return [esc(dagNamn(x.d)), x.l.length, x.l.filter(y => y.a.prio === 'Hög').length, s, m.length ? anPro(s, m.length) + ' %' : '–', x.topp.n]; }))) : ''}
  ${del('Vad tog mest tid?', anTabell([['Typ'], ['Ärenden', 1], ['Sena', 1], ['Öppet, median', 1], ['Öppet, sammanlagt', 1], ['Andel av tiden']], d.typer.map(t => [esc(t.namn), t.l.length, t.sena, t.klara ? minTxt(t.med) : '–', t.klara ? anTim(t.summa) : '–', `<span class="anandel"><i style="width:${d.summa ? t.summa / d.typer[0].summa * 100 : 0}%"></i></span>${anPro(t.summa, d.summa)} %`])) + '<p class="tips">Tiderna gäller avslutade ärenden. De visar hur länge ärendena var öppna, inte hur många som arbetade med dem.</p>')}
  ${del(`Ärenden att gå igenom <small>${d.folj.length}</small>`, anLista(d, helt))}
  <p class="tips">Första åtgärd är den första avbockade åtgärden eller egna anteckningen. Det som programmet skriver själv räknas inte, och inte heller svar på frågor i rutinen. Prioriteten är den som ärendet har nu. Ett ärende är öppet länge efter en timme.</p>`;
}
const anTim = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`;
const anMark = () => S.ovning ? 'Analysen gäller övningen.' : S.exempel ? 'Analysen bygger på exempeldata.' : '';
function vAnalys() {
  const d = analysData(), r = d.r;
  return `<div class="inre rapport analys"><header class="topp2"><h1>Analys</h1><label class="rpval">Period<select id="rpdag">${opt({ ...Object.fromEntries(r.dagar.map(x => [x, dagNamn(x)])), alla: 'Hela evenemanget' }, r.val)}</select></label><label class="rpval">Sent efter<select id="angrans">${opt(Object.fromEntries([3, 5, 10, 15].map(m => [m, `${m} min`])), anGrans)}</select></label><button class="btn" data-anpdf ${d.ar.length ? '' : 'disabled'}>PDF</button></header>${arFlikar('analys')}
  ${anMark() ? `<p class="exrad">${anMark()}</p>` : ''}${d.ar.length ? anDelar(d) : '<p class="ing">Det finns inga ärenden att analysera för perioden.</p>'}</div>`;
}
function analysPdf() {
  const d = analysData(), r = d.r;
  skrivUt(`<div class="analys"><h1>Analys, ${esc(S.inst.namn)}</h1><p>${esc(r.rubrik)}. ${anAnt(d.ar.length, 'ärende', 'ärenden')}. Sent är mer än ${anGrans} minuter till första åtgärd. Utskriven ${lok(Date.now()).replace('T', ' ').replace(':', '.')}. ${anMark()}</p>${anDelar(d, true)}</div>`, `analys-${r.val === 'alla' ? 'hela-evenemanget' : r.val}`);
}
$('#sida').addEventListener('change', e => { if (e.target.id === 'angrans') { anGrans = +e.target.value; rita(); } });
$('#sida').addEventListener('click', e => { if (e.target.closest?.('[data-anpdf]')) try { analysPdf(); } catch (x) { console.error(x); toast('Exporten misslyckades. Försök igen.'); } });
