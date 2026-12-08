/* KIRKEY ANIM — encoder GIF89a murni JS (palet 6x6x6 + 40 abu, LZW standar).
 * Dipakai di halaman (window) dan bisa dites di node (module.exports). */
(function (root) {
  'use strict';

  function makePalette() {
    var pal = [];
    var vals = [0, 51, 102, 153, 204, 255];
    for (var r = 0; r < 6; r++) for (var g = 0; g < 6; g++) for (var b = 0; b < 6; b++) {
      pal.push([vals[r], vals[g], vals[b]]);
    }
    for (var i = 0; i < 40; i++) {
      var v = Math.round(i * 255 / 39);
      pal.push([v, v, v]);
    }
    return pal; // 216 + 40 = 256
  }

  // Pemetaan analitis O(1): kandidat kubus 6x6x6 vs abu, pilih yang terdekat.
  function nearestIndex(r, g, b) {
    var ri = Math.round(r / 51); if (ri > 5) ri = 5;
    var gi = Math.round(g / 51); if (gi > 5) gi = 5;
    var bi = Math.round(b / 51); if (bi > 5) bi = 5;
    var cr = ri * 51, cg = gi * 51, cb = bi * 51;
    var dCube = (r - cr) * (r - cr) + (g - cg) * (g - cg) + (b - cb) * (b - cb);
    var v = (r + g + b) / 3;
    var si = Math.round(v * 39 / 255); if (si > 39) si = 39;
    var sv = Math.round(si * 255 / 39);
    var dGray = (r - sv) * (r - sv) + (g - sv) * (g - sv) + (b - sv) * (b - sv);
    return dGray < dCube ? 216 + si : 36 * ri + 6 * gi + bi;
  }

  // Kompresi LZW ala GIF. indices: Uint8Array indeks piksel. minCodeSize: 8.
  function lzwEncode(indices, minCodeSize) {
    var CLEAR = 1 << minCodeSize;
    var EOI = CLEAR + 1;
    var codeSize = minCodeSize + 1;
    var next = EOI + 1;
    var dict = new Map();
    var out = [];
    var cur = 0, curBits = 0;
    function emit(code) {
      cur |= code << curBits;
      curBits += codeSize;
      while (curBits >= 8) { out.push(cur & 255); cur >>>= 8; curBits -= 8; }
    }
    emit(CLEAR);
    var prefix = indices[0];
    for (var i = 1; i < indices.length; i++) {
      var k = indices[i];
      var key = (prefix << 8) | k;
      var found = dict.get(key);
      if (found !== undefined) {
        prefix = found;
      } else {
        emit(prefix);
        if (next < 4096) {
          dict.set(key, next);
          next++;
          if (next > (1 << codeSize)) codeSize++;
        } else {
          emit(CLEAR);
          dict.clear();
          next = EOI + 1;
          codeSize = minCodeSize + 1;
        }
        prefix = k;
      }
    }
    emit(prefix);
    emit(EOI);
    if (curBits > 0) out.push(cur & 255);
    return new Uint8Array(out);
  }

  // framesRGBA: array berisi Uint8ClampedArray/Uint8Array RGBA (4 byte/piksel), ukuran w*h.
  // delayCs: jeda antar frame dalam 1/100 detik. Mengembalikan byte GIF utuh.
  function encodeGif(framesRGBA, w, h, delayCs) {
    var pal = makePalette();
    var bytes = [];
    function push() { for (var i = 0; i < arguments.length; i++) bytes.push(arguments[i] & 255); }
    function pushStr(s) { for (var i = 0; i < s.length; i++) bytes.push(s.charCodeAt(i) & 255); }
    function pushShort(n) { push(n & 255, (n >> 8) & 255); }

    pushStr('GIF89a');
    pushShort(w); pushShort(h);
    push(0xF7, 0, 0); // GCT ada, 256 warna
    for (var i = 0; i < 256; i++) push(pal[i][0], pal[i][1], pal[i][2]);

    // NETSCAPE: ulangi terus
    push(0x21, 0xFF, 11);
    pushStr('NETSCAPE2.0');
    push(3, 1, 0, 0, 0);

    for (var f = 0; f < framesRGBA.length; f++) {
      var rgba = framesRGBA[f];
      var idx = new Uint8Array(w * h);
      for (var p = 0, q = 0; p < w * h; p++, q += 4) {
        var a = rgba[q + 3];
        if (a < 255) { // komposit ke putih
          var r2 = (rgba[q] * a + 255 * (255 - a)) / 255;
          var g2 = (rgba[q + 1] * a + 255 * (255 - a)) / 255;
          var b2 = (rgba[q + 2] * a + 255 * (255 - a)) / 255;
          idx[p] = nearestIndex(r2 | 0, g2 | 0, b2 | 0);
        } else {
          idx[p] = nearestIndex(rgba[q], rgba[q + 1], rgba[q + 2]);
        }
      }
      // Graphic Control Extension
      push(0x21, 0xF9, 4, 0);
      pushShort(delayCs);
      push(0, 0);
      // Image Descriptor
      push(0x2C);
      pushShort(0); pushShort(0);
      pushShort(w); pushShort(h);
      push(0);
      // Data LZW
      push(8);
      var data = lzwEncode(idx, 8);
      for (var off = 0; off < data.length; off += 255) {
        var n = Math.min(255, data.length - off);
        bytes.push(n);
        for (var j = 0; j < n; j++) bytes.push(data[off + j]);
      }
      bytes.push(0);
    }
    bytes.push(0x3B);
    return new Uint8Array(bytes);
  }

  root.GIF = { encodeGif: encodeGif, makePalette: makePalette, nearestIndex: nearestIndex };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.GIF;
})(typeof window !== 'undefined' ? window : globalThis);
