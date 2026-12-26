/* ---------- Överlämning vid passbyte ----------
   Det den som tar över behöver veta: vädret, öppna ärenden och var de står, det som ska göras snart
   och det som har loggats under passet. Den nya operatören tar över med sina initialer, och bytet loggas. */
const OV_FRAM = 60 * MIN; /* så långt fram visas att göra och uppföljningar. Att göra som inte är avbockat visas tre timmar bakåt. */
function ovData() {
  const nu = Date.now(), p = S.pass?.at(-1), sedan = S.op?.ini && p && !p.till ? ms(p.fran) : new Date(nu).setHours(DAGBRYT, 0, 0, 0) - (new Date(nu).getHours() < DAGBRYT ? 864e5 : 0);
  const ar = sorterade().map(a => ({ a, steg: a.guide ? stegNamn(steget(a.guide)) : '', sen: forsenad(a) }));
  const snart = [
    ...oppna().filter(a => a.folj && ms(a.folj) > nu && ms(a.folj) <= nu + OV_FRAM).map(a => ({ t: ms(a.folj), text: `Följ upp ärende ${a.nr}, ${a.typ}${a.plats ? ', ' + a.plats : ''}`, ansv: '' })),
    ...S.hall.filter(h => !h.klar && ms(h.tid) > nu - 3 * TIM && ms(h.tid) <= nu + OV_FRAM).map(h => ({ t: ms(h.tid), text: h.namn, ansv: h.ansv || '', sen: ms(h.tid) <= nu }))
  ].sort((x, y) => x.t - y.t);
  const logg = S.logg.filter(l => ms(l.tid) >= sedan).sort((x, y) => ms(x.tid) - ms(y.tid));
  const nya = S.arenden.filter(a => ms(a.oppnad) >= sedan).length, stangda = S.arenden.filter(a => a.stat === 'Avslutat' && ms(stangd(a)) >= sedan).length;
  const v = farsk('smhi') ? timmar().find(x => x.t > nu - TIM) : null;
  const sex = v ? timmar().filter(x => x.t >= v.t).slice(0, 6) : [], mx = sex.reduce((m, x) => +x.by > +(m?.by || 0) ? x : m, null), ask = sex.find(x => askNiva(x) === 2);
  const vader = [v ? `${Math.round(v.temp)} °C, vind ${Math.round(v.v)} m/s, byar ${Math.round(v.by)} m/s` : live.smhi?.ok ? `Väderdata från ${klDag(live.smhi.ok)}, för gammal` : 'Väderdata saknas', mx && Math.round(mx.by) > Math.round(v.by) ? `Byar upp till ${Math.round(mx.by)} m/s kl. ${kl(mx.t)}` : '', ask ? `Åskrisk ${kl(ask.t)}` : '', ...varnNu().map(w => `${{ YELLOW: 'Gul', ORANGE: 'Orange', RED: 'Röd' }[w.niva]} varning från SMHI: ${w.hand}`), ...(data('vma') || []).map(x => `VMA ${kl(x.tid)}`), vGrans() ? `Vindgräns ${vGrans()} m/s` : ''].filter(Boolean);
  return { nu, sedan, ini: S.op?.ini || '', ar, snart, logg, nya, stangda, vader };
}
const ovArText = x => `${x.a.prio === 'Hög' ? 'Hög prioritet. ' : ''}${x.steg ? 'Steg: ' + x.steg + '. ' : ''}${x.a.folj ? `Följ upp ${kl(ms(x.a.folj))}` : `Senast ändrat för ${sedan(ms(x.a.upd))} sedan`}${x.sen ? ', försenad' : ''}.`;
function vOverlamning() {
  const d = ovData();
  return `<div class="inre ovl"><header class="topp2"><h1>Överlämning</h1><button class="btn" data-ovpdf>Skriv ut</button></header>${arFlikar('overlamning')}
  <p class="ing">${d.ini ? `Operatör ${esc(d.ini)} sedan ${kl(d.sedan)}.` : `Inget pass pågår. Visar det som har hänt sedan ${klDag(d.sedan)}.`} Gå igenom sidan tillsammans innan den nya operatören tar över.</p>
  <section class="ovlage"><b>Vädret</b>${d.vader.map(x => `<span>${esc(x)}</span>`).join('')}</section>
  <div class="rptalrad"><div class="rptal"><b>${d.ar.length}</b><span>öppna ärenden</span><small>${d.ar.filter(x => x.sen).length} försenade</small></div><div class="rptal"><b>${d.nya}</b><span>nya under passet</span><small>${d.stangda} avslutade</small></div><div class="rptal"><b>${d.logg.length}</b><span>${d.logg.length === 1 ? 'post' : 'poster'} i loggboken</span><small>under passet</small></div></div>
  <h2>Öppna ärenden</h2>${S.utkast.filter(paborjad).map(u => `<div class="ovlista"><a class="ovar" href="#rutin/${u.rutin}"><span class="nr">–</span><span><b>${esc(u.typ)}${u.plats ? ', ' + esc(u.plats) : ''}</b><small>Påbörjad under Rutiner ${klDag(ms(u.oppnad))}, inte sparad i ett ärende.</small></span><span class="st">Inte sparat</span></a></div>`).join('')}${d.ar.length ? `<div class="ovlista">${d.ar.map(x => `<a class="ovar ${x.sen ? 'sen' : ''} ${x.a.prio === 'Hög' ? 'hog' : ''}" href="#arende/${x.a.id}"><span class="nr">${x.a.nr}</span><span><b>${esc(x.a.typ)}${x.a.plats ? ', ' + esc(x.a.plats) : ''}</b><small>${esc(ovArText(x))}</small></span><span class="st">${esc(x.a.stat)}</span></a>`).join('')}</div>` : '<p class="tips">Inga öppna ärenden.</p>'}
  <h2>Den närmaste timmen</h2>${d.snart.length ? `<ul class="logg lgbok">${d.snart.map(s => `<li class="ovs ${s.sen ? 'ovsen' : ''}"><time>${kl(s.t)}</time><span>${esc(s.text)}${s.sen ? ' (tiden har passerat)' : ''}${s.ansv ? `<small class="ovans">${esc(s.ansv)}</small>` : ''}</span></li>`).join('')}</ul>` : '<p class="tips">Inget att göra och inga uppföljningar den närmaste timmen.</p>'}
  <h2>Loggat under passet</h2>${d.logg.length ? `<ul class="logg lgbok">${d.logg.map(l => `<li><time>${kl(ms(l.tid))}</time><small class="av">${esc(l.av || '')}</small><span>${esc(l.text)}</span></li>`).join('')}</ul>` : '<p class="tips">Inget i loggboken under passet.</p>'}
  <section class="ovtar"><h2>Ta över passet</h2><p class="tips">Den nya operatören skriver sina initialer. Bytet skrivs i loggboken.</p><div class="ovform"><label>Initialer<input id="ovini" maxlength="6" autocomplete="off" placeholder="AB"></label><button class="btn pri" data-ovtar>Ta över passet</button></div></section></div>`;
}
function ovPdf() {
  const d = ovData(), rad = (t, a, x) => `<tr><td>${t}</td><td>${esc(a)}</td><td>${esc(x)}</td></tr>`;
  skrivUt(`<h1>Överlämning, ${esc(S.inst.namn)}</h1><p>Utskriven ${klDag(d.nu)}.${d.ini ? ` Operatör ${esc(d.ini)} sedan ${kl(d.sedan)}.` : ''}${S.ovning ? ' Övning.' : S.exempel ? ' Exempeldata.' : ''}</p>
  <p>${esc(d.vader.join('. '))}.</p><p>${d.ar.length} öppna ärenden, ${d.nya} nya och ${d.stangda} avslutade under passet.</p>
  <h2>Öppna ärenden</h2><table class="usum"><thead><tr><th>Nr</th><th>Ärende</th><th>Läge</th></tr></thead><tbody>${d.ar.map(x => rad(x.a.nr, `${x.a.typ}${x.a.plats ? ', ' + x.a.plats : ''}`, `${x.a.stat}. ${ovArText(x)}`)).join('') || '<tr><td colspan="3">Inga.</td></tr>'}</tbody></table>
  <h2>Den närmaste timmen</h2><table class="usum"><thead><tr><th>Tid</th><th>Ansvarig</th><th>Vad</th></tr></thead><tbody>${d.snart.map(s => rad(kl(s.t), s.ansv, s.text)).join('') || '<tr><td colspan="3">Inget.</td></tr>'}</tbody></table>
  <h2>Loggat under passet</h2><table class="usum"><thead><tr><th>Tid</th><th>Av</th><th>Händelse</th></tr></thead><tbody>${d.logg.map(l => rad(kl(ms(l.tid)), l.av || '', l.text)).join('') || '<tr><td colspan="3">Inget.</td></tr>'}</tbody></table>`, `overlamning-${stampel()}`);
}
function ovTaOver() {
  const i = $('#ovini'), ini = (i?.value || '').trim().toUpperCase(); if (!ini) { toast('Skriv dina initialer först.'); return i?.focus(); }
  startaPass(ini, true); ga('');
}
$('#sida').addEventListener('click', e => { const b = e.target.closest?.('button'); if (!b) return; if ('ovpdf' in b.dataset) try { ovPdf(); } catch (x) { console.error(x); toast('Utskriften misslyckades. Försök igen.'); } if ('ovtar' in b.dataset) ovTaOver(); });
$('#sida').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'ovini') { e.preventDefault(); ovTaOver(); } });
