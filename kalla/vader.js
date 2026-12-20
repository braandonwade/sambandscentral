/* ---------- Väderprognos för i dag och i morgon ----------
   Prognosen kommer från SMHI och hämtas var tionde minut, för festivalområdets position (lat och lon i inställningarna). */
function vVader() {
  const d = (data('smhi') || []).filter(x => isFinite(x.t)), nu = Date.now(), idag = lok(nu).slice(0, 10), m = new Date(nu); m.setDate(m.getDate() + 1); const imorgon = lok(m).slice(0, 10);
  const dagar = [[idag, 'I dag', d.filter(x => lok(x.t).slice(0, 10) === idag && x.t > nu - 50 * MIN)], [imorgon, 'I morgon', d.filter(x => lok(x.t).slice(0, 10) === imorgon)]];
  const maxBy = Math.max(10, ...d.map(x => +x.by || 0)), maxMm = Math.max(2, ...d.map(x => +x.mm || 0));
  const varn = varnNu();
  const dag = ([dt, rub, l]) => {
    if (!l.length) return `<section class="vdag"><h2>${rub} <small>${esc(dagTxt(new Date(`${dt}T12:00`).getTime()))}</small></h2><p class="ing">Ingen prognos för ${rub.toLowerCase()} ännu.</p></section>`;
    const tmp = l.map(x => x.temp).filter(isFinite), by = Math.max(...l.map(x => +x.by || 0)), mm = l.reduce((s, x) => s + (+x.mm || 0), 0), sol = solned(new Date(`${dt}T12:00`).getTime());
    return `<section class="vdag"><h2>${rub} <small>${esc(dagTxt(new Date(`${dt}T12:00`).getTime()))}</small></h2>
    <p class="vsum">${tmp.length ? `Mellan ${Math.round(Math.min(...tmp))}° och ${Math.round(Math.max(...tmp))}°.` : ''} Byar upp till ${Math.round(by)} m/s. ${mm >= .1 ? `Nederbörd sammanlagt ${mm.toFixed(1).replace('.', ',')} mm.` : 'Ingen nederbörd väntas.'}${sol ? ` Solen går ner ${kl(sol)}.` : ''}</p>
    <table class="vtab"><thead><tr><th>Tid</th><th>Väder</th><th class="h">Temp</th><th>Vind, m/s</th><th>Byar</th><th>Nederbörd</th></tr></thead><tbody>${l.map(x => `<tr class="${x.t <= nu && nu < x.t + TIM ? 'vnu' : ''}"><td>${kl(x.t)}</td><td>${SYM[x.sym] || ''}</td><td class="h">${isFinite(x.temp) ? Math.round(x.temp) + '°' : ''}</td><td>${isFinite(x.rikt) ? `<i class="pil" style="--r:${x.rikt}deg" title="Från ${VADER[Math.round(x.rikt / 45) % 8]}">↓</i> ` : ''}${isFinite(x.v) ? Math.round(x.v) : ''}</td><td><span class="vstap" style="--w:${(+x.by || 0) / maxBy * 100}%">${isFinite(x.by) ? Math.round(x.by) : ''}</span></td><td><span class="vstap regn" style="--w:${(+x.mm || 0) / maxMm * 100}%">${+x.mm >= .1 ? (+x.mm).toFixed(1).replace('.', ',') + ' mm' : ''}</span></td></tr>`).join('')}</tbody></table></section>`;
  };
  return `<div class="inre"><header class="topp2"><h1>Väder</h1><span class="tips">${live.smhi?.ok ? `Från SMHI, hämtat ${klDag(live.smhi.ok)}` : ''}</span><button class="btn" data-hamta>Hämta nu</button></header>
  ${varn.map(v => `<div class="varn ljus"><b>${esc(v.nsv)} från SMHI</b><p>${esc(v.hand)}, från ${klDag(v.fran)}${v.till ? ` till ${klDag(v.till)}` : ''}</p></div>`).join('')}
  ${d.length ? `<div class="vdagar">${dagar.map(dag).join('')}</div><p class="tips">Pilen visar vart vinden blåser. Prognosen gäller festivalområdet i centrala Västerås.</p>` : `<p class="ing">${vaderText()}</p>`}</div>`;
}
