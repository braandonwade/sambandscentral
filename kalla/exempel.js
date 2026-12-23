/* ---------- Exempeldata ----------
   Visar hur verktyget ser ut mitt under andra dagen: första dagen är klar med över hundra ärenden, programmet pågår och några ärenden är öppna.
   Allt är påhittat: artister, personer, telefonnummer och händelser. Slumpen är styrd, så att exemplet ser likadant ut varje gång. */
const EXBAND = 'Kopparmånen|Lina Gråsten|Sju Steg Bort|Tegelbruket|Åskmolnet|Ronja och Lyktorna|Betongparken|Silverforsen|Nattbussen Tolv|Hanna Vinterkvist|Kvarnhjulet|Pojkarna från Loftet|Blå Verkstan|Saga Ekelöv Trio|Fältkök Fem|Plåtslagarna|Moa Tallström|Sista Färjan Hem|Gatlyktan|Orkester Morgonrock|Rasmus på Taket|Vinden Vänder|Elfenbenstrappan|Granit och Socker|Tyst i Klassen|Kajsa Brunnsäter|Fjärde Växeln|Lanternan|Mossa under Skorna|Radio Norrsken|Oväntat Besök|Dalens Dansband|Isbiten|Julia Hallonqvist|Trappa Ner|Kastanjegatan|Mikael Sandrev|Järnbron|Halva Månaden|Solkatterna|Tuva Lindstig|Extra Allting|Grusplanen|Den Röda Cykeln|Vera Storhage|Klockan Fem|Fyrvaktaren|Maskinhallen|Lugna Vågor|Bakgårdskören|Alva Rosensköld|Noll Grader|Pappersdraken|Sommarjobbet|Emil Ådal|Kompassnålen|Ljudet av Regn|Hissen Upp|Trädgårdslaget|Signe Havrefält|Skymningståget|Aska och Guld|Torgets Kammarorkester|Lyckans Kök|Åtta Fönster'.split('|');
const EXPLATS = { scen: ['Mimerscenen, höger sida', 'Mimerscenen, vänster sida', 'Diket framför Mimerscenen', 'Fiskartorget, vid scenen', 'Stora torget, vid scenen'], ut: ['Entré 1', 'Entré 2', 'Entré 3', 'Matgatan', 'Serveringen på Fiskartorget', 'Toaletterna vid Stora torget'], kant: ['Cykelparkeringen', 'Gångbron över Svartån', 'Parkeringen', 'Busshållplatsen'], bak: ['Backstage', 'Mimerscenen, bakom scenen', 'Matgatan', 'Stora torget'] };
/* rutin, antal, prioritet, väg genom rutinen, minuter från och till, platser, vad den som ringer säger */
const EXFALL = [
  ['sjuk', 13, 'Låg', 'vaken lindrig ga slut', 6, 18, 'scen ut', ['Skavsår och ont i foten', 'Har skurit sig i handen', 'Yr, vill sitta ner', 'Näsblod', 'Getingstick', 'Vill ha hjälp med plåster', 'Har stukat foten']],
  ['sjuk', 10, 'Medel', 'vaken lindrig plats slut', 12, 34, 'scen ut', ['Person har ramlat och har ont', 'Mår illa och kan inte gå själv', 'Har svimmat men är vaken igen', 'Har fått en armbåge i ansiktet', 'Ont i knät efter fall']],
  ['sjuk', 5, 'Hög', 'vaken allvarlig efter slut', 22, 55, 'scen ut kant', ['Ont i bröstet', 'Svårt att andas', 'Har slagit i huvudet', 'Allergisk reaktion']],
  ['sjuk', 2, 'Hög', 'skicka andas medvetslos efter slut', 28, 50, 'scen kant', ['Person ligger ner och svarar inte', 'Har fallit ihop i publiken']],
  ['berus', 10, 'Medel', 'alder vuxen hjalp slut', 12, 40, 'scen ut kant', ['Kraftigt berusad, sitter mot staketet', 'Kan inte stå själv', 'Somnat på en bänk', 'Kräks, har sällskap']],
  ['berus', 5, 'Medel', 'alder ung slut', 25, 75, 'ut kant', ['Ung person, berusad och ensam', 'Två ungdomar, en mår dåligt', 'Ungdom som inte vill ringa hem']],
  ['brak', 8, 'Medel', 'oro slut', 6, 22, 'ut scen', ['Höjda röster i kön', 'Hotfull stämning mellan två sällskap', 'Knuffar vid serveringen', 'Vägrar lämna platsen']],
  ['brak', 6, 'Hög', 'ingrip skada gp avvisad unga efter avslut slut', 18, 45, 'ut scen', ['Slagsmål mellan två personer', 'Fyra personer bråkar', 'Bråk vid toaletterna']],
  ['brak', 2, 'Hög', 'ingrip skada hjalp gp overlamna unga efter avslut slut', 35, 80, 'ut', ['Slagsmål, en person blöder', 'Person slagen i ansiktet']],
  ['trangsel', 7, 'Låg', 'ko slut', 10, 30, 'ut', ['Kön når gångbanan', 'Lång kö, folk blir otåliga', 'Två köer blandas ihop']],
  ['trangsel', 4, 'Medel', 'tatt slut', 12, 28, 'scen', ['Tätt längst fram', 'Svårt att ta sig ut från publiken', 'Trångt vid ljudtornet']],
  ['barn', 5, 'Medel', 'lamna slut', 8, 25, 'ut scen', ['Barn, ungefär 6 år, har tappat bort sin pappa', 'Barn, ungefär 8 år, letar efter syskon', 'Litet barn ensamt vid lekplatsen']],
  ['saknad', 4, 'Hög', 'barn sok hittad avlarma slut', 14, 38, 'ut scen', ['Barn, 5 år, gul jacka, borta i tio minuter', 'Barn, 9 år, blå keps, borta sedan en kvart']],
  ['saknad', 3, 'Medel', 'vuxen enkel hittad avlarma slut', 20, 70, 'ut scen', ['Har tappat bort en vän, telefonen är avstängd', 'Sällskapet kom inte till mötesplatsen']],
  ['teknik', 9, 'Medel', 'paverkan atgard slut', 15, 70, 'bak', ['Säkring löser ut i matvagn', 'Belysningen vid utgången är släckt', 'Elskåp står öppet', 'Radion har slutat fungera', 'Kabelskydd har glidit isär', 'Vatten på golvet vid tappstället']],
  ['trafik', 6, 'Medel', 'block slut', 8, 25, 'kant bak', ['Bil står på utryckningsvägen', 'Leveransbil blockerar grinden', 'Taxi släpper av vid avspärrningen']],
  ['trafik', 3, 'Medel', 'obehorig slut', 5, 15, 'kant', ['Elsparkcyklar på gångstråket', 'Mopedbil innanför avspärrningen']],
  ['foremal', 2, 'Hög', 'slut', 6, 14, 'ut', ['Ryggsäck står ensam vid en bänk', 'Väska kvar vid bordet, ingen ägare']],
  ['brand', 2, 'Hög', 'kontroll slut', 12, 25, 'bak', ['Luktar bränt vid en matvagn', 'Rök från en papperskorg, släckt']],
  ['ofred', 2, 'Hög', 'kvar stod efter slut', 30, 60, 'ut kant', ['Känner sig förföljd av en person', 'Person som inte lämnar ett sällskap ifred']],
  ['ovrigt', 6, 'Låg', 'lugn slut', 4, 15, 'ut bak', ['Upphittad plånbok', 'Fråga om tillgänglig ingång', 'Granne klagar på ljudet', 'Papperskorgarna är fulla', 'Drönare över området']]
];
function exempel() {
  const s = tomt(), nu = Date.now(), b = Math.round(nu / (15 * MIN)) * 15 * MIN, idag = dagAv(nu), plus = (d, k) => { const x = new Date(`${d}T12:00`); x.setDate(x.getDate() + k); return lok(x).slice(0, 10); }, igar = plus(idag, -1), imorgon = plus(idag, 1), oppnar = dagStart(idag) + DAGBRYT * TIM;
  let fro = 20261; const slump = () => { fro = (fro * 48271) % 2147483647; return fro / 2147483647; }, mellan = (a, e) => a + slump() * (e - a), valj = l => l[Math.floor(slump() * l.length)], isoT = t => new Date(t).toISOString();
  s.exempel = true; s.inst.start = igar;
  s.scener = [{ id: 'sc1', namn: 'Mimerscenen' }, { id: 'sc2', namn: 'Fiskartorget' }, { id: 'sc3', namn: 'Stora torget' }];

  /* Programmet: hela dagen i går och i morgon, och i dag kring klockan nu */
  let band = 0; const spela = (sc, a, e, klass, antal, artist) => s.spel.push({ id: id(), sc, artist: artist || EXBAND[band++ % EXBAND.length], a: lok(a), e: lok(e), klass, antal });
  const DAG = { sc1: [[1300, 45, 'gron', 900], [1430, 45, 'gron', 1500], [1600, 50, 'gul', 2800], [1730, 50, 'gul', 3500], [1900, 60, 'org', 6000], [2045, 60, 'org', 7500], [2230, 90, 'rod', 10500]], sc2: [[1230, 40, 'gron', 300], [1350, 40, 'gron', 450], [1520, 45, 'gron', 700], [1655, 45, 'gron', 900], [1825, 45, 'gul', 1800], [2005, 50, 'gul', 2200], [2150, 50, 'org', 3800], [2330, 45, 'gul', 2000]], sc3: [[1215, 35, 'gron', 150], [1315, 35, 'gron', 200], [1435, 35, 'gron', 250], [1540, 35, 'gron', 300], [1645, 35, 'gron', 350], [1750, 40, 'gron', 500], [1910, 40, 'gron', 600], [2020, 40, 'gul', 1100], [2115, 40, 'gul', 1300]] };
  const helDag = d => Object.entries(DAG).forEach(([sc, l]) => l.forEach(([k, m, kl_, n]) => { const a = vidKl(d, Math.floor(k / 100) * 60 + k % 100); spela(sc, a, a + m * MIN, kl_, n); }));
  helDag(igar);
  for (const [sc, a, e, kl_, n, namn] of [['sc1', -525, -480, 'gron', 800], ['sc1', -435, -385, 'gron', 1300], ['sc1', -345, -295, 'gul', 2600], ['sc1', -255, -200, 'gul', 3100], ['sc1', -165, -110, 'org', 5200], ['sc1', -75, -15, 'gul', 3500, 'Vita Segel'], ['sc1', 30, 120, 'rod', 11000, 'Norra Linjen'], ['sc1', 165, 240, 'org', 7000, 'Midnattsexpressen'],
    ['sc2', -500, -460, 'gron', 300], ['sc2', -410, -365, 'gron', 500], ['sc2', -315, -270, 'gron', 700], ['sc2', -225, -180, 'gul', 1500], ['sc2', -125, -75, 'gul', 1900], ['sc2', -30, 30, 'gron', 900, 'Sena Timmen'], ['sc2', 60, 130, 'org', 4000, 'Elsa och Bryggan'], ['sc2', 160, 220, 'gul', 2000, 'Halvmåne'],
    ['sc3', -515, -480, 'gron', 150], ['sc3', -440, -405, 'gron', 200], ['sc3', -360, -325, 'gron', 300], ['sc3', -285, -250, 'gron', 300], ['sc3', -205, -165, 'gron', 450], ['sc3', -125, -85, 'gron', 500], ['sc3', -45, 15, 'gron', 400, 'Trio Mälarbris'], ['sc3', 75, 135, 'gul', 1200, 'Kvarterets storband']]) if (b + a * MIN >= oppnar) spela(sc, b + a * MIN, b + e * MIN, kl_, n, namn);
  helDag(imorgon);

  /* Att göra: det som har varit är avbockat */
  const h = (t, namn, ansv, klar) => s.hall.push({ id: id(), namn, tid: lok(t), ansv, klar: klar ? isoT(t + klar * MIN) : '' });
  const PUNKTER = [[1000, 'Kontrollera avspärrningar och utrymningsvägar', 'Publiksäkerhetschef'], [1030, 'Genomgång med alla arbetsledare', 'Säkerhetschef'], [1100, 'Prova radio på alla talgrupper', 'Operatör'], [1130, 'Entréerna öppnar', 'Publikvärdar'], [1400, 'Avstämning med Polisen', 'Säkerhetschef'], [1700, 'Skiftbyte ordningsvakter', 'Vaktchef'], [1800, 'Avstämning med Räddningstjänsten', 'Säkerhetschef'], [1900, 'Tänd belysningen vid utgångarna', 'Site'], [2100, 'Förstärk vid Mimerscenen', 'Vaktchef'], [2200, 'Byt batterier i radio', 'Operatör'], [15, 'Serveringarna stänger', 'Arrangör'], [100, 'Området är tomt', 'Publiksäkerhetschef']];
  const punkter = (d, klar) => PUNKTER.forEach(([k, namn, ansv]) => h(vidKl(d, Math.floor(k / 100) * 60 + k % 100), namn, ansv, klar && Math.round(mellan(1, 9))));
  punkter(igar, true);
  for (const [m, namn, ansv, klar] of [[-480, 'Kontrollera avspärrningar och utrymningsvägar', 'Publiksäkerhetschef', 4], [-450, 'Genomgång med alla arbetsledare', 'Säkerhetschef', 2], [-420, 'Prova radio på alla talgrupper', 'Operatör', 6], [-270, 'Avstämning med Polisen', 'Säkerhetschef', 3], [-120, 'Fyll på vatten vid scenerna', 'Site', 8], [-15, 'Kontrollera utryckningsvägar', 'Väktare'], [15, 'Flytta ordningsvakter till Mimerscenen', 'Vaktchef'], [45, 'Avstämning med Polisen', 'Säkerhetschef'], [60, 'Stoppa insläpp vid full publik', 'Publikvärdar'], [90, 'Byt batterier i radio', 'Operatör'], [150, 'Skiftbyte ordningsvakter', 'Vaktchef'], [225, 'Serveringen stänger', 'Arrangör']]) if (b + m * MIN >= oppnar) h(b + m * MIN, namn, ansv, klar);
  punkter(imorgon);

  s.org = grundOrg(); const p = (roll, namn, tel) => { const x = s.org.find(q => q.roll === roll); x.namn = namn; x.tel = tel; };
  p('Arrangör', 'Maria Holm', '070-174 06 05'); p('Säkerhetschef', 'Jonas Ek', '070-174 06 06'); p('Operatörer', 'Ali Nordin', '070-174 06 08'); p('Arbetsledare ordningsvakter', 'Elin Sjö', '070-174 06 09'); p('Publiksäkerhetschef', 'Oskar Lund', '070-174 06 10');
  p('Arbetsledare Röda korset', 'Lena Vik', '070-174 06 11'); p('Scen', 'Kim Strand', '070-174 06 12'); p('Tjänsteman i beredskap', 'Per Hallin', '070-174 06 13'); s.org.find(q => q.roll === 'Polisens insatschef').tel = '070-174 06 14';
  exPlan(s);

  /* Operatörerna byter av varandra */
  const byte = vidKl(igar, 18 * 60), start2 = Math.max(oppnar, b - 510 * MIN), av = t => t < byte ? 'AN' : t < oppnar ? 'MB' : 'AN';
  s.pass = [{ ini: 'AN', fran: isoT(vidKl(igar, 600)), till: isoT(byte) }, { ini: 'MB', fran: isoT(byte), till: isoT(vidKl(igar, 90)) }, { ini: 'AN', fran: isoT(start2), till: '' }]; s.op = { ini: 'AN', sedan: isoT(start2) };

  /* Ett avslutat ärende går genom rutinens riktiga steg, frågor och åtgärder */
  const klart = (oppnad, [rid, , prio, vagen, lo, hi, platser, besk]) => {
    const r0 = s.rutiner.find(r => r.id === rid), slut = oppnad + mellan(lo, hi) * MIN, h_ = [], g = { r: rid, s: r0.steg[0].id, vag: [], gjort: {} };
    for (const mal of vagen.split(' ')) { const n = s.rutiner.find(r => r.id === g.r).steg.find(x => x.id === g.s); n.g.forEach((t, i) => { if (slump() < .88) h_.push({ text: `Klart: ${t.split('|')[0].trim().replace(/\{([^}]+)\}/g, '$1')}`, k: `${g.r}:${g.s}:${n.gi[i]}` }); });
      const sv = n.a.find(x => x[1] === mal); if (!sv) break; if (n.f) h_.push({ text: `${n.f} ${sv[0]}` }); g.vag.push([g.r, g.s, sv[0]]); g.s = mal === 'slut' ? '' : mal; }
    const forst = slump() < .12 ? mellan(6, 13) : mellan(.6, 4), t1 = Math.min(oppnad + forst * MIN, (oppnad + slut) / 2), l = [{ tid: isoT(oppnad), text: 'Ärendet öppnat', av: av(oppnad) }];
    /* Frågorna före den första åtgärden besvaras medan den som ringer berättar */
    const ff = Math.max(0, h_.findIndex(x => x.k)), tider = h_.map((_, i) => i > ff ? slump() : 0).sort((x, y) => x - y); h_.forEach((x, i) => { const t = i < ff ? oppnad + (t1 - oppnad) * (i + 1) / (ff + 1) : t1 + tider[i] * (slut - t1 - MIN / 2), post = { tid: isoT(t), ...x, av: av(t) }; if (x.k) { g.gjort[x.k] = post.tid; if (slump() < .07) post.not = valj(['Bekräftat på radio', 'Arbetsledaren är på plats', 'Tog lite tid, mycket folk', 'Löstes direkt']); } l.push(post); });
    l.push({ tid: isoT(slut), text: 'Ärendet avslutat', av: av(slut) });
    s.arenden.push({ id: id(), nr: 0, rutin: rid, typ: r0.namn, plats: valj(EXPLATS[valj(platser.split(' '))]), besk: valj(besk), anm: valj(['Radio', 'Radio', 'Radio', 'Telefon', 'Telefon', 'På plats', 'Polisen']), prio, stat: 'Avslutat', oppnad: isoT(oppnad), upd: isoT(slut), folj: '', res: {}, logg: l, guide: g });
  };
  /* Alla fall en gång per antal, i blandad ordning */
  const lek = EXFALL.flatMap(f => Array(f[1]).fill(f)); for (let i = lek.length - 1; i > 0; i--) { const j = Math.floor(slump() * (i + 1)); [lek[i], lek[j]] = [lek[j], lek[i]]; }
  /* Ärenden per timme första dagen, från klockan 11 till 01. Flest under kvällens stora spelningar. */
  [1, 3, 3, 4, 5, 6, 8, 9, 11, 14, 17, 15, 12, 6].forEach((n, i) => { for (let k = 0; k < n; k++) klart(vidKl(igar, 660) + (i * 60 + mellan(0, 59)) * MIN, lek.length ? lek.pop() : valj(EXFALL)); });
  /* I dag, fram till för en stund sedan */
  const fran = Math.max(oppnar, b - 480 * MIN); for (let k = 0, n = Math.max(4, Math.round((nu - fran) / MIN / 20)); k < n; k++) { const t = fran + (nu - 80 * MIN - fran) * Math.sqrt((k + slump()) / n); if (t < nu - 80 * MIN) klart(t, valj(EXFALL.filter(f => f[5] <= 75))); }
  /* Öppna just nu */
  const n = m => isoT(nu + m * MIN), a = (rutin, plats, besk, anm, prio, stat, o, u, folj, steg, logg) => s.arenden.push({ id: id(), nr: 0, rutin, typ: s.rutiner.find(r => r.id === rutin).namn, plats, besk, anm, prio, stat, oppnad: n(o), upd: n(u), folj: folj == null ? '' : n(folj), res: {}, logg: logg.map(([m, text]) => ({ tid: n(m), text, av: 'AN' })), guide: { r: rutin, s: steg, vag: [], gjort: {} } });
  a('teknik', 'Stora torget', 'Elverk 2 stannar', 'Telefon', 'Medel', 'Väntar', -48, -24, -9, 'atgard', [[-48, 'Ärendet öppnat'], [-24, 'Site meddelad, tekniker väntar på reservdel']]);
  a('berus', 'Entré 2', 'Ung person, berusad och ensam', 'Radio', 'Medel', 'Pågår', -27, -11, 4, 'ung', [[-27, 'Ärendet öppnat'], [-22, 'Fältande socialsekreterare på väg'], [-11, 'Vårdnadshavare kontaktad, hämtar om en halvtimme']]);
  a('trafik', 'Parkeringen', 'Bil står på utryckningsvägen', 'Radio', 'Medel', 'Pågår', -14, -9, 6, 'bort', [[-14, 'Ärendet öppnat'], [-9, 'Bärgare beställd']]);
  a('sjuk', 'Mimerscenen, höger sida', 'Person har ramlat', 'Radio', 'Hög', 'Pågår', -6, -4, 3, 'allvarlig', [[-6, 'Ärendet öppnat'], [-4, 'Röda korset meddelat']]);
  a('trangsel', 'Entrén vid Mimerscenen', 'Kön når gångbanan', 'Radio', 'Låg', 'Ny', -2, -2, 8, 'start', [[-2, 'Ärendet öppnat']]);
  s.arenden.sort((x, y) => ms(x.oppnad) - ms(y.oppnad)).forEach(x => { x.nr = s.nr++; });

  /* Loggboken */
  const lg = (t, text) => s.logg.push({ id: id(), tid: isoT(t), text, av: av(t) });
  for (const [k, text] of [[1005, 'Sambandscentralen är bemannad'], [1040, 'Genomgång klar med alla arbetsledare'], [1108, 'Alla talgrupper provade, en radio vid Entré 2 svarar inte'], [1121, 'Radion vid Entré 2 fungerar efter batteribyte'], [1130, 'Entréerna är öppna'], [1405, 'Avstämning med Polisen: lugnt, inget att rapportera'], [1522, 'Räddningstjänsten har gått igenom utryckningsvägarna'], [1650, 'Ungefär 4 500 besökare på området'], [1800, 'Operatörsbyte, överlämning klar'], [1812, 'Avstämning med Räddningstjänsten, inget nytt'], [1940, 'Ungefär 9 000 besökare på området'], [2035, 'Utrop uppläst: Backa från scenen'], [2048, 'Säkerhetschefen flyttar fyra ordningsvakter till Mimerscenen'], [2110, 'Entré 1 stängd tillfälligt på grund av hög publiktäthet'], [2132, 'Entré 1 öppen igen'], [2205, 'Utrop uppläst: Barn som letar efter sin vuxna'], [2230, 'Ungefär 14 000 besökare på området'], [2318, 'Utrop uppläst: Backa från scenen'], [2345, 'Polisen förstärker vid busshållplatsen inför hemgång'], [5, 'Sista spelningen är slut, publiken lämnar i lugn takt'], [20, 'Serveringarna är stängda'], [110, 'Området är tomt, väktare tar över']]) lg(vidKl(igar, Math.floor(k / 100) * 60 + k % 100), text);
  for (const [m, text] of [[-500, 'Sambandscentralen är bemannad'], [-445, 'Genomgång klar med alla arbetsledare'], [-412, 'Alla talgrupper provade och fungerar'], [-262, 'Avstämning med Polisen: räknar med mer folk än i går'], [-150, 'Ungefär 6 000 besökare på området'], [-64, 'Utrop uppläst: Backa från scenen'], [-20, 'SMHI varnar för kraftig vind i kväll, Site kontrollerar tälten']]) if (b + m * MIN >= oppnar) lg(b + m * MIN, text);
  return s;
}
/* Exemplets sambandsplan, med neutrala namn på talgrupperna. T talar och lyssnar, L lyssnar bara. */
const EXTG = { Operatörer: 'TTLT.', 'Stabschef trygghets- och ledningscentral': 'L....', Arrangör: 'L....', Säkerhetschef: 'TL...', 'Biträdande säkerhetschef': 'L....', Publiksäkerhetschef: 'T.T..', 'Gruppchef Entré 1': '..T..', 'Gruppchef Entré 2': '..T..', 'Gruppchef Entré 3': '..T..', 'Gruppchef Dike': '..T.L', 'Gruppchef Backstage/VIP': '..T..', 'Gruppchef jour/bevakning': '.T...', 'Frivilliga beredskapsgruppen': '..T..', 'Arbetsledare ordningsvakter': 'TT...', 'Arbetsledare ordningsvakter servering': '.T...', 'Arbetsledare Röda korset': 'T..T.', 'Arbetsledare fältande socialsekreterare': '...T.', Scen: 'L...T', 'Front of house': '....T', Site: '....T', Hospitality: '....T' };
function exPlan(s) {
  s.talgrupper = nyaTalgrupper().map((g, i) => ({ ...g, syfte: ['Ledning', 'Ordning', 'Entréer och publik', 'Sjukvård och stöd', 'Scen och teknik'][i] }));
  s.org.forEach(n => { n.tg = {}; [...(EXTG[n.roll] || '')].forEach((c, i) => { if (c !== '.') n.tg[s.talgrupper[i].id] = c.toLowerCase(); }); n.tfnNas = ['Tjänsteman i beredskap', 'Polisens insatschef', 'Kommunikation'].includes(n.roll); });
  synkKanal(s);
}
/* Ett exempel som sparades innan sambandsplanen fanns får exemplets plan */
const exSamband = (s, x) => { if (s.exempel && !Array.isArray(x.talgrupper) && s.org.some(n => n.roll === 'Säkerhetschef' && /^Jonas Ek/.test(n.namn))) exPlan(s); };
/* Den som har kvar det gamla, orörda exemplet får det nya. Rutiner, organisation och inställningar behålls. */
const GAMMALT_EX = 'Elverk 2 stannar|Person har ramlat|Kön når gångbanan';
function nyttExempel(s) {
  if (!s?.exempel || s.arenden.length !== 3 || s.spel.length !== 8 || s.arenden.map(a => a.besk).join('|') !== GAMMALT_EX || s.arenden.some(a => a.logg.length > 2) || s.logg.length) return s;
  const e = exempel(); return { ...e, rutiner: s.rutiner, org: s.org, talgrupper: s.talgrupper, utrop: s.utrop, scenarier: s.scenarier, inst: { ...s.inst, start: e.inst.start } };
}
