# Bygger index.html av källfilerna i den här mappen.
# Kör: python bygg.py [utfil]   (utan utfil skrivs index.html i den här mappen)
import base64,datetime,hashlib,os,sys,zoneinfo
MAPP=os.path.dirname(os.path.abspath(__file__))
UT=sys.argv[1] if len(sys.argv)>1 else os.path.join(MAPP,'index.html')
ver=datetime.datetime.now(zoneinfo.ZoneInfo('Europe/Stockholm')).strftime('%Y-%m-%d %H.%M')
r=lambda f:open(os.path.join(MAPP,f),encoding='utf8').read()
font=base64.b64encode(open(os.path.join(MAPP,'dm.woff2'),'rb').read()).decode()
h=f'''<!DOCTYPE html>
<html lang="sv">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#00265A">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="ikon-192.png">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<!-- Sidan får bara kontakta de öppna datakällorna nedan. Inmatade uppgifter lämnar aldrig datorn. -->
<script>
/* Spärren gäller när sidan öppnas direkt. I en förhandsvisning lägger visningen in egen kod, som spärren annars stoppar. */
if (window.top === window) document.write('<meta http-equiv="Content-Security-Policy" content="default-src \\'none\\'; script-src \\'sha256-KODENS-AVTRYCK\\'; style-src \\'unsafe-inline\\'; font-src data:; img-src data: \\'self\\'; connect-src \\'self\\' https://opendata-download-metfcst.smhi.se https://opendata-download-warnings.smhi.se https://vmaapi.sr.se; worker-src \\'self\\'; manifest-src \\'self\\'; form-action \\'none\\'; base-uri \\'none\\'">');
/* Visar var ett oväntat fel uppstod, så att det går att rätta */
const radnr = () => +((new Error().stack || '').match(/:\\d+:\\d+/g)?.[1]?.split(':')[1] || 0), egna = [];
addEventListener('error', e => {{ if (!e.message || document.getElementById('felruta')) return; if (egna.length === 2 && e.lineno && (e.lineno < egna[0] || e.lineno > egna[1])) return; /* fel i kod som en förhandsvisning har lagt till */ const d = document.createElement('div'); d.id = 'felruta'; d.style.cssText = 'position:fixed;left:1rem;bottom:1rem;max-width:40rem;background:#fac6cb;color:#00265a;padding:.8rem 1rem;z-index:99;font:15px Arial'; const t = document.createElement('p'); t.textContent = 'Något gick fel, men dina uppgifter är kvar. Skicka den här texten: ' + e.message + ', rad ' + e.lineno + ':' + e.colno + (e.filename ? ', ' + e.filename.split(/[?#]/)[0].slice(-50) : '') + ', version {ver}'; const k = document.createElement('button'); k.textContent = 'Stäng'; k.onclick = () => d.remove(); d.append(t, k); (document.body || document.documentElement).append(d); }});
</script>
<title>Sambandscentral</title>
<style>/* DM Sans: SIL Open Font License 1.1 */
@font-face{{font-family:"DM Sans";src:url(data:font/woff2;base64,{font}) format("woff2");font-weight:100 1000}}
{r('stil.css')}</style>
</head>
<body>
<div id="rad"></div>
<main id="sida"></main>
<script>
egna.push(radnr());
const VERSION = '{ver}';
{r('ikoner.js')}
{r('rutiner.js')}
{r('bas.js')}
{r('export.js')}
{r('editor.js')}
{r('org.js')}
{r('samband.js')}
{r('runsheet.js')}
{r('drift.js')}
{r('kopior.js')}
{r('schema.js')}
{r('logg.js')}
{r('utrop.js')}
{r('vader.js')}
{r('rapport.js')}
{r('analys.js')}
{r('overlamning.js')}
{r('ovning.js')}
{r('exempel.js')}
{r('vyer.js')}
egna.push(radnr());</script>
</body>
</html>
'''
# Webbläsaren kör bara kod med rätt avtryck. Kod som smugglas in i uppgifterna stoppas, även om en ruta i koden skulle släppa igenom den.
kod=h[h.rindex('<script>')+8:h.rindex('</script>')]
h=h.replace('KODENS-AVTRYCK',base64.b64encode(hashlib.sha256(kod.encode('utf8')).digest()).decode())
open(UT,'w',encoding='utf8').write(h);print(UT,len(h))
# Sidan läser version.txt för att se om det finns en nyare version
open(os.path.join(os.path.dirname(os.path.abspath(UT)),'version.txt'),'w',encoding='utf8').write(ver+'\n')
