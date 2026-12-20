# Sambandscentral

Operatörsverktyg för sambandscentralen på Västerås Cityfestival: översikt, ärenden med guidade rutiner, schema och organisation.

Allt som skrivs in sparas bara i webbläsaren på den dator som används. Inget skickas till GitHub eller någon annan server. Sidan hämtar bara väder från SMHI och VMA från Sveriges Radio.

## Så är det uppbyggt

| Fil | Innehåll |
|---|---|
| `kalla/vyer.js` | Alla vyer: översikt, ärenden, rutiner, inställningar |
| `kalla/schema.js` | Schemat: artistprogram och att göra, en dag i taget |
| `kalla/logg.js` | Loggboken och snabbval av platser i Nytt ärende |
| `kalla/utrop.js` | Färdiga utrop att läsa upp, på svenska och engelska |
| `kalla/vader.js` | Väderprognos för i dag och i morgon |
| `kalla/rapport.js` | Dagrapport och statistik, med export till Excel och PDF |
| `kalla/ovning.js` | Övningsläge med scenarier och resultat |
| `kalla/rutiner.js` | Grundrutinerna (frågor, svar och åtgärder) |
| `kalla/bas.js` | Lagring, uppdatering av sparade uppgifter, exempeldata, väder och VMA |
| `kalla/org.js` | Organisationsträdet |
| `kalla/editor.js` | Processlinjen för att ändra rutiner |
| `kalla/runsheet.js` | Inläsning av runsheet från Excel |
| `kalla/drift.js` | Operatörspass, sparning till fil, skydd av lagringen, vaken skärm och installation som app |
| `kalla/export.js` | Export till Excel och utskrift av ärenden |
| `kalla/ikoner.js` | Ikoner (Lucide, ISC-licens) |
| `kalla/stil.css` | Utseende |
| `kalla/dm.woff2` | Typsnittet DM Sans (SIL Open Font License 1.1) |
| `kalla/bygg.py` | Sätter ihop allt till en enda fil, `index.html` |
| `sw.js` | Sparar en kopia av sidan så att den öppnas även utan nät |
| `manifest.webmanifest`, `ikon-*.png`, `apple-touch-icon.png` | Gör att sidan kan installeras som app med egen ikon |

## Så publiceras en ändring

1. Ändra en fil i mappen `kalla` direkt här på GitHub (pennan uppe till höger i filen) och spara med **Commit changes**.
2. GitHub bygger och publicerar sidan automatiskt. Det tar ungefär en minut. Du ser hur det går under fliken **Actions**.
3. Under **History** i varje fil ser du exakt vilka rader som har ändrats, och kan gå tillbaka till en tidigare version.

## Bygga på egen dator

Kräver Python 3.9 eller senare.

    python kalla/bygg.py index.html
