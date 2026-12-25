/* Passport MRZ recognition (runs fully in the browser; Tesseract.js files are bundled in ocr/).
   Reads the two machine-readable lines at the bottom of the passport data page (ICAO 9303 TD3),
   validates check digits and returns surname / given names / document number / birth date / sex. */
(function () {
  'use strict';

  var base = null;            // URL of the ocr/ folder on this site
  var tesseractPromise = null;
  var workerPromise = null;
  var currentLogger = null;
  var WHITELIST = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<';

  function setBase(url) {
    base = String(url || '').replace(/\/?$/, '/');
  }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  // ---------------------------------------------------------------- MRZ parsing (pure functions)

  var CHECK_WEIGHTS = [7, 3, 1];
  function mrzCharValue(code) {
    if (code === 60) return 0;                 // '<'
    if (code >= 48 && code <= 57) return code - 48;
    if (code >= 65 && code <= 90) return code - 55;
    return -1;
  }
  function mrzCheckDigit(str) {
    var sum = 0;
    for (var i = 0; i < str.length; i++) {
      var v = mrzCharValue(str.charCodeAt(i));
      if (v < 0) return -1;
      sum += v * CHECK_WEIGHTS[i % 3];
    }
    return sum % 10;
  }

  var DIGIT_FIX = { O: '0', Q: '0', D: '0', U: '0', I: '1', L: '1', J: '1', Z: '2', S: '5', B: '8', G: '6', T: '7', A: '4' };
  function fixDigits(s) {
    return String(s).replace(/[A-Z]/g, function (c) { return DIGIT_FIX[c] || c; });
  }
  var LETTER_FIX = { '5': 'S', '0': 'O', '1': 'I', '8': 'B', '2': 'Z', '6': 'G', '4': 'A', '7': 'T' };
  function fixLetters(s) {
    return String(s).replace(/[0-9]/g, function (c) { return LETTER_FIX[c] || c; });
  }

  function cleanLine(l) {
    return String(l || '').toUpperCase()
      .replace(/[\s\u00a0]+/g, '')
      .replace(/[\u00ab\u2039\u3008\u300a]/g, '<')
      .replace(/[^A-Z0-9<]/g, '');
  }

  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function todayIso() {
    var d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function mrzDate(s, isExpiry) {
    if (!/^\d{6}$/.test(s)) return null;
    var yy = +s.slice(0, 2), mm = +s.slice(2, 4), dd = +s.slice(4, 6);
    var cy = new Date().getFullYear() % 100;
    var year = isExpiry ? (yy >= 70 ? 1900 + yy : 2000 + yy) : (yy <= cy + 1 ? 2000 + yy : 1900 + yy);
    if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return null;
    var d = new Date(year, mm - 1, dd);
    if (d.getFullYear() !== year || d.getMonth() !== mm - 1 || d.getDate() !== dd) return null;
    var iso = year + '-' + pad2(mm) + '-' + pad2(dd);
    if (!isExpiry && iso >= todayIso()) return null;
    return { iso: iso };
  }

  // Line 1 example: P<RUSSPIRKIN<<VALERII<<<<<<<<<<<<<<<<<<<<<<<<<<
  // OCR often mangles runs of '<' (e.g. "P<RUSSPIRKINC<VALERII"), so the line is returned as a raw
  // "rest" after the issuing state and voted across many crops in voteNames().
  function line1Candidate(text) {
    var s = cleanLine(text);
    var from = 0;
    while (from < s.length) {
      var r = s.slice(from).search(/RU[5S]/);
      if (r < 0) return null;
      r += from;
      var pNear = (r >= 1 && s.charAt(r - 1) === 'P') ||
        (r >= 2 && s.charAt(r - 2) === 'P') ||
        (r >= 3 && s.charAt(r - 3) === 'P');
      if (pNear && r <= 40) {
        var rest = s.slice(r + 3);
        var m = rest.match(/^[A-Z]+/);
        if (m && m[0].length >= 2) return { issuing: 'RUS', rest: rest, lead: m[0] };
      }
      from = r + 1;
    }
    return null;
  }

  function looksLikeLine1(s) {
    if (s.length < 20 || s.indexOf('<') < 0) return false;
    var c = line1Candidate(s);
    return !!(c && c.rest.length >= 6);
  }

  // TD3 line 2: 6711341779RUS9911123M2910286<<<<<<<<<<<<<<<06
  //            [passport 9][chk][nat 3][dob 6][chk][sex][exp 6][chk][optional 14][chk]
  // Scans all 28-char windows so leading/trailing OCR noise does not matter.
  function parseCheckLine(line) {
    var s = cleanLine(line);
    if (s.length < 28) return null;
    var best = null, bestScore = -1;
    for (var off = 0; off + 28 <= s.length; off++) {
      var v = s.slice(off, off + 28);
      var natRaw = v.slice(10, 13);
      var natFixed = fixLetters(natRaw);
      if (!/^[A-Z]{3}$/.test(natFixed)) continue;
      var attempts = [
        { pn: v.slice(0, 9), pnc: v.charAt(9), dob: v.slice(13, 19), dobc: v.charAt(19), sex: v.charAt(20), exp: v.slice(21, 27), expc: v.charAt(27) },
        { pn: fixDigits(v.slice(0, 9)), pnc: fixDigits(v.charAt(9)), dob: fixDigits(v.slice(13, 19)), dobc: fixDigits(v.charAt(19)), sex: v.charAt(20), exp: fixDigits(v.slice(21, 27)), expc: fixDigits(v.charAt(27)) }
      ];
      for (var ai = 0; ai < attempts.length; ai++) {
        var a = attempts[ai];
        if (!/^\d{9}$/.test(a.pn) || !/^\d$/.test(a.pnc)) continue;
        if (!/^\d{6}$/.test(a.dob) || !/^\d$/.test(a.dobc)) continue;
        if (a.sex !== 'M' && a.sex !== 'F' && a.sex !== '<') continue;
        if (mrzCheckDigit(a.pn) !== +a.pnc) continue;
        if (mrzCheckDigit(a.dob) !== +a.dobc) continue;
        var bd = mrzDate(a.dob, false);
        if (!bd) continue;
        var expiry = '', expOk = false;
        if (/^\d{6}$/.test(a.exp) && /^\d$/.test(a.expc) && mrzCheckDigit(a.exp) === +a.expc) {
          var ex = mrzDate(a.exp, true);
          if (ex) { expiry = ex.iso; expOk = true; }
        }
        var det = {
          idNumber: a.pn,
          birthDate: bd.iso,
          sex: a.sex === 'M' ? '1' : (a.sex === 'F' ? '2' : ''),
          nationality: natFixed,
          expiry: expiry
        };
        var score = (natFixed === 'RUS' ? 4 : 0) + (expOk ? 2 : 0) + (det.sex ? 1 : 0);
        if (score > bestScore) { bestScore = score; best = det; }
        if (score >= 7) return det;
      }
    }
    return best;
  }

  // Kept for tests / external callers: parse two lines into a full result.
  function parseMRZText(text) {
    if (!text) return null;
    var lines = String(text).split(/\r?\n/).map(cleanLine).filter(function (l) { return l.length >= 8; });
    var det = null, nameCands = [];
    for (var i = 0; i < lines.length; i++) {
      if (!det) { var d = parseCheckLine(lines[i]); if (d) det = d; }
      if (looksLikeLine1(lines[i])) { var c = line1Candidate(lines[i]); if (c) nameCands.push(c); }
    }
    if (!det) return null;
    var names = voteNames(nameCands);
    var res = {
      idNumber: det.idNumber, birthDate: det.birthDate, sex: det.sex,
      nationality: det.nationality, expiry: det.expiry,
      surname: names ? names.surname : '', given: names ? (names.given || '') : '',
      partial: true
    };
    res.ok = !!(res.surname && res.given && res.idNumber && res.birthDate && res.sex);
    return res;
  }

  // Majority vote on the longest surname prefix present in >= 2/3 of candidates.
  function commonPrefixByMajority(list) {
    var maxLen = 0, i, L;
    for (i = 0; i < list.length; i++) if (list[i].length > maxLen) maxLen = list[i].length;
    var threshold = Math.max(2, Math.ceil(list.length * 2 / 3));
    for (L = Math.min(maxLen, 24); L >= 2; L--) {
      var counts = {}, best = '', bestN = 0;
      for (i = 0; i < list.length; i++) {
        if (list[i].length < L) continue;
        var p = list[i].slice(0, L);
        counts[p] = (counts[p] || 0) + 1;
        if (counts[p] > bestN) { bestN = counts[p]; best = p; }
      }
      if (bestN >= threshold) return best;
    }
    // Fallback: most frequent full lead (shorter wins on a tie)
    var full = {}, bestLead = '', bestVotes = 0;
    for (i = 0; i < list.length; i++) {
      var s = list[i];
      full[s] = (full[s] || 0) + 1;
      if (full[s] > bestVotes || (full[s] === bestVotes && s.length < bestLead.length)) { bestVotes = full[s]; bestLead = s; }
    }
    return bestVotes >= 2 ? bestLead : null;
  }

  // Given-name fragment of one line-1 candidate: the first letter run (>= 2 chars) after the
  // surname, skipping single-char fragments (a mangled '<<' such as "K<" or "S<").
  function givenFragment(rem) {
    var s = String(rem || '').replace(/^<+/, '');
    var parts = s.split('<');
    for (var i = 0; i < parts.length; i++) {
      var m = parts[i].match(/^[A-Z0-9]{2,30}/);
      if (m) return { text: m[0], cleanEnd: i < parts.length - 1 };
    }
    return null;
  }

  function voteNames(cands) {
    if (!cands || !cands.length) return null;
    var leads = cands.map(function (c) { return String(c.lead || '').slice(0, 24); }).filter(function (s) { return s.length >= 2; });
    if (!leads.length) return null;
    var surname = commonPrefixByMajority(leads);
    if (!surname || surname.length < 2) return null;

    // Collect candidate strings that share the voted surname.
    var gs = [];
    cands.forEach(function (c) {
      var rest = c.rest || '';
      if (rest.indexOf(surname) !== 0) return;
      var rem = rest.slice(surname.length);
      var f = givenFragment(rem);
      if (f) gs.push({ s: f.text, cleanEnd: f.cleanEnd });
    });
    if (!gs.length) return { surname: surname, given: '', givenVotes: 0 };

    // OCR often glues separator/filler junk to the name: a mangled '<<' before it ("CALINA",
    // "CCALINA") and runs of '<' after it read as letters ("ALINACLLC...", "ALINAZKZ").
    // 1) Seed: the longest prefix (len >= 2) found within the first 5 chars of >= 60% of candidates.
    var total = gs.length, i, k, L, pos, ch;
    var maxLen = 0;
    for (i = 0; i < total; i++) if (gs[i].s.length > maxLen) maxLen = gs[i].s.length;
    var seed = '';
    for (L = Math.min(maxLen, 16); L >= 2 && !seed; L--) {
      var pc = {};
      for (i = 0; i < total; i++) {
        var seen = {}, s = gs[i].s;
        for (k = 0; k <= 4 && k + L <= s.length; k++) {
          var p = s.slice(k, k + L);
          if (seen[p]) continue;
          seen[p] = 1;
          pc[p] = (pc[p] || 0) + 1;
        }
      }
      var bestP = '', bestN = 0;
      Object.keys(pc).forEach(function (p) { if (pc[p] > bestN) { bestN = pc[p]; bestP = p; } });
      if (bestN >= Math.max(2, total * 0.6)) seed = bestP;
    }
    if (!seed) seed = gs[0].s.slice(0, Math.min(2, gs[0].s.length));

    // 2) Align every candidate: pick the offset (0..4) with the longest common prefix with the seed.
    var aligned = [];
    for (i = 0; i < total; i++) {
      var g = gs[i].s, bestK = 0, bestL = -1;
      for (k = 0; k <= 4 && k < g.length; k++) {
        var m = 0, tail = g.slice(k);
        while (m < tail.length && m < seed.length && tail.charAt(m) === seed.charAt(m)) m++;
        if (m > bestL) { bestL = m; bestK = k; }
      }
      if (bestL >= 3) aligned.push(g.slice(bestK));
    }
    if (!aligned.length) aligned = gs.map(function (x) { return x.s; });

    // 3) Positional vote on aligned strings: accept a character only if >= 2/3 of the candidates
    //    that reach this position agree and those candidates are >= 60% of all candidates.
    var n = aligned.length, out = '';
    for (pos = 0; pos < 30; pos++) {
      var present = 0, counts = {}, bestCh = '', bestC = 0;
      for (i = 0; i < n; i++) {
        if (aligned[i].length <= pos) continue;
        present++;
        ch = aligned[i].charAt(pos);
        counts[ch] = (counts[ch] || 0) + 1;
        if (counts[ch] > bestC) { bestC = counts[ch]; bestCh = ch; }
      }
      if (present < 2 || present < Math.ceil(n * 0.6)) break;
      if (bestC < 2 || bestC * 3 < present * 2) break;
      out += bestCh;
    }
    if (out.length < 2) {
      // Fallback: longest common prefix of the aligned strings, else the single clean candidate.
      var lcp = aligned[0] || '';
      for (i = 1; i < n; i++) {
        var t = aligned[i], q = 0;
        while (q < lcp.length && q < t.length && lcp.charAt(q) === t.charAt(q)) q++;
        lcp = lcp.slice(0, q);
      }
      if (lcp.length >= 2 && (n >= 2 || gs[0].cleanEnd)) out = lcp;
    }
    var votes = 0;
    for (i = 0; i < n; i++) if (aligned[i].indexOf(out) === 0) votes++;
    return { surname: surname, given: out, givenVotes: out ? votes : 0 };
  }

  // ---------------------------------------------------------------- Tesseract.js (bundled locally)

  function loadTesseract() {
    if (window.Tesseract) return Promise.resolve(window.Tesseract);
    if (tesseractPromise) return tesseractPromise;
    tesseractPromise = new Promise(function (resolve, reject) {
      if (!base) { reject(new Error('Не задан путь к распознавателю')); return; }
      var s = document.createElement('script');
      s.src = base + 'tesseract.min.js';
      s.onload = function () {
        if (window.Tesseract) resolve(window.Tesseract);
        else reject(new Error('Распознаватель не инициализировался'));
      };
      s.onerror = function () {
        tesseractPromise = null;
        reject(new Error('Не удалось загрузить файлы распознавателя (ocr/tesseract.min.js). Проверьте интернет-соединение.'));
      };
      document.head.appendChild(s);
    });
    return tesseractPromise;
  }

  function getWorker() {
    if (workerPromise) return workerPromise;
    workerPromise = loadTesseract().then(function (T) {
      return T.createWorker('eng', 1, {
        workerPath: base + 'worker.min.js',
        corePath: base,
        langPath: base + 'tessdata',
        workerBlobURL: false,
        logger: function (m) { if (currentLogger) { try { currentLogger(m); } catch (e) { /* ignore */ } } },
        errorHandler: function (e) { try { console.warn('OCR worker:', e && e.message ? e.message : e); } catch (e2) { /* ignore */ } }
      });
    }).catch(function (err) {
      workerPromise = null;
      throw err;
    });
    return workerPromise;
  }

  // ---------------------------------------------------------------- image preprocessing

  // Draw source region (sx, sy, sw, sh in source pixels) scaled by `scale` on a white canvas,
  // stretch contrast (1%..99% percentiles) and optionally binarize with Otsu.
  function makeRegionCanvas(src, sx, sy, sw, sh, scale, binary) {
    var outW = Math.max(1, Math.round(sw * scale));
    var outH = Math.max(1, Math.round(sh * scale));
    var canvas = document.createElement('canvas');
    canvas.width = outW; canvas.height = outH;
    var ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, outW, outH);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    var ix = Math.max(0, sx), iy = Math.max(0, sy);
    var ix2 = Math.min(src.width, sx + sw), iy2 = Math.min(src.height, sy + sh);
    if (ix2 > ix && iy2 > iy) {
      ctx.drawImage(src, ix, iy, ix2 - ix, iy2 - iy, (ix - sx) * scale, (iy - sy) * scale, (ix2 - ix) * scale, (iy2 - iy) * scale);
    }
    var id = ctx.getImageData(0, 0, outW, outH);
    var d = id.data, n = outW * outH, i, v;
    var gray = new Uint8Array(n), hist = new Uint32Array(256);
    for (i = 0; i < n; i++) {
      v = (d[i * 4] * 77 + d[i * 4 + 1] * 150 + d[i * 4 + 2] * 29) >> 8;
      gray[i] = v; hist[v]++;
    }
    var loP = Math.floor(n * 0.01), hiP = Math.floor(n * 0.99), acc = 0, lo = 0, hi = 255;
    for (i = 0; i < 256; i++) { acc += hist[i]; if (acc >= loP) { lo = i; break; } }
    acc = 0;
    for (i = 0; i < 256; i++) { acc += hist[i]; if (acc >= hiP) { hi = i; break; } }
    if (hi - lo < 40) { lo = Math.max(0, lo - 40); hi = Math.min(255, hi + 40); }
    var range = Math.max(1, hi - lo), hist2 = new Uint32Array(256);
    for (i = 0; i < n; i++) {
      v = Math.round((gray[i] - lo) * 255 / range);
      v = v < 0 ? 0 : (v > 255 ? 255 : v);
      gray[i] = v; hist2[v]++;
    }
    var thr = 128;
    if (binary) {
      var sum = 0, sumB = 0, wB = 0, maxVar = -1;
      for (i = 0; i < 256; i++) sum += i * hist2[i];
      for (i = 0; i < 256; i++) {
        wB += hist2[i]; if (!wB) continue;
        var wF = n - wB; if (!wF) break;
        sumB += i * hist2[i];
        var mB = sumB / wB, mF = (sum - sumB) / wF;
        var vv = wB * wF * (mB - mF) * (mB - mF);
        if (vv > maxVar) { maxVar = vv; thr = i; }
      }
    }
    for (i = 0; i < n; i++) {
      v = gray[i]; if (binary) v = v > thr ? 255 : 0;
      d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255;
    }
    ctx.putImageData(id, 0, 0);
    return canvas;
  }

  function stripJob(src, frac, binary, targetW) {
    var sh = Math.max(1, Math.min(src.height, Math.round(src.height * frac)));
    var sy = src.height - sh;
    var scale = Math.min(targetW / src.width, 3600 / src.width, 1600 / sh);
    if (!(scale > 0)) scale = 1;
    return { canvas: makeRegionCanvas(src, 0, sy, src.width, sh, scale, binary), sx: 0, sy: sy, scale: scale };
  }

  function lineJob(src, rx, ry, rw, rh, scale, binary, pad) {
    var sx = rx - pad, sy = ry - pad, sw = rw + pad * 2, sh = rh + pad * 2;
    return { canvas: makeRegionCanvas(src, sx, sy, sw, sh, scale, binary), sx: sx, sy: sy, scale: scale, contentRightPx: (pad + rw) * scale };
  }

  // Vertical text band of a line inside the Tesseract line box (row projection + Otsu).
  function refineBand(src, x0, x1, y0, y1) {
    var pad = 10;
    var rx0 = clamp(Math.floor(x0) - pad, 0, src.width - 1);
    var ry0 = clamp(Math.floor(y0) - pad, 0, src.height - 1);
    var rx1 = clamp(Math.ceil(x1) + pad, rx0 + 1, src.width);
    var ry1 = clamp(Math.ceil(y1) + pad, ry0 + 1, src.height);
    var rw = rx1 - rx0, rh = ry1 - ry0;
    var ctx = src.getContext('2d', { willReadFrequently: true });
    var reg = ctx.getImageData(rx0, ry0, rw, rh).data;
    var n = rw * rh, i;
    var gray = new Uint8Array(n), hist = new Uint32Array(256);
    for (i = 0; i < n; i++) { var v = (reg[i * 4] * 77 + reg[i * 4 + 1] * 150 + reg[i * 4 + 2] * 29) >> 8; gray[i] = v; hist[v]++; }
    var sum = 0, sumB = 0, wB = 0, maxVar = -1, thr = 128;
    for (i = 0; i < 256; i++) sum += i * hist[i];
    for (i = 0; i < 256; i++) {
      wB += hist[i]; if (!wB) continue;
      var wF = n - wB; if (!wF) break;
      sumB += i * hist[i];
      var mB = sumB / wB, mF = (sum - sumB) / wF;
      var vv = wB * wF * (mB - mF) * (mB - mF);
      if (vv > maxVar) { maxVar = vv; thr = i; }
    }
    var cnt = new Int32Array(rh), yy, xx;
    for (yy = 0; yy < rh; yy++) { var k = 0, off = yy * rw; for (xx = 0; xx < rw; xx++) if (gray[off + xx] <= thr) k++; cnt[yy] = k; }
    var mx = 0; for (yy = 0; yy < rh; yy++) if (cnt[yy] > mx) mx = cnt[yy];
    if (mx < 3) return [Math.floor(y0), Math.ceil(y1)];
    var on = []; for (yy = 0; yy < rh; yy++) on.push(cnt[yy] > mx * 0.28);
    var bands = [], cur = null, gap = 0;
    for (yy = 0; yy < rh; yy++) {
      if (on[yy]) { if (!cur) cur = [yy, yy]; else cur[1] = yy; gap = 0; }
      else if (cur) { gap++; if (gap > 1) { bands.push(cur); cur = null; gap = 0; } }
    }
    if (cur) bands.push(cur);
    var best = null, bestSum = -1;
    for (i = 0; i < bands.length; i++) {
      var s = 0; for (var y = bands[i][0]; y <= bands[i][1]; y++) s += cnt[y];
      if (s > bestSum) { bestSum = s; best = bands[i]; }
    }
    if (!best) return [Math.floor(y0), Math.ceil(y1)];
    return [ry0 + best[0], ry0 + best[1]];
  }

  // ---------------------------------------------------------------- OCR pipeline

  function blockLines(data) {
    var out = [];
    var blocks = data && data.blocks;
    if (blocks && blocks.length) {
      for (var bi = 0; bi < blocks.length; bi++) {
        var paras = blocks[bi].paragraphs || [];
        for (var pi = 0; pi < paras.length; pi++) {
          var lines = paras[pi].lines || [];
          for (var li = 0; li < lines.length; li++) {
            var l = lines[li];
            if (l && l.text && l.text.trim()) out.push({ text: l.text, bbox: l.bbox || null, confidence: l.confidence || 0 });
          }
        }
      }
    }
    return out;
  }

  function addDetailVote(votes, det) {
    var key = [det.idNumber, det.birthDate, det.sex, det.nationality, det.expiry || ''].join('|');
    var e = votes[key] || (votes[key] = { det: det, count: 0 });
    e.count++;
  }
  function bestDetail(votes) {
    var best = null, bestScore = -1;
    Object.keys(votes || {}).forEach(function (k) {
      var e = votes[k];
      var score = e.count + (e.det.expiry ? 2 : 0) + (e.det.nationality === 'RUS' ? 1 : 0);
      if (score > bestScore) { bestScore = score; best = e.det; }
    });
    return best;
  }
  function mapBox(bbox, job) {
    return {
      x0: job.sx + bbox.x0 / job.scale, x1: job.sx + bbox.x1 / job.scale,
      y0: job.sy + bbox.y0 / job.scale, y1: job.sy + bbox.y1 / job.scale
    };
  }

  function consumeStripResult(res, job, state) {
    var data = (res && res.data) || {};
    if (data.text) state.raw = data.text;
    var lines = blockLines(data);
    if (!lines.length && data.text) {
      data.text.split(/\r?\n/).forEach(function (t) { if (t.trim()) lines.push({ text: t, bbox: null, confidence: 0 }); });
    }
    lines.forEach(function (line) {
      var s = cleanLine(line.text);
      if (s.length < 8) return;
      var det = parseCheckLine(s);
      if (det) {
        addDetailVote(state.detailVotes, det);
        if (line.bbox && det.expiry && det.nationality === 'RUS' && !state.boxes.line2) state.boxes.line2 = mapBox(line.bbox, job);
      }
      if (looksLikeLine1(s)) {
        var c = line1Candidate(s);
        if (c) {
          state.nameCands.push({ rest: c.rest, lead: c.lead, source: 'strip' });
          if (line.bbox && !state.boxes.line1) state.boxes.line1 = mapBox(line.bbox, job);
        }
      }
    });
  }

  function tightSpecs(fracs) {
    var specs = [];
    fracs.forEach(function (f) { specs.push([f, false]); specs.push([f, true]); });
    return specs;
  }

  // Tight crops of MRZ line 1 at several widths -> many name candidates for voting.
  function runTightLine1(worker, src, box, state) {
    var x0 = clamp(Math.floor(box.x0), 0, src.width - 1);
    var x1 = clamp(Math.ceil(box.x1), x0 + 1, src.width);
    if (x1 - x0 < src.width * 0.12) { x0 = 0; x1 = src.width; }
    var band = refineBand(src, x0, x1, box.y0, box.y1);
    var ys = clamp(band[0] - 7, 0, src.height - 1);
    var ye = clamp(band[1] + 8, ys + 1, src.height);
    var Wl = Math.max(1, x1 - x0);
    var scale = clamp(2400 / Wl, 1.2, 3.5);
    var specs = tightSpecs([0.5, 0.66, 0.74, 0.84, 1.0]);
    var idx = 0;
    function nextPass() {
      if (state.cancelled()) return Promise.resolve();
      if (idx >= specs.length) return Promise.resolve();
      var spec = specs[idx++];
      var frac = spec[0], binary = spec[1];
      state.emit({ phase: 'line1', index: idx, total: specs.length, progress: idx / specs.length });
      var cw = Math.round(Wl * frac) + 8;
      var rx = Math.max(0, x0 - 8);
      var job = lineJob(src, rx, ys, cw, ye - ys, scale, binary, 10);
      return worker.setParameters({ tessedit_pageseg_mode: '6', tessedit_char_whitelist: WHITELIST }).then(function () {
        return worker.recognize(job.canvas, {}, { blocks: true, text: true });
      }).then(function (res) {
        var data = (res && res.data) || {};
        var lines = blockLines(data);
        var text = data.text || lines.map(function (l) { return l.text; }).join('\n');
        if (text) state.raw = text;
        var c = line1Candidate(text);
        if (c) state.nameCands.push({ rest: c.rest, lead: c.lead, source: 'tight', frac: frac });
        return nextPass();
      }, function (err) { state.lastErr = err; return nextPass(); });
    }
    return nextPass();
  }

  // Fallback: if strip passes did not find line 2, cut it out using the line 1 box or the bottom band.
  function runTightLine2(worker, src, state) {
    var j1 = state.boxes.line1, j2 = state.boxes.line2;
    var rx, ry, rw, rh;
    if (j2) {
      var band2 = refineBand(src, j2.x0, j2.x1, j2.y0, j2.y1);
      rx = Math.max(0, Math.floor(j2.x0) - 8);
      rw = Math.min(src.width - rx, Math.ceil(j2.x1 - j2.x0) + 16);
      ry = Math.max(0, band2[0] - 7);
      rh = Math.min(src.height - ry, band2[1] - band2[0] + 16);
    } else {
      var top = src.height * 0.6, bot = src.height;
      rx = 0; rw = src.width;
      ry = Math.round(src.height * 0.8); rh = src.height - ry;
      if (j1) {
        var Wl = Math.max(60, j1.x1 - j1.x0);
        rx = Math.max(0, Math.floor(j1.x0) - 10);
        rw = Math.min(src.width - rx, Math.ceil(Wl) + 20);
        ry = Math.min(src.height - 20, Math.round(Math.max(j1.y1 + 2, j1.y1 + Math.max(10, (j1.y1 - j1.y0) * 0.35))));
        rh = Math.min(src.height - ry, Math.round(Math.max(30, Wl * 0.08)));
      }
      if (bot - top < 10) return Promise.resolve();
    }
    var scale = clamp(2400 / Math.max(1, rw), 1.2, 3.5);
    var specs = [[6, false], [6, true], [7, false], [7, true], [6, false], [6, true]];
    var idx = 0;
    function nextPass() {
      if (state.cancelled()) return Promise.resolve();
      if (idx >= specs.length) return Promise.resolve();
      var spec = specs[idx++];
      var psm = spec[0], binary = spec[1];
      state.emit({ phase: 'line2', index: idx, total: specs.length, progress: idx / specs.length });
      var job = lineJob(src, rx, ry, rw, rh, scale, binary, 10);
      return worker.setParameters({ tessedit_pageseg_mode: String(psm), tessedit_char_whitelist: WHITELIST }).then(function () {
        return worker.recognize(job.canvas, {}, { blocks: true, text: true });
      }).then(function (res) {
        var data = (res && res.data) || {};
        if (data.text) state.raw = data.text;
        var lines = blockLines(data);
        if (!lines.length && data.text) lines = data.text.split(/\r?\n/).map(function (t) { return { text: t, bbox: null }; });
        lines.forEach(function (l) {
          var det = parseCheckLine(cleanLine(l.text));
          if (det) addDetailVote(state.detailVotes, det);
        });
        return nextPass();
      }, function (err) { state.lastErr = err; return nextPass(); });
    }
    return nextPass();
  }

  // Recognize MRZ on a canvas (the chosen passport page or a larger area).
  // opts.onProgress({ phase, index, total, progress, status, tstatus })
  // opts.shouldCancel() -> true to stop between passes
  function recognizeFromCanvas(srcCanvas, opts) {
    opts = opts || {};
    var progress = typeof opts.onProgress === 'function' ? opts.onProgress : function () {};
    var shouldCancel = typeof opts.shouldCancel === 'function' ? opts.shouldCancel : function () { return false; };
    var emit = function (o) { try { progress(o); } catch (e) { /* ignore */ } };
    currentLogger = function (m) { if (m && m.status) emit({ phase: 'init', status: 'tesseract', tstatus: m.status, progress: m.progress || 0 }); };
    var state = {
      nameCands: [], detailVotes: {}, boxes: {}, raw: '', lastErr: null,
      cancelled: shouldCancel, emit: emit
    };
    emit({ phase: 'init', status: 'worker', progress: 0 });
    return getWorker().then(function (worker) {
      var stripSpecs = [[0.25, false, 3000], [0.25, true, 3000], [0.33, false, 2800], [0.2, false, 3000], [0.33, true, 2800]];
      var si = 0;
      function stripStep() {
        if (state.cancelled()) return Promise.resolve();
        if (bestDetail(state.detailVotes) && state.boxes.line1) return Promise.resolve();
        if (si >= stripSpecs.length) return Promise.resolve();
        var sp = stripSpecs[si++];
        emit({ phase: 'strip', index: si, total: stripSpecs.length, progress: si / stripSpecs.length });
        var job = stripJob(srcCanvas, sp[0], sp[1], sp[2]);
        return worker.setParameters({ tessedit_pageseg_mode: '6', tessedit_char_whitelist: WHITELIST }).then(function () {
          return worker.recognize(job.canvas, {}, { blocks: true, text: true });
        }).then(function (res) {
          consumeStripResult(res, job, state);
          return stripStep();
        }, function (err) { state.lastErr = err; return stripStep(); });
      }
      return stripStep().then(function () {
        if (state.cancelled()) return null;
        if (state.boxes.line1) return runTightLine1(worker, srcCanvas, state.boxes.line1, state);
        return null;
      }).then(function () {
        if (state.cancelled()) return null;
        if (!bestDetail(state.detailVotes)) return runTightLine2(worker, srcCanvas, state);
        return null;
      }).then(function () {
        if (state.cancelled()) return { ok: false, cancelled: true, raw: state.raw };
        var names = voteNames(state.nameCands);
        var det = bestDetail(state.detailVotes);
        var haveName = !!(names && names.surname && names.given);
        var data = {};
        if (names) { data.surname = names.surname; if (names.given) data.given = names.given; }
        if (det) {
          data.idNumber = det.idNumber; data.birthDate = det.birthDate; data.sex = det.sex;
          data.nationality = det.nationality; data.expiry = det.expiry || '';
        }
        if (haveName && det) {
          data.ok = true;
          return { ok: true, data: data, raw: state.raw, votes: { name: names } };
        }
        if (names || det) {
          data.ok = false; data.partial = true;
          return { ok: false, partial: data, raw: state.raw, votes: { name: names } };
        }
        return {
          ok: false, partial: null, raw: state.raw,
          error: state.lastErr ? ('Ошибка распознавания: ' + (state.lastErr.message || state.lastErr)) : 'Машинная зона (MRZ) не найдена'
        };
      });
    }, function (err) {
      return { ok: false, error: (err && err.message) ? err.message : 'Не удалось загрузить распознаватель' };
    }).then(function (r) {
      currentLogger = null;
      return r;
    });
  }

  window.NiaPassport = {
    setBase: setBase,
    parseMRZText: parseMRZText,
    parseCheckLine: parseCheckLine,
    line1Candidate: line1Candidate,
    mrzCheckDigit: mrzCheckDigit,
    recognizeFromCanvas: recognizeFromCanvas
  };
})();
