/*!
 * 即影 · EXIF 读取与格式化
 * 纯本地解析 JPEG 的 APP1 / TIFF 结构，不依赖任何第三方库，不上传照片。
 */
(function (global) {
  'use strict';

  var EMPTY_TAGS = {
    make: null,
    model: null,
    lens: null,
    dateTime: null,
    dateTimeOriginal: null,
    exposureTime: null,
    fNumber: null,
    iso: null,
    focalLength: null,
    focal35: null,
    ev: null
  };

  var IFD0_TAGS = {
    0x010f: 'make',
    0x0110: 'model',
    0x0132: 'dateTime'
  };

  var EXIF_TAGS = {
    0x829a: 'exposureTime',
    0x829d: 'fNumber',
    0x8827: 'iso',
    0x9003: 'dateTimeOriginal',
    0x9204: 'ev',
    0x920a: 'focalLength',
    0xa405: 'focal35',
    0xa434: 'lens'
  };

  var TYPE_SIZE = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 6: 1, 7: 1, 8: 2, 9: 4, 10: 8, 11: 4, 12: 8 };

  function cleanString(value) {
    return String(value || '')
      .replace(/[\u0000-\u001f\u007f]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function parseExif(buffer) {
    var tags = {};
    Object.keys(EMPTY_TAGS).forEach(function (key) { tags[key] = null; });

    try {
      var dv = buffer instanceof DataView ? buffer : new DataView(buffer);
      var length = dv.byteLength;

      // JPEG SOI
      if (length < 12 || dv.getUint16(0, false) !== 0xffd8) {
        return { tags: tags, count: 0 };
      }

      var offset = 2;
      while (offset + 4 <= length) {
        if (dv.getUint8(offset) !== 0xff) { offset += 1; continue; }
        var marker = dv.getUint8(offset + 1);
        if (marker === 0xff) { offset += 1; continue; }
        if (marker === 0xda || marker === 0xd9) { break; }
        if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) { offset += 2; continue; }

        var segLength = dv.getUint16(offset + 2, false);
        if (segLength < 2) { break; }

        if (marker === 0xe1 && segLength >= 8) {
          var dataStart = offset + 4;
          var isExif = true;
          for (var k = 0; k < 6; k++) {
            if (dv.getUint8(dataStart + k) !== 'Exif\u0000\u0000'.charCodeAt(k)) {
              isExif = false;
              break;
            }
          }
          if (isExif) {
            parseTiff(dv, dataStart + 6, tags);
            break;
          }
        }
        offset += 2 + segLength;
      }
    } catch (err) {
      // 损坏或非标准 EXIF 不应阻断照片导入
      if (global.console && console.warn) console.warn('[即影] EXIF 解析失败：', err);
    }

    var keys = ['make', 'model', 'lens', 'dateTimeOriginal', 'dateTime', 'exposureTime', 'fNumber', 'iso', 'focalLength', 'focal35', 'ev'];
    var count = 0;
    for (var i = 0; i < keys.length; i++) {
      var v = tags[keys[i]];
      if (v !== null && v !== undefined && v !== '') count++;
    }
    return { tags: tags, count: count };
  }

  function parseTiff(dv, tiff, tags) {
    var byteOrder = dv.getUint16(tiff, false);
    var little;
    if (byteOrder === 0x4949) little = true;
    else if (byteOrder === 0x4d4d) little = false;
    else return;

    function rd16(pos) { return dv.getUint16(pos, little); }
    function rd32(pos) { return dv.getUint32(pos, little); }
    function rds32(pos) { return dv.getInt32(pos, little); }

    if (rd16(tiff + 2) !== 42) return;
    var ifd0 = tiff + rd32(tiff + 4);
    if (ifd0 <= tiff || ifd0 + 2 > dv.byteLength) return;

    var exifOffset = 0;

    function readValue(entry, type, count) {
      var unit = TYPE_SIZE[type];
      if (!unit || count <= 0) return null;
      var total = unit * count;
      if (total > 1024 * 1024) return null;
      var base = total <= 4 ? entry + 8 : tiff + rd32(entry + 8);
      if (base < tiff || base + Math.min(total, 8) > dv.byteLength) return null;

      if (type === 2) {
        var chars = [];
        var limit = Math.min(count, 512);
        for (var i = 0; i < limit; i++) {
          var code = dv.getUint8(base + i);
          if (code === 0) break;
          chars.push(code);
        }
        return cleanString(String.fromCharCode.apply(null, chars));
      }
      if (type === 3) return rd16(base);
      if (type === 4) return rd32(base);
      if (type === 5) {
        var den = rd32(base + 4);
        return den ? rd32(base) / den : null;
      }
      if (type === 9) return rds32(base);
      if (type === 10) {
        var sden = rds32(base + 4);
        return sden ? rds32(base) / sden : null;
      }
      if (type === 1 || type === 6) return dv.getUint8(base);
      if (type === 8) return dv.getInt16(base, little);
      return null;
    }

    function readIfd(start, wanted) {
      if (start <= 0 || start + 2 > dv.byteLength) return;
      var entries = rd16(start);
      if (entries > 512) return;
      for (var i = 0; i < entries; i++) {
        var entry = start + 2 + i * 12;
        if (entry + 12 > dv.byteLength) break;
        var tag = rd16(entry);
        var type = rd16(entry + 2);
        var count = rd32(entry + 4);

        if (tag === 0x8769 && type === 4) {
          exifOffset = tiff + rd32(entry + 8);
          continue;
        }
        var name = wanted[tag];
        if (!name) continue;
        var val = readValue(entry, type, count);
        if (typeof val === 'string') {
          tags[name] = val || null;
        } else if (typeof val === 'number' && isFinite(val)) {
          tags[name] = val;
        }
      }
    }

    readIfd(ifd0, IFD0_TAGS);
    if (exifOffset > 0) readIfd(exifOffset, EXIF_TAGS);

    // 个别机型会把部分拍摄参数放在 IFD0 之后的 IFD1，忽略即可
    if (tags.dateTimeOriginal) tags.dateTimeOriginal = cleanString(tags.dateTimeOriginal);
    if (tags.lens) tags.lens = cleanString(tags.lens);
  }

  function cleanBrand(name) {
    if (!name) return '';
    var s = cleanString(name);
    s = s.replace(/\b(COMPANY|CORPORATION|CORP\.?|INC\.?|LTD\.?|LIMITED|CO\.,?\s*LTD\.?|CAMERA\s+AG|IMAGING)\b/gi, ' ');
    s = s.replace(/[,\.]+$/g, '').replace(/\s+/g, ' ').trim();
    return s.toUpperCase();
  }

  function buildCameraLine(make, model) {
    var brand = cleanBrand(make);
    var m = cleanString(model);
    if (!m) return brand;
    if (!brand) return m;
    var brandKey = brand.toUpperCase();
    var first = brandKey.split(' ')[0];
    var modelKey = m.toUpperCase();
    if (brandKey === 'APPLE') return m;
    if (modelKey.indexOf(brandKey) === 0 || modelKey.indexOf(first) === 0) return m;
    return brand + ' ' + m;
  }

  function trimDecimal(num, digits) {
    if (!isFinite(num)) return '';
    var rounded = Number(num.toFixed(digits));
    return String(rounded);
  }

  function formatShutter(t) {
    if (!t || !isFinite(t) || t <= 0) return '';
    if (t >= 1) {
      var v = Number(t.toFixed(1));
      return (Number.isInteger(v) ? String(v) : v.toFixed(1)) + 's';
    }
    var inv = 1 / t;
    if (inv >= 1.5) return '1/' + Math.round(inv) + 's';
    return trimDecimal(t, 1) + 's';
  }

  function formatEv(ev) {
    if (ev === null || ev === undefined || !isFinite(ev)) return '';
    var r = Math.round(ev * 10) / 10;
    if (Math.abs(r) < 0.05) return '';
    var body = Math.abs(r - Math.round(r)) < 0.05 ? String(Math.abs(Math.round(r))) : Math.abs(r).toFixed(1);
    return (r > 0 ? '+' : '-') + body + ' EV';
  }

  function formatDate(raw) {
    if (!raw) return { date: '', dateShort: '' };
    var m = String(raw).match(/(\d{4})[:\-\/](\d{1,2})[:\-\/](\d{1,2})/);
    if (!m) return { date: '', dateShort: '' };
    var y = m[1];
    var mo = ('0' + m[2]).slice(-2);
    var d = ('0' + m[3]).slice(-2);
    return { date: y + '.' + mo + '.' + d, dateShort: y.slice(2) + ' ' + mo + ' ' + d };
  }

  function formatExif(tags) {
    tags = tags || {};
    var cameraLine = buildCameraLine(tags.make, tags.model);

    var focal = '';
    if (tags.focalLength && isFinite(tags.focalLength) && tags.focalLength > 0) {
      focal = trimDecimal(tags.focalLength, tags.focalLength < 10 ? 1 : 0) + 'mm';
      if (focal === '0mm') focal = '';
    }

    var aperture = '';
    if (tags.fNumber && isFinite(tags.fNumber) && tags.fNumber > 0) {
      aperture = 'f/' + trimDecimal(tags.fNumber, 1);
    }

    var shutter = formatShutter(tags.exposureTime);
    var iso = (tags.iso && isFinite(tags.iso) && tags.iso > 0) ? 'ISO ' + Math.round(tags.iso) : '';
    var ev = formatEv(tags.ev);

    var lens = cleanString(tags.lens);
    if (lens && (/(back|front) camera/i.test(lens) || lens.length > 46)) lens = '';

    var d = formatDate(tags.dateTimeOriginal || tags.dateTime);

    return {
      cameraLine: cameraLine,
      focal: focal,
      aperture: aperture,
      shutter: shutter,
      iso: iso,
      ev: ev,
      lens: lens,
      date: d.date,
      dateShort: d.dateShort
    };
  }

  global.JY = global.JY || {};
  global.JY.parseExif = parseExif;
  global.JY.formatExif = formatExif;
  global.JY.buildCameraLine = buildCameraLine;
})(typeof window !== 'undefined' ? window : this);
