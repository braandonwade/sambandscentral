/* ---------- Export till Excel och PDF, skapas helt i webbläsaren ---------- */
/* När ärendet avslutades. En anteckning i efterhand ändrar inte tiden. */
const stangd = a => a.logg.findLast(l => l.text === 'Ärendet avslutat')?.tid || a.upd;
const oppetI = a => Math.max(0, Math.round(((a.stat === 'Avslutat' ? ms(stangd(a)) : Date.now()) - ms(a.oppnad)) / MIN));
const exNamn = l => l.length === 1 ? `arende-${l[0].nr}-${stampel()}` : `arenden-${stampel()}`;
const crcT = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function zip(filer) {
  const enc = new TextEncoder(), d = [], cent = []; let pos = 0; const n = new Date(), tid = n.getHours() << 11 | n.getMinutes() << 5 | n.getSeconds() >> 1, dat = (n.getFullYear() - 1980) << 9 | (n.getMonth() + 1) << 5 | n.getDate();
  const huv = (sig, f) => { const b = new DataView(new ArrayBuffer(f.reduce((s, [x]) => s + x, 4))); b.setUint32(0, sig, true); let o = 4; f.forEach(([l, v]) => { l === 2 ? b.setUint16(o, v, true) : b.setUint32(o, v, true); o += l; }); return new Uint8Array(b.buffer); };
  for (const [namn, text] of Object.entries(filer)) {
    const nb = enc.encode(namn), b = enc.encode(text); let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); c = (c ^ 0xffffffff) >>> 0;
    const gem = [[2, 20], [2, 0x800], [2, 0], [2, tid], [2, dat], [4, c], [4, b.length], [4, b.length], [2, nb.length], [2, 0]], h = huv(0x04034b50, gem);
    d.push(h, nb, b); cent.push(huv(0x02014b50, [[2, 20], ...gem, [2, 0], [2, 0], [2, 0], [4, 0], [4, pos]]), nb); pos += h.length + nb.length + b.length;
  }
  const cl = cent.reduce((s, x) => s + x.length, 0), k = cent.length / 2; return new Blob([...d, ...cent, huv(0x06054b50, [[2, 0], [2, 0], [2, k], [2, k], [4, cl], [4, pos], [2, 0]])], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
function excel(l) {
  const D = t => ({ d: ms(t) });
  xlsxBok(exNamn(l), [{ namn: S.exempel ? 'Ärenden (exempeldata)' : 'Ärenden', rader: [['Nr', 'Typ', 'Plats', 'Vad har hänt', 'Kom in via', 'Prioritet', 'Status', 'Öppnat', 'Senast ändrat', 'Öppet, minuter'], ...l.map(a => [a.nr, a.typ, a.plats, a.besk, a.anm, a.prio, a.stat, D(a.oppnad), D(a.upd), oppetI(a)])], bredd: [6, 24, 28, 40, 12, 11, 12, 17, 17, 16] },
    { namn: 'Händelser', rader: [['Ärende', 'Tid', 'Av', 'Händelse', 'Anteckning', 'Tidigare anteckning', 'Typ', 'Plats'], ...l.flatMap(a => a.logg.map(g => [a.nr, D(g.tid), g.av || '', g.text, g.not || '', (g.hist || []).map(h => `${lok(ms(h.tid)).replace('T', ' ')}${h.av ? ' ' + h.av : ''}: ${h.not}`).join(' | '), a.typ, a.plats]))], bredd: [9, 17, 7, 60, 50, 40, 24, 28] },
    { namn: 'Operatörspass', rader: [['Initialer', 'Från', 'Till'], ...(S.pass || []).map(p => [p.ini, D(p.fran), p.till ? D(p.till) : 'Pågår'])], bredd: [12, 17, 17] }]);
}
/* Bygger en xlsx-fil med en eller flera flikar */
function xlsxBok(filnamn, flikar) {
  const x = s => String(s ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f￾￿]/g, '').slice(0, 32000).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const D = t => ({ d: ms(t) }), bok = n => String.fromCharCode(65 + n);
  const cell = (v, r, c) => { const p = `r="${bok(c)}${r}"`; if (r === 1) return `<c ${p} s="1" t="inlineStr"><is><t>${x(v)}</t></is></c>`; if (v && typeof v === 'object') return isNaN(v.d) ? `<c ${p} s="2"/>` : `<c ${p} s="3"><v>${(v.d - new Date(v.d).getTimezoneOffset() * MIN) / 864e5 + 25569}</v></c>`; return typeof v === 'number' ? `<c ${p} s="2"><v>${v}</v></c>` : `<c ${p} s="2" t="inlineStr"><is><t xml:space="preserve">${x(v)}</t></is></c>`; };
  const blad = (rader, bredd) => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${bredd.map((b, i) => `<col min="${i + 1}" max="${i + 1}" width="${b}" customWidth="1"/>`).join('')}</cols><sheetData>${rader.map((r, i) => `<row r="${i + 1}">${r.map((v, c) => cell(v, i + 1, c)).join('')}</row>`).join('')}</sheetData><autoFilter ref="A1:${bok(bredd.length - 1)}${rader.length}"/><pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToHeight="0"/></worksheet>`;
  const X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', M = 'application/vnd.openxmlformats-officedocument.spreadsheetml.';
  ladda(filnamn + '.xlsx', zip({
    '[Content_Types].xml': `${X}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${M}sheet.main+xml"/>${flikar.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${M}worksheet+xml"/>`).join("")}<Override PartName="/xl/styles.xml" ContentType="${M}styles+xml"/></Types>`,
    '_rels/.rels': `${X}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml': `${X}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${R}"><sheets>${flikar.map((f, i) => `<sheet name="${x(f.namn).slice(0, 31)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': `${X}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${flikar.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${R}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${flikar.length + 1}" Type="${R}/styles" Target="styles.xml"/></Relationships>`,
    'xl/styles.xml': `${X}<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="yyyy\\-mm\\-dd\\ hh:mm"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF00265A"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="left" vertical="top"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`,
    ...Object.fromEntries(flikar.map((f, i) => [`xl/worksheets/sheet${i + 1}.xml`, blad(f.rader, f.bredd)]))
  }));
}
/* PDF skapas med webbläsarens utskrift. Välj "Spara som PDF" i utskriftsrutan. */
function pdf(l) {
  const tid = t => lok(t).replace('T', ' ').replace(':', '.'), f = (k, v) => v ? `<b>${k}</b><span>${esc(v)}</span>` : '';
  let h = l.length > 1 ? `<h1>Ärenden, ${esc(S.inst.namn)}</h1><p>${l.length} ärenden, ${l.filter(a => a.stat !== 'Avslutat').length} öppna. Utskrivet ${tid(Date.now())}.${S.exempel ? ' Exempeldata.' : ''}</p>
    <table class="usum"><thead><tr><th>Nr</th><th>Typ</th><th>Plats</th><th>Prioritet</th><th>Status</th><th>Öppnat</th></tr></thead><tbody>${l.map(a => `<tr><td>${a.nr}</td><td>${esc(a.typ)}</td><td>${esc(a.plats)}</td><td>${esc(a.prio)}</td><td>${esc(a.stat)}</td><td>${tid(a.oppnad)}</td></tr>`).join('')}</tbody></table>` : '';
  h += l.map(a => `<section class="uar"><h2>Ärende ${a.nr}: ${esc(a.typ)}</h2>${l.length === 1 ? `<p>${esc(S.inst.namn)}. Utskrivet ${tid(Date.now())}.${S.exempel ? ' Exempeldata.' : ''}</p>` : ''}
    <div class="ufakta">${f('Plats', a.plats)}${f('Vad har hänt', a.besk)}${f('Kom in via', a.anm)}${f('Prioritet', a.prio)}${f('Status', a.stat)}${f('Öppnat', tid(a.oppnad))}${f(a.stat === 'Avslutat' ? 'Avslutat' : 'Senast ändrat', tid(a.upd))}${f('Öppet i', langd(oppetI(a)))}</div>
    <table class="ulogg"><thead><tr><th>Tid</th><th>Av</th><th>Händelse</th><th>Anteckning</th></tr></thead><tbody>${a.logg.map(g => `<tr><td>${tid(g.tid)}</td><td>${esc(g.av || '')}</td><td>${esc(g.text)}</td><td>${esc(g.not || '')}${(g.hist || []).map(h => `<br><small>Tidigare (${tid(h.tid)}${h.av ? ' ' + esc(h.av) : ''}): ${esc(h.not)}</small>`).join('')}</td></tr>`).join('')}</tbody></table></section>`).join('');
  let u = document.getElementById('utskrift'); if (!u) { u = document.createElement('div'); u.id = 'utskrift'; document.body.append(u); }
  u.innerHTML = h; const titel = document.title; document.title = exNamn(l); document.body.classList.add('skriv');
  const klar = () => { document.body.classList.remove('skriv'); u.innerHTML = ''; document.title = titel; removeEventListener('afterprint', klar); };
  addEventListener('afterprint', klar); toast('Välj Spara som PDF i utskriftsrutan.'); setTimeout(() => { print(); setTimeout(() => { if (document.body.classList.contains('skriv') && !matchMedia('print').matches) klar(); }, 1500); }, 60);
}
const exporten = { excel, pdf };
