/*!
 * LINKS · EXIF 读取、相机识别与格式化
 * 纯本地解析 JPEG / PNG / WebP / HEIC 中的 EXIF，不依赖任何第三方库，不上传照片。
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

  /* ---------------- 基础字符串工具 ---------------- */

  function cleanString(value) {
    return String(value == null ? '' : value)
      .replace(/[\u0000-\u001f\u007f]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function emptyTags() {
    var tags = {};
    Object.keys(EMPTY_TAGS).forEach(function (key) { tags[key] = null; });
    return tags;
  }

  function matchesExifHeader(dv, pos) {
    if (pos < 0 || pos + 6 > dv.byteLength) return false;
    return dv.getUint8(pos) === 0x45 && dv.getUint8(pos + 1) === 0x78 && dv.getUint8(pos + 2) === 0x69 &&
      dv.getUint8(pos + 3) === 0x66 && dv.getUint8(pos + 4) === 0 && dv.getUint8(pos + 5) === 0;
  }

  function fourcc(dv, pos) {
    if (pos < 0 || pos + 4 > dv.byteLength) return '';
    return String.fromCharCode(dv.getUint8(pos), dv.getUint8(pos + 1), dv.getUint8(pos + 2), dv.getUint8(pos + 3));
  }

  function isTiffHeader(dv, pos) {
    if (pos < 0 || pos + 8 > dv.byteLength) return false;
    var b0 = dv.getUint8(pos);
    var b1 = dv.getUint8(pos + 1);
    if (b0 === 0x49 && b1 === 0x49) return dv.getUint16(pos + 2, true) === 42;
    if (b0 === 0x4d && b1 === 0x4d) return dv.getUint16(pos + 2, false) === 42;
    return false;
  }

  /* ---------------- TIFF / EXIF 解析 ---------------- */

  function parseTiff(dv, tiff, tags) {
    var len = dv.byteLength;
    if (tiff < 0 || tiff + 8 > len) return false;
    var byteOrder = dv.getUint16(tiff, false);
    var little;
    if (byteOrder === 0x4949) little = true;
    else if (byteOrder === 0x4d4d) little = false;
    else return false;

    function rd16(pos) { return dv.getUint16(pos, little); }
    function rd32(pos) { return dv.getUint32(pos, little); }
    function rds32(pos) { return dv.getInt32(pos, little); }

    if (rd16(tiff + 2) !== 42) return false;
    var ifd0 = tiff + rd32(tiff + 4);
    if (ifd0 <= tiff || ifd0 + 2 > len) return false;

    var exifOffset = 0;

    function readValue(entry, type, count) {
      var unit = TYPE_SIZE[type];
      if (!unit || count <= 0) return null;
      var total = unit * count;
      if (total > 1024 * 1024) return null;
      var base = total <= 4 ? entry + 8 : tiff + rd32(entry + 8);
      if (base < tiff || base + Math.min(total, 8) > len) return null;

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
      if (start <= 0 || start + 2 > len) return;
      var entries = rd16(start);
      if (entries > 512) return;
      for (var i = 0; i < entries; i++) {
        var entry = start + 2 + i * 12;
        if (entry + 12 > len) break;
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
          if (val) tags[name] = val;
        } else if (typeof val === 'number' && isFinite(val)) {
          tags[name] = val;
        }
      }
    }

    readIfd(ifd0, IFD0_TAGS);
    if (exifOffset > 0) readIfd(exifOffset, EXIF_TAGS);

    if (tags.dateTimeOriginal) tags.dateTimeOriginal = cleanString(tags.dateTimeOriginal);
    if (tags.lens) tags.lens = cleanString(tags.lens);
    return true;
  }

  /* ---------------- 各容器格式定位 EXIF ---------------- */

  function parseJpeg(dv, tags) {
    var length = dv.byteLength;
    var offset = 2;
    while (offset + 4 <= length) {
      if (dv.getUint8(offset) !== 0xff) { offset += 1; continue; }
      var marker = dv.getUint8(offset + 1);
      if (marker === 0xff) { offset += 1; continue; }
      if (marker === 0xda || marker === 0xd9) break;
      if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) { offset += 2; continue; }

      var segLength = dv.getUint16(offset + 2, false);
      if (segLength < 2) break;

      if (marker === 0xe1 && segLength >= 8) {
        var dataStart = offset + 4;
        if (matchesExifHeader(dv, dataStart)) {
          if (parseTiff(dv, dataStart + 6, tags)) return true;
        }
      }
      offset += 2 + segLength;
    }
    return false;
  }

  function isPng(dv) {
    return dv.byteLength > 8 && dv.getUint32(0, false) === 0x89504e47 && dv.getUint32(4, false) === 0x0d0a1a0a;
  }

  function parsePng(dv, tags) {
    var length = dv.byteLength;
    var off = 8;
    var guard = 0;
    while (off + 12 <= length && guard++ < 1024) {
      var size = dv.getUint32(off, false);
      var start = off + 8;
      if (start + size + 4 > length) break;
      var type = fourcc(dv, off + 4);
      if (type === 'eXIf') {
        var t = start;
        if (size > 6 && matchesExifHeader(dv, t)) t += 6;
        if (parseTiff(dv, t, tags)) return true;
      }
      if (type === 'IEND') break;
      off = start + size + 4;
    }
    return false;
  }

  function isWebp(dv) {
    return dv.byteLength > 12 && fourcc(dv, 0) === 'RIFF' && fourcc(dv, 8) === 'WEBP';
  }

  function parseWebp(dv, tags) {
    var off = 12;
    var guard = 0;
    while (off + 8 <= dv.byteLength && guard++ < 1024) {
      var id = fourcc(dv, off);
      var size = dv.getUint32(off + 4, true);
      var start = off + 8;
      if (start + size > dv.byteLength) break;
      if (id === 'EXIF') {
        var t = start;
        if (size > 6 && matchesExifHeader(dv, t)) t += 6;
        if (parseTiff(dv, t, tags)) return true;
      }
      off = start + size + (size & 1);
    }
    return false;
  }

  /**
   * HEIC / HEIF / AVIF 等 ISO BMFF 容器：EXIF 数据块以 "Exif\0\0" 开头，
   * 直接在文件前 768KB 内查找该签名，兼容 meta / mdat 中的存放位置。
   */
  function scanContainer(dv, tags) {
    var limit = Math.min(dv.byteLength, 768 * 1024);
    for (var i = 4; i + 6 <= limit; i++) {
      if (dv.getUint8(i) !== 0x45) continue;
      if (dv.getUint8(i + 1) === 0x78 && dv.getUint8(i + 2) === 0x69 && dv.getUint8(i + 3) === 0x66 &&
        dv.getUint8(i + 4) === 0 && dv.getUint8(i + 5) === 0) {
        if (isTiffHeader(dv, i + 6)) {
          var tmp = emptyTags();
          if (parseTiff(dv, i + 6, tmp)) {
            Object.keys(tmp).forEach(function (k) { if (tmp[k] !== null && tmp[k] !== '') tags[k] = tmp[k]; });
            return true;
          }
        }
      }
    }
    return false;
  }

  function parseExif(buffer) {
    var tags = emptyTags();
    try {
      var dv = buffer instanceof DataView ? buffer : new DataView(buffer);
      if (dv.byteLength >= 12) {
        var ok = false;
        if (dv.getUint16(0, false) === 0xffd8) ok = parseJpeg(dv, tags);
        if (!ok && isPng(dv)) ok = parsePng(dv, tags);
        if (!ok && isWebp(dv)) ok = parseWebp(dv, tags);
        if (!ok) ok = scanContainer(dv, tags);
      }
    } catch (err) {
      // 损坏或非标准 EXIF 不应阻断照片导入
      if (global.console && console.warn) console.warn('[LINKS] EXIF 解析失败：', err);
    }

    var keys = ['make', 'model', 'lens', 'dateTimeOriginal', 'dateTime', 'exposureTime', 'fNumber', 'iso', 'focalLength', 'focal35', 'ev'];
    var count = 0;
    for (var i = 0; i < keys.length; i++) {
      var v = tags[keys[i]];
      if (v !== null && v !== undefined && v !== '') count++;
    }
    return { tags: tags, count: count };
  }

  /* ---------------- 相机品牌识别 ---------------- */

  var BRAND_RULES = [
    { id: 'pentax', display: 'PENTAX', re: /PENTAX/i },
    { id: 'om', display: 'OM SYSTEM', re: /OM\s*DIGITAL|OM\s*SYSTEM/i },
    { id: 'olympus', display: 'OLYMPUS', re: /OLYMPUS/i },
    { id: 'instax', display: 'instax', re: /INSTAX/i },
    { id: 'hasselblad', display: 'HASSELBLAD', re: /HASSELBLAD/i },
    { id: 'leica', display: 'LEICA', re: /LEICA/i },
    { id: 'ricoh', display: 'RICOH', re: /RICOH/i },
    { id: 'sigma', display: 'SIGMA', re: /SIGMA/i },
    { id: 'phaseone', display: 'PHASE ONE', re: /PHASE\s*ONE/i },
    { id: 'fujifilm', display: 'FUJIFILM', re: /FUJIFILM|FUJI\b/i },
    { id: 'nikon', display: 'NIKON', re: /NIKON/i },
    { id: 'canon', display: 'Canon', re: /CANON|\bEOS\b/i },
    { id: 'sony', display: 'SONY', re: /SONY|ILCE-|ILCA-|NEX-|SLT-/i },
    { id: 'panasonic', display: 'LUMIX', re: /PANASONIC|LUMIX/i },
    { id: 'samsung', display: 'SAMSUNG', re: /SAMSUNG/i },
    { id: 'apple', display: '', re: /APPLE|IPHONE|IPAD/i },
    { id: 'google', display: 'Google', re: /GOOGLE|PIXEL\s/i },
    { id: 'huawei', display: 'HUAWEI', re: /HUAWEI/i },
    { id: 'xiaomi', display: 'Xiaomi', re: /XIAOMI|REDMI|POCO/i },
    { id: 'honor', display: 'HONOR', re: /HONOR/i },
    { id: 'oneplus', display: 'OnePlus', re: /ONEPLUS/i },
    { id: 'oppo', display: 'OPPO', re: /\bOPPO\b/i },
    { id: 'vivo', display: 'vivo', re: /\bVIVO\b/i },
    { id: 'realme', display: 'realme', re: /REALME/i },
    { id: 'motorola', display: 'motorola', re: /MOTOROLA|\bMOTO\b/i },
    { id: 'nothing', display: 'Nothing', re: /NOTHING/i },
    { id: 'meizu', display: 'MEIZU', re: /MEIZU/i },
    { id: 'dji', display: 'DJI', re: /\bDJI\b|MAVIC|OSMO/i },
    { id: 'gopro', display: 'GoPro', re: /GOPRO/i },
    { id: 'blackmagic', display: 'Blackmagic', re: /BLACKMAGIC/i },
    { id: 'zte', display: 'ZTE', re: /\bZTE\b|NUBIA/i },
    { id: 'nokia', display: 'NOKIA', re: /NOKIA/i },
    { id: 'asus', display: 'ASUS', re: /ASUS/i },
    { id: 'lenovo', display: 'Lenovo', re: /LENOVO/i }
  ];

  function brandById(id) {
    for (var i = 0; i < BRAND_RULES.length; i++) {
      if (BRAND_RULES[i].id === id) return BRAND_RULES[i];
    }
    return null;
  }

  function detectBrand(make, model) {
    var makeStr = cleanString(make);
    var modelStr = cleanString(model);
    var hay = (makeStr + ' ' + modelStr).toUpperCase();
    if (!hay.trim()) return null;

    for (var i = 0; i < BRAND_RULES.length; i++) {
      if (BRAND_RULES[i].re.test(hay)) return BRAND_RULES[i];
    }

    // 只有机型字段时，根据命名规则推断品牌
    var m = modelStr.toUpperCase();
    if (/^IPHONE|^IPAD/.test(m)) return brandById('apple');
    if (/^PIXEL\s/.test(m)) return brandById('google');
    if (/^X(100[A-Z]*|-[TSHPMEFA]\d*|PRO\d*|T\d+)/.test(m) || /^GFX/.test(m)) return brandById('fujifilm');
    if (/^INSTAX/.test(m)) return brandById('instax');
    return null;
  }

  /* ---------------- 机型名称规范化 ---------------- */

  var SONY_MODELS = {
    'ILCE-1': 'α1', 'ILCE-1M2': 'α1 II',
    'ILCE-9': 'α9', 'ILCE-9M2': 'α9 II', 'ILCE-9M3': 'α9 III',
    'ILCE-7': 'α7', 'ILCE-7M2': 'α7 II', 'ILCE-7M3': 'α7 III', 'ILCE-7M4': 'α7 IV', 'ILCE-7M5': 'α7 V',
    'ILCE-7R': 'α7R', 'ILCE-7RM2': 'α7R II', 'ILCE-7RM3': 'α7R III', 'ILCE-7RM4': 'α7R IV', 'ILCE-7RM5': 'α7R V', 'ILCE-7RM6': 'α7R VI',
    'ILCE-7S': 'α7S', 'ILCE-7SM2': 'α7S II', 'ILCE-7SM3': 'α7S III',
    'ILCE-7C': 'α7C', 'ILCE-7CL': 'α7C', 'ILCE-7CM2': 'α7C II', 'ILCE-7CR': 'α7CR',
    'ILCE-6700': 'α6700', 'ILCE-6600': 'α6600', 'ILCE-6500': 'α6500', 'ILCE-6400': 'α6400',
    'ILCE-6300': 'α6300', 'ILCE-6100': 'α6100', 'ILCE-6000': 'α6000', 'ILCE-5100': 'α5100', 'ILCE-5000': 'α5000',
    'ZV-E1': 'ZV-E1', 'ZV-E10M2': 'ZV-E10 II', 'ZV-E10': 'ZV-E10',
    'ZV-1M2': 'ZV-1 II', 'ZV-1F': 'ZV-1F', 'ZV-1': 'ZV-1',
    'ILCA-99M2': 'α99 II', 'ILCA-77M2': 'α77 II', 'ILCA-68': 'α68',
    'DSC-RX100M7': 'RX100 VII', 'DSC-RX100M6': 'RX100 VI', 'DSC-RX100M5A': 'RX100 VA',
    'DSC-RX100M5': 'RX100 V', 'DSC-RX100M4': 'RX100 IV', 'DSC-RX100M3': 'RX100 III', 'DSC-RX100M2': 'RX100 II', 'DSC-RX100': 'RX100',
    'DSC-RX1RM2': 'RX1R II', 'DSC-RX1R': 'RX1R', 'DSC-RX1': 'RX1',
    'DSC-RX10M4': 'RX10 IV', 'DSC-RX10M3': 'RX10 III', 'DSC-RX10M2': 'RX10 II', 'DSC-RX10': 'RX10',
    'DSC-HX99': 'HX99', 'DSC-HX95': 'HX95', 'DSC-WX500': 'WX500'
  };

  var NIKON_MODELS = {
    'Z 6_2': 'Z 6II', 'Z6_2': 'Z 6II', 'Z 6_3': 'Z 6III', 'Z6_3': 'Z 6III',
    'Z 7_2': 'Z 7II', 'Z7_2': 'Z 7II',
    'Z 5_2': 'Z 5II', 'Z5_2': 'Z 5II',
    'Z 50_2': 'Z 50II', 'Z50_2': 'Z 50II'
  };

  var LUMIX_MODELS = {
    'DC-S5M2': 'S5 II', 'DC-S5M2X': 'S5 II X', 'DC-S5D': 'S5D', 'DC-S5': 'S5',
    'DC-S1': 'S1', 'DC-S1R': 'S1R', 'DC-S1H': 'S1H', 'DC-S1RM2': 'S1R II', 'DC-S1M2': 'S1 II',
    'DC-GH7': 'GH7', 'DC-GH6': 'GH6', 'DC-GH5M2': 'GH5 II', 'DC-GH5S': 'GH5S', 'DC-GH5': 'GH5',
    'DC-G9M2': 'G9 II', 'DC-G9': 'G9', 'DC-G100D': 'G100D', 'DC-G100': 'G100',
    'DC-ZS220D': 'ZS220D', 'DC-ZS99': 'ZS99'
  };

  function normalizeModel(brandId, model) {
    var m = cleanString(model);
    if (!m) return '';
    var up = m.toUpperCase();

    if (brandId === 'sony') {
      if (SONY_MODELS[up]) return SONY_MODELS[up];
      return m.replace(/^SONY\s+/i, '');
    }
    if (brandId === 'nikon') {
      m = m.replace(/^NIKON\s+/i, '');
      var nk = m.toUpperCase();
      if (NIKON_MODELS[nk]) return NIKON_MODELS[nk];
      if (/^Z\d/.test(nk)) return nk.replace(/^Z/, 'Z ');
      return m;
    }
    if (brandId === 'canon') {
      m = m.replace(/^CANON\s+/i, '');
      m = m.replace(/^EOS\s*R5\s*M(?:K)?\s*2$/i, 'EOS R5 Mark II')
        .replace(/^EOS\s*R6\s*M(?:K)?\s*2$/i, 'EOS R6 Mark II')
        .replace(/^EOS\s*R5m2$/i, 'EOS R5 Mark II')
        .replace(/^EOS\s*R6m2$/i, 'EOS R6 Mark II')
        .replace(/^EOS\s*R(\d+)M2$/i, 'EOS R$1 Mark II')
        .replace(/^EOS\s*(\d+D?)\s*M(?:K)?\s*(\d)$/i, 'EOS $1 Mark $2');
      return m;
    }
    if (brandId === 'fujifilm' || brandId === 'instax') {
      return m.replace(/^FUJI(FILM)?\s+/i, '');
    }
    if (brandId === 'leica') return m.replace(/^LEICA\s+/i, '');
    if (brandId === 'hasselblad') return m.replace(/^HASSELBLAD\s+/i, '');
    if (brandId === 'pentax') return m.replace(/^PENTAX\s+/i, '');
    if (brandId === 'ricoh') return m.replace(/^RICOH\s+/i, '');
    if (brandId === 'olympus') return m.replace(/^OLYMPUS\s+/i, '');
    if (brandId === 'om') return m.replace(/^(OM\s*DIGITAL(\s*SOLUTIONS)?|OM\s*SYSTEM)\s+/i, '');
    if (brandId === 'panasonic') {
      m = m.replace(/^PANASONIC\s+/i, '');
      return LUMIX_MODELS[up] || m;
    }
    if (brandId === 'apple') return m.replace(/^APPLE\s+/i, '');
    if (brandId === 'sigma') return m.replace(/^SIGMA\s+/i, '');

    var brand = brandById(brandId);
    var disp = brand && brand.display ? brand.display : '';
    if (disp) {
      var re = new RegExp('^' + disp.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s+', 'i');
      m = m.replace(re, '');
    }
    return m;
  }

  function cleanBrand(name) {
    if (!name) return '';
    var s = cleanString(name);
    s = s.replace(/\b(COMPANY|CORPORATION|CORP\.?|INC\.?|LTD\.?|LIMITED|CO\.,?\s*LTD\.?|CAMERA\s+AG|IMAGING)\b/gi, ' ');
    s = s.replace(/[,\.]+$/g, '').replace(/\s+/g, ' ').trim();
    return s.toUpperCase();
  }

  function buildCameraLine(make, model) {
    var brand = detectBrand(make, model);
    var makeClean = cleanBrand(make);
    var modelRaw = cleanString(model);

    if (!brand) {
      if (!modelRaw) return makeClean;
      if (!makeClean) return modelRaw;
      var first = makeClean.split(' ')[0];
      if (modelRaw.toUpperCase().indexOf(first) === 0) return modelRaw;
      return makeClean + ' ' + modelRaw;
    }

    var modelNorm = normalizeModel(brand.id, modelRaw);
    if (brand.id === 'apple') return modelNorm || 'Apple';
    if (!modelNorm) return brand.display || makeClean;
    if (!brand.display) return modelNorm;
    if (modelNorm.toUpperCase().indexOf(brand.display.toUpperCase()) === 0) return modelNorm;
    return brand.display + ' ' + modelNorm;
  }

  /* ---------------- 拍摄参数格式化 ---------------- */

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
    var brand = detectBrand(tags.make, tags.model);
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
    if (lens && (/(back|front) camera/i.test(lens) || lens.length > 46 || /^[-—\s]+$/.test(lens) || /^unknown$/i.test(lens))) lens = '';

    var d = formatDate(tags.dateTimeOriginal || tags.dateTime);

    return {
      brand: brand ? brand.id : '',
      brandName: brand ? brand.display : '',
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
  global.JY.detectBrand = detectBrand;
})(typeof window !== 'undefined' ? window : this);
