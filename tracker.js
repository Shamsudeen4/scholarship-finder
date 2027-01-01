// Builds the Excel tracker. No page code, and no library: an .xlsx file is a zip of small XML files.
const RESULTS = { waiting: 'Waiting for an answer', interview: 'Interview', accepted: 'Accepted', rejected: 'Rejected' };

// rows: [{ name, uni, country, money, deadline, stand, look, met, missing, confirm, next, by, applied, result, url }], dates as YYYY-MM-DD
const COLS = [['Scholarship', 34], ['School', 30], ['Country', 16], ['What you get', 30], ['Deadline', 13], ['Days left', 11], ['Where you stand', 19], ['Requirements you meet', 44], ['Still missing', 38], ['To confirm', 44], ['Next step', 28], ['Do it by', 13], ['Applied on', 13], ['Result', 22], ['Official page', 16], ['My notes', 40]];
const LOOKS = { ready: ['ECFDF5', '047857'], ask: ['EFF6FF', '1D4ED8'], fix: ['FEF2F2', 'B91C1C'], no: ['F1F5F9', '475569'] };
const xml = t => String(t ?? '').replace(/[^\t\n\r\x20-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const serial = iso => Math.round(Date.parse(iso) / 864e5) + 25569;

function sheet(rows, today) {
  const at = (c, r) => 'ABCDEFGHIJKLMNOP'[c] + r, FIRST = 5, last = FIRST - 1 + rows.length;
  // Text is always stored as text, so nothing typed by anyone can run as a formula
  const text = (c, r, t, s) => t ? `<c r="${at(c, r)}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${xml(t)}</t></is></c>` : `<c r="${at(c, r)}" s="${s}"/>`;
  const date = (c, r, iso) => iso ? `<c r="${at(c, r)}" s="5"><v>${serial(iso)}</v></c>` : `<c r="${at(c, r)}" s="5"/>`;
  const list = l => l.map(t => (l.length > 1 ? '• ' : '') + t).join('\n');
  const body = rows.map((x, i) => { const r = i + FIRST, d = x.deadline ? serial(x.deadline) - serial(today) : null;
    // Days left is a formula, so it is right whenever the file is opened
    const days = x.deadline && !x.applied && x.look !== 'done' ? `<c r="F${r}" s="6"${d < 0 ? ' t="str"' : ''}><f>IF(E${r}="","",IF(E${r}&lt;TODAY(),"Closed",E${r}-TODAY()))</f><v>${d < 0 ? 'Closed' : d}</v></c>` : text(5, r, '', 6);
    return `<row r="${r}">${text(0, r, x.name, 4)}${text(1, r, x.uni, 3)}${text(2, r, x.country, 3)}${text(3, r, x.money, 3)}${date(4, r, x.deadline)}${days}${text(6, r, x.stand, { ready: 7, ask: 8, fix: 9, no: 10, done: 7 }[x.look])}${text(7, r, list(x.met), 3)}${text(8, r, list(x.missing), 3)}${text(9, r, list(x.confirm), 3)}${text(10, r, x.next, 3)}${date(11, r, x.by)}${date(12, r, x.applied)}${text(13, r, RESULTS[x.result], 3)}${text(14, r, 'Open page', 11)}${text(15, r, '', 3)}</row>`; }).join('');
  return `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:P${last}"/><sheetViews><sheetView showGridLines="0" workbookViewId="0"><pane xSplit="1" ySplit="4" topLeftCell="B5" activePane="bottomRight" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="16"/>
<cols>${COLS.map(([, w], i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>
<sheetData><row r="1" ht="26" customHeight="1">${text(0, 1, 'My scholarship tracker', 1)}</row><row r="2">${text(0, 2, 'Rules and dates change, so check the official page before you apply.', 12)}</row><row r="3">${text(0, 3, 'This is a copy from', 12)}<c r="B3" s="13"><v>${serial(today)}</v></c></row><row r="4" ht="22" customHeight="1">${COLS.map(([t], i) => text(i, 4, t, 2)).join('')}</row>${body}</sheetData>
<autoFilter ref="A4:P${last}"/><conditionalFormatting sqref="F${FIRST}:F${last}"><cfRule type="expression" dxfId="0" priority="1"><formula>AND(ISNUMBER(F${FIRST}),F${FIRST}&lt;7)</formula></cfRule><cfRule type="expression" dxfId="1" priority="2"><formula>F${FIRST}="Closed"</formula></cfRule></conditionalFormatting>
<dataValidations count="1"><dataValidation type="list" allowBlank="1" sqref="N${FIRST}:N${last + 200}"><formula1>"${Object.values(RESULTS).join(',')}"</formula1></dataValidation></dataValidations>
<hyperlinks>${rows.map((_, i) => `<hyperlink ref="O${i + FIRST}" r:id="rId${i + 1}"/>`).join('')}</hyperlinks><pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToHeight="0"/></worksheet>`;
}
// A second sheet with every date in order, because one scholarship can have several steps
const DATES = [['Scholarship', 38], ['Step', 34], ['Opens', 13], ['Closes', 13], ['Time', 20], ['Days left', 11], ['Done', 10], ['School', 32]];
function dates(rows, today) {
  const at = (c, r) => String.fromCharCode(65 + c) + r;
  const text = (c, r, t, s) => t ? `<c r="${at(c, r)}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${xml(t)}</t></is></c>` : `<c r="${at(c, r)}" s="${s}"/>`, date = (c, r, iso) => iso ? `<c r="${at(c, r)}" s="5"><v>${serial(iso)}</v></c>` : `<c r="${at(c, r)}" s="5"/>`;
  const l = rows.flatMap(x => (x.parts || []).map(p => ({ x, p }))).sort((a, b) => a.p.closes.localeCompare(b.p.closes)), last = Math.max(2, l.length + 1);
  const body = l.map(({ x, p }, i) => { const r = i + 2, d = serial(p.closes) - serial(today);
    return `<row r="${r}">${text(0, r, x.name, 4)}${text(1, r, p.name || 'Application', 3)}${date(2, r, p.opens)}${date(3, r, p.closes)}${text(4, r, p.time, 3)}${p.done ? text(5, r, '', 6) : `<c r="F${r}" s="6"${d < 0 ? ' t="str"' : ''}><f>IF(D${r}&lt;TODAY(),"Closed",D${r}-TODAY())</f><v>${d < 0 ? 'Closed' : d}</v></c>`}${text(6, r, p.done ? 'Yes' : 'No', 3)}${text(7, r, x.uni, 3)}</row>`; }).join('');
  return `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:H${last}"/><sheetViews><sheetView showGridLines="0" workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="16"/>
<cols>${DATES.map(([, w], i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData><row r="1" ht="22" customHeight="1">${DATES.map(([t], i) => text(i, 1, t, 2)).join('')}</row>${body}</sheetData>
<conditionalFormatting sqref="F2:F${last}"><cfRule type="expression" dxfId="0" priority="1"><formula>AND(ISNUMBER(F2),F2&lt;7)</formula></cfRule><cfRule type="expression" dxfId="1" priority="2"><formula>F2="Closed"</formula></cfRule></conditionalFormatting><pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToHeight="0"/></worksheet>`;
}
function styles() {
  const font = (c, more = '', size = 11) => `<font>${more}<sz val="${size}"/><color rgb="FF${c}"/><name val="Calibri"/></font>`, fill = c => `<fill><patternFill patternType="solid"><fgColor rgb="FF${c}"/></patternFill></fill>`, look = Object.values(LOOKS);
  const xf = (f, b, bd, num, align) => `<xf numFmtId="${num}" fontId="${f}" fillId="${b}" borderId="${bd}" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyNumberFormat="1" applyAlignment="1"><alignment vertical="top" ${align}/></xf>`, wrap = 'wrapText="1"', left = 'horizontal="left"';
  return `<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="d\\ mmm\\ yyyy"/></numFmts>
<fonts count="10">${font('0F172A')}${font('0F172A', '<b/>', 18)}${font('FFFFFF', '<b/>')}${font('0F172A', '<b/>')}${look.map(l => font(l[1], '<b/>')).join('')}${font('2563EB', '<u/>')}${font('475569')}</fonts>
<fills count="7"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${fill('0F172A')}${look.map(l => fill(l[0])).join('')}</fills>
<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left/><right/><top/><bottom style="thin"><color rgb="FFE2E8F0"/></bottom><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="14">${xf(0, 0, 0, 0, '')}${xf(1, 0, 0, 0, '')}${xf(2, 2, 0, 0, '')}${xf(0, 0, 1, 0, wrap)}${xf(3, 0, 1, 0, wrap)}${xf(0, 0, 1, 164, left)}${xf(3, 0, 1, 1, left)}${[4, 5, 6, 7].map((f, i) => xf(f, i + 3, 1, 0, wrap)).join('')}${xf(8, 0, 1, 0, '')}${xf(9, 0, 0, 0, '')}${xf(9, 0, 0, 164, left)}</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles><dxfs count="2"><dxf><font><color rgb="FF92400E"/></font><fill><patternFill><bgColor rgb="FFFEF3C7"/></patternFill></fill></dxf><dxf><font><color rgb="FFB91C1C"/></font></dxf></dxfs></styleSheet>`;
}

const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = b => { let c = 0xFFFFFFFF; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function zip(files) {
  const enc = new TextEncoder(), parts = [], dir = []; let at = 0;
  const nums = l => { const b = new Uint8Array(l.reduce((n, [s]) => n + s, 0)), v = new DataView(b.buffer); let o = 0; for (const [s, x] of l) { s === 2 ? v.setUint16(o, x, true) : v.setUint32(o, x, true); o += s; } return b; };
  for (const [name, body] of files) { const n = enc.encode(name), d = enc.encode(body), head = [[2, 20], [2, 0x800], [2, 0], [2, 0], [2, 0x21], [4, crc(d)], [4, d.length], [4, d.length], [2, n.length], [2, 0]];
    parts.push(nums([[4, 0x04034b50], ...head]), n, d); dir.push(nums([[4, 0x02014b50], [2, 20], ...head, [2, 0], [2, 0], [2, 0], [4, 0], [4, at]]), n); at += 30 + n.length + d.length; }
  const size = dir.reduce((n, b) => n + b.length, 0), all = [...parts, ...dir, nums([[4, 0x06054b50], [2, 0], [2, 0], [2, files.length], [2, files.length], [4, size], [4, at], [2, 0]])], out = new Uint8Array(all.reduce((n, b) => n + b.length, 0));
  let o = 0; for (const b of all) { out.set(b, o); o += b.length; } return out;
}
function tracker(rows, today) {
  const H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', P = 'http://schemas.openxmlformats.org/package/2006', T = 'application/vnd.openxmlformats-officedocument.spreadsheetml';
  const rels = l => `${H}<Relationships xmlns="${P}/relationships">${l.map(([t, to, out], i) => `<Relationship Id="rId${i + 1}" Type="${R}/${t}" Target="${xml(to)}"${out ? ' TargetMode="External"' : ''}/>`).join('')}</Relationships>`;
  return zip([
    ['[Content_Types].xml', `${H}<Types xmlns="${P}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${T}.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${T}.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="${T}.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="${T}.styles+xml"/></Types>`],
    ['_rels/.rels', rels([['officeDocument', 'xl/workbook.xml']])],
    ['xl/workbook.xml', `${H}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${R}"><sheets><sheet name="Tracker" sheetId="1" r:id="rId1"/><sheet name="All dates" sheetId="2" r:id="rId3"/></sheets><definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">Tracker!$A$4:$P$${rows.length + 4}</definedName><definedName name="_xlnm.Print_Titles" localSheetId="0">Tracker!$4:$4</definedName></definedNames><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`],
    ['xl/_rels/workbook.xml.rels', rels([['worksheet', 'worksheets/sheet1.xml'], ['styles', 'styles.xml'], ['worksheet', 'worksheets/sheet2.xml']])],
    ['xl/worksheets/sheet1.xml', H + sheet(rows, today)],
    ['xl/worksheets/sheet2.xml', H + dates(rows, today)],
    ['xl/worksheets/_rels/sheet1.xml.rels', rels(rows.map(x => ['hyperlink', x.url, true]))],
    ['xl/styles.xml', H + styles()]]);
}
if (typeof module !== 'undefined') module.exports = { tracker, RESULTS };
