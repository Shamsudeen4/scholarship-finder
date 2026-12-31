// Gets the text out of a transcript: PDF text first, then text recognition for scans and photos.
// Everything runs in the browser, so the file never leaves the student's device.
const scan = (() => {
  const base = new URL('.', document.currentScript.src).href + 'vendor/';
  const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('load')); document.head.append(s); });
  let pdf, ocr, tell = () => {};
  const pdfLib = () => pdf ||= import(base + 'pdf.min.mjs').then(m => { m.GlobalWorkerOptions.workerSrc = base + 'pdf.worker.min.mjs'; return m; }).catch(e => { pdf = null; throw e; });
  const reader = () => ocr ||= (async () => { if (!window.Tesseract) await script(base + 'ocr/tesseract.min.js');
    const w = await Tesseract.createWorker('eng', 1, { workerPath: base + 'ocr/worker.min.js', corePath: base + 'ocr', langPath: base + 'ocr', workerBlobURL: false, logger: m => { if (m.status === 'recognizing text') tell(m.progress); } });
    await w.setParameters({ tessedit_pageseg_mode: '6', preserve_interword_spaces: '1', user_defined_dpi: '300' }); return w; })().catch(e => { ocr = null; throw e; });

  // Words with their place on the page become lines again
  function lines(items) {
    const rows = [];
    for (const t of items.filter(t => t.str.trim()).map(t => ({ s: t.str, x: t.transform[4], y: t.transform[5], h: Math.abs(t.height) || 8 })).sort((a, b) => b.y - a.y)) {
      const r = rows.at(-1); r && Math.abs(r.y - t.y) < Math.max(2, t.h * .45) ? r.items.push(t) : rows.push({ y: t.y, items: [t] });
    }
    return rows.map(r => r.items.sort((a, b) => a.x - b.x).map(t => t.s).join(' ')).join('\n');
  }
  const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.round(w), height: Math.round(h) });
  function turned(src, w, h, k, deg) {
    const side = Math.abs(deg) > 45, c = canvas((side ? h : w) * k, (side ? w : h) * k), g = c.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.translate(c.width / 2, c.height / 2); g.rotate(deg * Math.PI / 180); g.drawImage(src, -w * k / 2, -h * k / 2, w * k, h * k); return c;
  }
  // Grey values with shadows evened out: paper becomes white whatever the light was
  function flat(c) {
    const w = c.width, h = c.height, d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data, v = new Uint8Array(w * h), I = new Float64Array((w + 1) * (h + 1)), R = Math.round(w / 45);
    for (let y = 0, i = 0; y < h; y++) { let s = 0; for (let x = 0; x < w; x++, i++) { s += v[i] = (d[i * 4] * 77 + d[i * 4 + 1] * 150 + d[i * 4 + 2] * 29) >> 8; I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + s; } }
    const o = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) { const t = Math.max(0, y - R), b = Math.min(h, y + R); for (let x = 0; x < w; x++) { const l = Math.max(0, x - R), r = Math.min(w, x + R);
      const m = (I[b * (w + 1) + r] - I[t * (w + 1) + r] - I[b * (w + 1) + l] + I[t * (w + 1) + l]) / ((b - t) * (r - l)); o[y * w + x] = Math.min(255, v[y * w + x] / (m * .93 || 1) * 255); } }
    return { w, h, o };
  }
  // The angle at which rows of text line up best
  function tilt(src, w, h, deg) {
    const { w: W, h: H, o } = flat(turned(src, w, h, 900 / Math.max(w, h), deg)), pts = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (o[y * W + x] < 150) pts.push(x - W / 2, y);
    let best = 0, top = -1; const score = a => { const t = Math.tan(a * Math.PI / 180), n = new Float64Array(H + 200); for (let i = 0; i < pts.length; i += 2) { const y = Math.round(pts[i + 1] - pts[i] * t) + 100; if (y >= 0 && y < n.length) n[y]++; } let s = 0; for (let i = 1; i < n.length; i++) s += (n[i] - n[i - 1]) ** 2; if (s > top) { top = s; best = a; } };
    for (let a = -8; a <= 8; a += .5) score(a); const mid = best; for (let a = mid - .4; a <= mid + .4; a += .1) score(a);
    return best;
  }
  // Table borders confuse text recognition, so long straight lines are rubbed out
  function noLines({ w, h, o }) {
    const rub = new Uint8Array(w * h), run = (n, m, at, min) => { for (let a = 0; a < n; a++) { let from = 0, gap = 0; for (let b = 0; b <= m; b++) { const dark = b < m && (o[at(a, b)] < 170); if (dark) gap = 0; else if (++gap > 2 || b === m) { if (b - gap - from >= min) for (let c = from; c <= b - gap; c++) rub[at(a, c)] = 1; from = b + 1; } } } };
    run(h, w, (y, x) => y * w + x, w / 22); run(w, h, (x, y) => y * w + x, w / 30);
    const c = canvas(w, h), g = c.getContext('2d'), img = g.createImageData(w, h);
    for (let i = 0; i < w * h; i++) { let v = o[i] > 185 ? 255 : o[i]; for (let d = 0; d < 4 && v < 255; d++) if (rub[i - d] || rub[i + d] || rub[i - d * w] || rub[i + d * w]) v = 255;
      img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255; }
    g.putImageData(img, 0, 0); return c;
  }
  async function look(src, w, h) {
    const r = await reader(), k = Math.min(2300 / Math.min(w, h), 3300 / Math.max(w, h));
    const read = async deg => (await r.recognize(noLines(flat(turned(src, w, h, k, deg - tilt(src, w, h, deg)))))).data;
    let best = await read(0);
    // A photo taken sideways reads as nonsense, so try the other ways up
    if (best.confidence < 60) for (const deg of [90, -90]) { const d = await read(deg); if (d.confidence > best.confidence + 8) best = d; if (best.confidence > 70) break; }
    return best.text;
  }
  // say(text) shows progress. enough(text) tells if the PDF text is already good.
  return async function (files, say, enough) {
    let text = '';
    for (const f of files) {
      if (/^text\//.test(f.type) || /\.txt$/i.test(f.name)) { text += '\n' + await f.text(); continue; }
      if (f.type === 'application/pdf' || /\.pdf$/i.test(f.name)) {
        say('Opening your PDF…');
        const lib = await pdfLib(), doc = await lib.getDocument({ data: await f.arrayBuffer() }).promise, n = Math.min(doc.numPages, 12); let own = '';
        for (let i = 1; i <= n; i++) own += '\n' + lines((await (await doc.getPage(i)).getTextContent()).items);
        if (!enough(own)) { own = '';
          for (let i = 1; i <= n; i++) { tell = p => say(`Reading page ${i} of ${n}: ${Math.round(p * 100)}%`); say(`This PDF is a scan. Reading page ${i} of ${n}…`);
            const pg = await doc.getPage(i), one = pg.getViewport({ scale: 1 }), v = pg.getViewport({ scale: Math.min(2400 / Math.min(one.width, one.height), 3400 / Math.max(one.width, one.height)) }), c = document.createElement('canvas'); c.width = v.width; c.height = v.height;
            await pg.render({ canvasContext: c.getContext('2d'), viewport: v }).promise; own += '\n' + await look(c, c.width, c.height); } }
        text += '\n' + own; continue;
      }
      const at = files.length > 1 ? `photo ${files.indexOf(f) + 1} of ${files.length}` : 'your photo'; say(`Reading ${at}…`); tell = p => say(`Reading ${at}: ${Math.round(p * 100)}%`);
      const img = await createImageBitmap(f).catch(() => { throw new Error('type'); }); text += '\n' + await look(img, img.width, img.height);
    }
    return text;
  };
})();
