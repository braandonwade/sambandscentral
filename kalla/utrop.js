/* ---------- Färdiga utrop ----------
   Texter att läsa upp på scen eller i radio, på svenska och engelska.
   {plats} hämtas från Platser och avstånd i rutinerna under Inställningar. Text inom [ ] fylls i när man läser. */
function GRUNDUTROP() {
  return [
    ['paus', 'Paus i programmet', 'Hej allihop! Vi behöver göra ett kort uppehåll i programmet. Stanna där ni är och lyssna efter mer information. Tack för att ni hjälper till.', 'Hi everyone! We need to take a short break in the programme. Please stay where you are and listen for more information. Thank you for your help.'],
    ['fortsatt', 'Programmet fortsätter', 'Tack för ert tålamod! Nu fortsätter programmet.', 'Thank you for your patience! The programme will now continue.'],
    ['backa', 'Backa från scenen', 'Hej, vi behöver mer utrymme längst fram vid scenen. Ta ett par steg bakåt och hjälp varandra. Tack!', 'Hi, we need more space at the front of the stage. Please take a few steps back and look out for each other. Thank you!'],
    ['utrym', 'Utrymning', 'Viktigt meddelande. Vi behöver utrymma området. Gå lugnt mot närmaste utgång och följ personalens anvisningar. Hjälp dem som behöver hjälp.', 'Important announcement. We need to evacuate the area. Walk calmly to the nearest exit and follow the instructions from the staff. Help those who need help.'],
    ['aska', 'Åska', 'Det är åska i närheten och programmet pausas. Lämna området lugnt och sök skydd i en byggnad eller bil. Gå inte in i parken och ställ dig inte under träd, i tält eller vid staket.', 'There is thunder nearby and the programme is paused. Leave the area calmly and seek shelter in a building or a car. Do not go into the park, and do not stand under trees, in tents or by fences.'],
    ['vind', 'Kraftig vind', 'Det blåser kraftigt just nu. Håll avstånd till scener, tält och staket och följ personalens anvisningar.', 'It is very windy right now. Keep your distance from stages, tents and fences and follow the instructions from the staff.'],
    ['letar', 'Vi letar efter ett barn', 'Vi letar efter ett barn, [ålder] år, klädd i [kläder]. Ser du barnet, säg till närmaste personal. Tack!', 'We are looking for a child, [age] years old, wearing [clothes]. If you see the child, please tell the nearest member of staff. Thank you!'],
    ['hittat', 'Barn som letar efter sin vuxna', 'Vi har ett barn hos oss som letar efter sin vuxna. Saknar du ett barn, gå till {uppsamlingsplats för barn}.', 'We have a child with us who is looking for their grown-up. If you are missing a child, please go to {uppsamlingsplats för barn}.'],
    ['sjukvard', 'Sjukvård', 'Behöver du sjukvård, säg till närmaste personal eller gå till {sjukvårdstält}.', 'If you need medical help, please tell the nearest member of staff or go to {sjukvårdstält}.']
  ].map(([id_, titel, sv, en]) => ({ id: 'u' + id_, titel, sv, en }));
}
let utOppen = '', utAndra = '';
const utText = t => esc(t).replace(/\{([^}]+)\}/g, (_, p) => S.inst.platser[p.toLowerCase()] ? esc(S.inst.platser[p.toLowerCase()]) : `<mark>[fyll i ${esc(p)}]</mark>`).replace(/\[([^\]{}]+)\]/g, '<u class="fylls">[$1]</u>');
const utRen = t => String(t || '').replace(/\{([^}]+)\}/g, (_, p) => S.inst.platser[p.toLowerCase()] || `[${p}]`);
function vUtrop() {
  return `<div class="inre"><header class="topp2"><h1>Utrop</h1><button class="btn" data-utny>Lägg till utrop</button></header>${rutFlikar('utrop')}
  <p class="ing">Färdiga texter att läsa upp på scen eller i radio. Klicka på ett utrop för att se hela texten. Platser hämtas från Inställningar, och det som står inom hakparentes fyller du i när du läser.</p>
  <div class="utlista">${S.utrop.map(u => { const o = utOppen === u.id, a = utAndra === u.id; return `<article class="utkort ${o ? 'oppet' : ''}" id="u-${u.id}"><button class="uthuv" data-utoppna="${u.id}" aria-expanded="${o}"><b>${esc(u.titel) || 'Nytt utrop'}</b>${o ? '' : `<span>${esc(utRen(u.sv)).slice(0, 110)}${u.sv.length > 110 ? '…' : ''}</span>`}</button>${!o ? '' : a ? `<div class="utform">
    <label>Rubrik<input data-uf="titel" data-uid="${u.id}" value="${esc(u.titel)}" maxlength="60"></label>
    <label>Svenska<textarea data-uf="sv" data-uid="${u.id}" rows="4" maxlength="800">${esc(u.sv)}</textarea></label>
    <label>Engelska<textarea data-uf="en" data-uid="${u.id}" rows="4" maxlength="800">${esc(u.en)}</textarea></label>
    <p class="tips">Skriv en plats inom klammerparentes, till exempel {sjukvårdstält}, så hämtas den från Inställningar.</p>
    <p class="utknapp"><button class="btn pri" data-utklar>Klar</button><button class="btn" data-utbort="${u.id}">Ta bort utropet</button></p></div>` : `<div class="uttext"><p lang="sv">${utText(u.sv)}</p>${u.en ? `<p lang="en" class="en">${utText(u.en)}</p>` : ''}</div>
    <p class="utknapp"><button class="btn pri" data-utlast="${u.id}">Logga som uppläst</button><button class="btn" data-utkop="sv" data-uid="${u.id}">Kopiera svenska</button>${u.en ? `<button class="btn" data-utkop="en" data-uid="${u.id}">Kopiera engelska</button>` : ''}<button class="btn" data-utand="${u.id}">Ändra</button></p>`}</article>`; }).join('') || '<p>Inga utrop inlagda.</p>'}</div></div>`;
}
$('#sida').addEventListener('click', e => {
  const b = e.target.closest?.('button'); if (!b || vag()[0] !== 'utrop') return; const d = b.dataset, u = i => S.utrop.find(x => x.id === i);
  if ('utoppna' in d) { utOppen = utOppen === d.utoppna ? '' : d.utoppna; utAndra = ''; rita(); return $('#u-' + utOppen)?.scrollIntoView({ block: 'nearest' }); }
  if ('utand' in d) { utAndra = d.utand; rita(); return $('[data-uf="titel"]')?.focus(); }
  if ('utklar' in d) { utAndra = ''; return rita(); }
  if ('utny' in d) { const n = { id: 'u' + id(), titel: '', sv: '', en: '' }; S.utrop.push(n); utOppen = utAndra = n.id; spara(); rita(); return $('[data-uf="titel"]')?.focus(); }
  if ('utbort' in d) { const g = angerbart('Utropet är borttaget.', 'utrop'); S.utrop = S.utrop.filter(x => x.id !== d.utbort); utOppen = utAndra = ''; spara(); rita(); return g(); }
  if ('utlast' in d) { const x = u(d.utlast); loggPost(`Utrop uppläst: ${x.titel}`); spara(); return toast(`Loggat i loggboken: ${x.titel}.`); }
  if ('utkop' in d) { const x = u(d.uid); navigator.clipboard?.writeText(utRen(x[d.utkop])).then(() => toast('Texten är kopierad.'), () => toast('Det gick inte att kopiera. Markera texten och kopiera den själv.')); }
});
$('#sida').addEventListener('change', e => { const t = e.target, f = t.dataset?.uf; if (!f) return; const x = S.utrop.find(q => q.id === t.dataset.uid); if (!x) return; x[f] = t.value.trim(); spara(); });
