/*!
 * LINKS · 拍立得渲染引擎
 * 同一套绘制逻辑同时服务屏幕预览与高清导出，保证所见即所得。
 */
(function (global) {
  'use strict';

  var FONTS = {
    sans: '"Helvetica Neue", "Segoe UI", "Roboto", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", Arial, sans-serif',
    geometric: 'Futura, "Avenir Next", "Century Gothic", "Tw Cen MT", "PingFang SC", "Microsoft YaHei", sans-serif',
    serif: 'Didot, "Bodoni 72", "Bodoni MT", Georgia, "Songti SC", "STSong", "SimSun", "Noto Serif SC", serif',
    oldstyle: 'Baskerville, "Palatino Linotype", "Book Antiqua", Palatino, Garamond, "Iowan Old Style", "Songti SC", "STSong", "SimSun", Georgia, serif',
    mono: '"SF Mono", SFMono-Regular, Menlo, Consolas, "Roboto Mono", "DejaVu Sans Mono", "Courier New", monospace',
    typewriter: '"American Typewriter", "Courier New", Courier, "Courier Prime", "Songti SC", monospace',
    condensed: '"DIN Condensed", "Arial Narrow", "Roboto Condensed", "Helvetica Neue", Impact, "PingFang SC", sans-serif',
    script: '"Snell Roundhand", "Savoye LET", "Segoe Script", "Bradley Hand", "Apple Chancery", "Kaiti SC", "STKaiti", cursive'
  };

  var FONT_OPTIONS = [
    { id: 'auto', label: '跟随风格' },
    { id: 'sans', label: '无衬线' },
    { id: 'geometric', label: '几何无衬线' },
    { id: 'serif', label: '现代衬线' },
    { id: 'oldstyle', label: '古典衬线' },
    { id: 'typewriter', label: '打字机' },
    { id: 'mono', label: '等宽' },
    { id: 'condensed', label: '窄体' },
    { id: 'script', label: '手写' }
  ];

  var RATIOS = {
    original: null,
    '1:1': 1,
    '4:3': 4 / 3,
    '3:4': 3 / 4,
    '3:2': 3 / 2,
    '16:9': 16 / 9
  };

  var RATIO_OPTIONS = [
    { id: 'original', label: '原图' },
    { id: '1:1', label: '1:1' },
    { id: '4:3', label: '4:3' },
    { id: '3:4', label: '3:4' },
    { id: '3:2', label: '3:2' },
    { id: '16:9', label: '16:9' }
  ];

  var DEFAULT_ACCENT = '#db562c';

  var PRESET_GROUPS = [
    { id: 'all', label: '全部' },
    { id: 'instant', label: '拍立得' },
    { id: 'film', label: '胶片' },
    { id: 'gallery', label: '画册' },
    { id: 'brand', label: '品牌' }
  ];

  var PRESET_IDS = [
    'classic', 'wide', 'mini', 'square', 'polaroid',
    'filmstrip', 'slide', 'warm', 'mono', 'black',
    'gallery', 'print', 'thin', 'poster',
    'fujifilm', 'leica', 'nikon', 'canon', 'sony', 'hasselblad', 'ricoh', 'apple'
  ];

  var PRESETS = {
    /* ---------- 拍立得 ---------- */
    classic: {
      id: 'classic', name: '经典', en: 'CLASSIC', group: 'instant',
      paper: '#f7f2e8', margin: 0.064, top: 0.064, bottom: 0.255, radius: 0.018, grain: 0.34, typeScale: 1, accent: '#db562c'
    },
    wide: {
      id: 'wide', name: '宽幅', en: 'WIDE', group: 'instant',
      paper: '#f4efe5', margin: 0.05, top: 0.05, bottom: 0.305, radius: 0.008, grain: 0.32, typeScale: 1.03, accent: '#db562c'
    },
    mini: {
      id: 'mini', name: '迷你', en: 'MINI', group: 'instant',
      paper: '#fcfaf5', margin: 0.09, top: 0.09, bottom: 0.215, radius: 0.032, grain: 0.22, typeScale: 0.88, accent: '#e06a3a'
    },
    square: {
      id: 'square', name: '方形', en: 'SQUARE', group: 'instant',
      paper: '#fcfbf7', margin: 0.086, top: 0.086, bottom: 0.24, radius: 0.048, grain: 0.16, typeScale: 0.9, accent: '#db562c'
    },
    polaroid: {
      id: 'polaroid', name: '宝丽来', en: 'POLAROID', group: 'instant',
      paper: '#faf8f3', margin: 0.056, top: 0.05, bottom: 0.3, radius: 0.008, grain: 0.2, typeScale: 1.02, accent: '#db562c'
    },

    /* ---------- 胶片 ---------- */
    filmstrip: {
      id: 'filmstrip', name: '底片条', en: 'FILM 400', group: 'film',
      paper: '#141312', margin: 0.088, top: 0.088, bottom: 0.21, radius: 0.004, grain: 0.22, typeScale: 0.74, accent: '#f0b23e',
      deco: {
        sprocket: true, holeColor: 'rgba(244,240,230,0.9)',
        topLabel: { text: 'LINKS 400', color: 'rgba(244,240,230,0.66)' }
      }
    },
    slide: {
      id: 'slide', name: '反转片', en: 'CHROME', group: 'film',
      paper: '#161514', margin: 0.09, top: 0.105, bottom: 0.2, radius: 0.014, grain: 0.16, typeScale: 0.76, accent: '#e8b35a',
      deco: {
        keyline: true, keylineColor: 'rgba(244,239,228,0.4)', keylineInset: 0.026,
        topLabel: { text: 'LINKS CHROME 100', color: 'rgba(244,239,228,0.78)' }
      }
    },
    warm: {
      id: 'warm', name: '暖调', en: 'WARM 400', group: 'film',
      paper: '#fbf0d9', margin: 0.062, top: 0.062, bottom: 0.3, radius: 0.014, grain: 0.36, typeScale: 1, accent: '#d99a1e',
      deco: { band: { color: '#f0b323', height: 0.044, text: 'WARM 400', textColor: 'rgba(45,34,12,0.82)' } }
    },
    mono: {
      id: 'mono', name: '银盐', en: 'MONO', group: 'film',
      paper: '#f1efe9', margin: 0.07, top: 0.07, bottom: 0.29, radius: 0.006, grain: 0.46, typeScale: 0.96, accent: '#1c1c1c'
    },
    black: {
      id: 'black', name: '黑框', en: 'NOIR', group: 'film',
      paper: '#191817', margin: 0.064, top: 0.064, bottom: 0.25, radius: 0.018, grain: 0.26, typeScale: 1, accent: '#e0a13a'
    },

    /* ---------- 画册 ---------- */
    gallery: {
      id: 'gallery', name: '画册', en: 'GALLERY', group: 'gallery',
      paper: '#f6f3ec', margin: 0.095, top: 0.105, bottom: 0.155, radius: 0.002, grain: 0.16, typeScale: 0.72, accent: '#a9855a',
      deco: { keyline: true, keylineColor: 'rgba(40,34,26,0.26)', keylineInset: 0.03 }
    },
    print: {
      id: 'print', name: '微喷', en: 'PRINT', group: 'gallery',
      paper: '#f5f2ec', margin: 0.095, top: 0.095, bottom: 0.18, radius: 0.002, grain: 0.14, typeScale: 0.72, accent: '#db562c'
    },
    thin: {
      id: 'thin', name: '细边', en: 'FINE', group: 'gallery',
      paper: '#fbfaf6', margin: 0.036, top: 0.036, bottom: 0.16, radius: 0.008, grain: 0.12, typeScale: 0.8, accent: '#db562c'
    },
    poster: {
      id: 'poster', name: '海报', en: 'POSTER', group: 'gallery',
      paper: '#f8f5ee', margin: 0.075, top: 0.11, bottom: 0.33, radius: 0.002, grain: 0.2, typeScale: 1.08, accent: '#db562c'
    },

    /* ---------- 主流品牌风格 ---------- */
    fujifilm: {
      id: 'fujifilm', name: '富士胶片', en: 'FUJIFILM', group: 'brand',
      paper: '#f6f2e9', margin: 0.066, top: 0.066, bottom: 0.275, radius: 0.024, grain: 0.3, typeScale: 1, accent: '#d94f2b'
    },
    leica: {
      id: 'leica', name: '徕卡红', en: 'LEICA', group: 'brand',
      paper: '#161514', margin: 0.07, top: 0.07, bottom: 0.27, radius: 0.01, grain: 0.28, typeScale: 1.02, accent: '#d81e28'
    },
    nikon: {
      id: 'nikon', name: '尼康黄', en: 'NIKON', group: 'brand',
      paper: '#18191b', margin: 0.068, top: 0.075, bottom: 0.255, radius: 0.008, grain: 0.26, typeScale: 1, accent: '#f2c200',
      deco: { band: { color: '#f2c200', height: 0.014, side: 'top' } }
    },
    canon: {
      id: 'canon', name: '佳能红圈', en: 'CANON', group: 'brand',
      paper: '#f8f7f4', margin: 0.062, top: 0.062, bottom: 0.26, radius: 0.014, grain: 0.2, typeScale: 1, accent: '#d9202a',
      deco: { ring: true }
    },
    sony: {
      id: 'sony', name: '索尼夜', en: 'SONY', group: 'brand',
      paper: '#1b1c1e', margin: 0.062, top: 0.062, bottom: 0.245, radius: 0.006, grain: 0.24, typeScale: 0.98, accent: '#f28a2e',
      deco: { keyline: true, keylineColor: 'rgba(255,255,255,0.15)', keylineInset: 0.024 }
    },
    hasselblad: {
      id: 'hasselblad', name: '哈苏方', en: 'HASSEL', group: 'brand',
      paper: '#22211f', margin: 0.092, top: 0.092, bottom: 0.225, radius: 0.004, grain: 0.2, typeScale: 0.9, accent: '#f07d23',
      deco: { keyline: true, keylineColor: 'rgba(240,125,35,0.55)', keylineInset: 0.03 }
    },
    ricoh: {
      id: 'ricoh', name: '理光街', en: 'RICOH', group: 'brand',
      paper: '#1c1c1b', margin: 0.056, top: 0.056, bottom: 0.215, radius: 0.004, grain: 0.34, typeScale: 0.92, accent: '#d3202e',
      deco: { ring: true }
    },
    apple: {
      id: 'apple', name: '苹果极简', en: 'APPLE', group: 'brand',
      paper: '#ffffff', margin: 0.08, top: 0.08, bottom: 0.235, radius: 0.058, grain: 0.05, typeScale: 0.94, accent: '#0a84ff'
    }
  };

  var PAPER_PRESETS = [
    { name: '米白', color: '#f7f2e8' },
    { name: '纯白', color: '#fcfbf8' },
    { name: '暖沙', color: '#e9dfcd' },
    { name: '雾绿', color: '#d7dfd1' },
    { name: '雾蓝', color: '#d6dfe6' },
    { name: '墨黑', color: '#191817' },
    { name: '酒红', color: '#5a2325' }
  ];

  var WM_STYLE_IDS = ['editorial', 'minimal', 'film', 'journal'];

  var WM_STYLES = {
    editorial: {
      name: '杂志', en: 'EDITORIAL', titleSize: 0.0355, specSize: 0.0225, capSize: 0.031,
      titleWeight: 800, specWeight: 500, titleFamily: 'sans', specFamily: 'sans',
      specAlpha: 0.68, capAlpha: 0.72, dot: true, sep: '  ·  ', upper: false
    },
    minimal: {
      name: '极简', en: 'MINIMAL', lineSize: 0.0265, capSize: 0.029,
      titleWeight: 700, specWeight: 500, family: 'sans',
      specAlpha: 0.62, capAlpha: 0.68, sep: ' · ', upper: false
    },
    film: {
      name: '胶片', en: 'FILM', titleSize: 0.029, specSize: 0.0212, capSize: 0.03,
      titleWeight: 700, specWeight: 500, titleFamily: 'mono', specFamily: 'mono',
      specAlpha: 0.72, capAlpha: 0.72, dot: true, sep: ' / ', upper: true
    },
    journal: {
      name: '手账', en: 'JOURNAL', titleSize: 0.0365, specSize: 0.024, capSize: 0.032,
      titleWeight: 700, specWeight: 400, titleFamily: 'serif', specFamily: 'serif', specItalic: true,
      specAlpha: 0.7, capAlpha: 0.8, dot: false, underscore: true, sep: '  ·  ', upper: false
    }
  };

  var BACKDROPS = {
    cream: { id: 'cream', label: '暖沙', note: '温润百搭', center: '#f2ecdf', edge: '#d7cdbb', shadow: 'rgba(45, 32, 16, 0.30)' },
    charcoal: { id: 'charcoal', label: '炭黑', note: '暗房聚光', center: '#2d2b27', edge: '#111110', shadow: 'rgba(0, 0, 0, 0.62)' },
    mist: { id: 'mist', label: '雾蓝', note: '清透冷调', center: '#dfe6e9', edge: '#b6c5cc', shadow: 'rgba(24, 42, 50, 0.32)' },
    transparent: { id: 'transparent', label: '透明', note: '仅 PNG', center: null, edge: null, shadow: null }
  };

  var BG_IDS = ['cream', 'charcoal', 'mist', 'transparent'];

  var RES_OPTIONS = [
    { value: 2048, label: '2K', note: '轻巧分享' },
    { value: 3072, label: '3K', note: '高清收藏' },
    { value: 3840, label: '4K', note: '大屏输出' }
  ];

  /* ---------------- 基础工具 ---------------- */

  function clamp(v, min, max) { return Math.min(max, Math.max(min, v)); }

  function hexToRgb(hex) {
    var h = String(hex || '#000000').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    if (!isFinite(n)) return { r: 0, g: 0, b: 0 };
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function luminance(hex) {
    var c = hexToRgb(hex);
    return (0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b) / 255;
  }

  function rgba(hex, alpha) {
    var c = hexToRgb(hex);
    return 'rgba(' + c.r + ',' + c.g + ',' + c.b + ',' + alpha + ')';
  }

  function isHexColor(v) {
    return typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v);
  }

  function rgbToHex(r, g, b) {
    function part(v) {
      var s = Math.max(0, Math.min(255, Math.round(v))).toString(16);
      return s.length < 2 ? '0' + s : s;
    }
    return '#' + part(r) + part(g) + part(b);
  }

  function mixHex(hex, target, amount) {
    var c = hexToRgb(hex);
    return rgbToHex(
      c.r + (target.r - c.r) * amount,
      c.g + (target.g - c.g) * amount,
      c.b + (target.b - c.b) * amount
    );
  }

  function frameAccent(state) {
    var a = state && state.frame && state.frame.accent;
    return isHexColor(a) ? a.toLowerCase() : DEFAULT_ACCENT;
  }

  function pickFont(key, fallback) {
    if (key && key !== 'auto' && FONTS[key]) return FONTS[key];
    return FONTS[fallback] || FONTS.sans;
  }

  function frameDeco(state) {
    var d = state && state.frame && state.frame.deco;
    return d && typeof d === 'object' ? d : null;
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    r = Math.max(0, Math.min(r || 0, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function fontStr(weight, size, family, italic) {
    return (italic ? 'italic ' : '') + weight + ' ' + size + 'px ' + family;
  }

  /* ---------------- 几何 ---------------- */

  function getApertureAspect(state) {
    var r = RATIOS[state.crop && state.crop.ratio];
    if (r) return r;
    var p = state.photo;
    return p ? p.width / p.height : 4 / 3;
  }

  function getTopRatio(f) {
    var t = f && typeof f.top === 'number' && isFinite(f.top) ? f.top : (f ? f.margin : 0.064);
    return clamp(t, 0.02, 0.2);
  }

  function getHeightRatio(state) {
    var A = getApertureAspect(state);
    var f = state.frame;
    var m = clamp(f.margin, 0.02, 0.2);
    var t = getTopRatio(f);
    return t + m + f.bottom + (1 - 2 * m) / A;
  }

  function getGeometry(state, Wf) {
    var A = getApertureAspect(state);
    var f = state.frame;
    var m = f.margin;
    var t = getTopRatio(f);
    var b = f.bottom;
    var aw = (1 - 2 * m) * Wf;
    var ah = aw / A;
    var Hf = (t + m + b) * Wf + ah;
    var radius = Math.max(0, f.radius) * Wf;
    var photoRadius = Math.min(radius * 0.75, 0.024 * Wf);
    return {
      Wf: Wf, Hf: Hf, A: A, m: m, t: t, b: b,
      x: m * Wf, y: t * Wf, aw: aw, ah: ah,
      bottomTop: t * Wf + ah, bottomH: b * Wf,
      frameRadius: radius, photoRadius: photoRadius
    };
  }

  function computePlacement(state, g) {
    var p = state.photo;
    if (!p) return null;
    var zoom = clamp((state.view && state.view.zoom) || 1, 1, 4);
    var panX = clamp((state.view && state.view.panX) || 0, -1, 1);
    var panY = clamp((state.view && state.view.panY) || 0, -1, 1);
    var baseScale = Math.max(g.aw / p.width, g.ah / p.height);
    var scale = baseScale * zoom;
    var dw = p.width * scale;
    var dh = p.height * scale;
    var dx = g.x + (g.aw - dw) * (1 + panX) / 2;
    var dy = g.y + (g.ah - dh) * (1 + panY) / 2;
    return { dx: dx, dy: dy, dw: dw, dh: dh, overflowX: Math.max(0, dw - g.aw), overflowY: Math.max(0, dh - g.ah) };
  }

  /* ---------------- 相纸纹理 ---------------- */

  var grainTile = null;

  function getGrainTile() {
    if (grainTile) return grainTile;
    var size = 280;
    var c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    var x = c.getContext('2d');
    var seed = 20261108;
    function rnd() {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    var img = x.createImageData(size, size);
    var d = img.data;
    for (var i = 0; i < d.length; i += 4) {
      var r = rnd();
      var v = r < 0.5 ? 0 : 255;
      var a = Math.floor(Math.pow(rnd(), 2.1) * 78);
      d[i] = v; d[i + 1] = v; d[i + 2] = v; d[i + 3] = a;
    }
    x.putImageData(img, 0, 0);

    // 细小的纸纤维
    for (var k = 0; k < 46; k++) {
      var fx = 12 + rnd() * (size - 24);
      var fy = 12 + rnd() * (size - 24);
      var len = 6 + rnd() * 22;
      var ang = rnd() * Math.PI;
      x.beginPath();
      x.moveTo(fx, fy);
      x.quadraticCurveTo(fx + Math.cos(ang) * len * 0.5 + (rnd() - 0.5) * 5, fy + Math.sin(ang) * len * 0.5 + (rnd() - 0.5) * 5, fx + Math.cos(ang) * len, fy + Math.sin(ang) * len);
      x.strokeStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.035)';
      x.lineWidth = 0.6 + rnd() * 0.8;
      x.stroke();
    }
    grainTile = c;
    return c;
  }

  function drawPaperGrain(ctx, g, amount) {
    amount = clamp(amount || 0, 0, 1);
    if (amount < 0.015) return;
    var pattern = ctx.createPattern(getGrainTile(), 'repeat');
    if (!pattern) return;
    ctx.save();
    ctx.globalAlpha = amount * 0.62;
    ctx.fillStyle = pattern;
    ctx.fillRect(0, 0, g.Wf, g.Hf);
    ctx.restore();
  }

  /* ---------------- 文字排版 ---------------- */

  function fitText(ctx, text, opt) {
    var size = opt.size;
    var minSize = opt.size * (opt.minRatio || 0.6);
    var weight = opt.weight || 500;
    var family = opt.family;
    var italic = !!opt.italic;
    var font = fontStr(weight, size, family, italic);
    ctx.font = font;
    var width = ctx.measureText(text).width;
    var guard = 0;
    while (width > opt.maxWidth && size > minSize && guard < 40) {
      size = Math.max(minSize, size * 0.955);
      font = fontStr(weight, size, family, italic);
      ctx.font = font;
      width = ctx.measureText(text).width;
      guard++;
    }
    var finalText = text;
    if (width > opt.maxWidth) {
      var chars = Array.from(text);
      while (chars.length > 1) {
        chars.pop();
        finalText = chars.join('').replace(/[\s·\/\-]+$/g, '') + '…';
        ctx.font = font;
        width = ctx.measureText(finalText).width;
        if (width <= opt.maxWidth) break;
      }
    }
    return { text: finalText, size: size, width: width, font: font };
  }

  function composeSpecs(state, sep, upper) {
    var p = state.wm.params || {};
    var order = ['focal', 'aperture', 'shutter', 'iso', 'ev', 'lens', 'date'];
    var parts = [];
    for (var i = 0; i < order.length; i++) {
      var item = p[order[i]];
      if (item && item.on && String(item.value || '').trim()) {
        parts.push(String(item.value).trim());
      }
    }
    var text = parts.join(sep);
    return upper ? text.toUpperCase() : text;
  }

  function resolveInk(state, dark) {
    var mode = (state.wm && state.wm.ink) || 'auto';
    if (mode === 'ink') return '#211f1b';
    if (mode === 'cream') return '#f7f1e6';
    if (mode === 'orange') {
      var accent = frameAccent(state);
      return dark ? mixHex(accent, { r: 255, g: 255, b: 255 }, 0.32) : accent;
    }
    return dark ? '#f2ebde' : '#1f1d1a';
  }

  function resolveAccent(state, dark) {
    var accent = frameAccent(state);
    return dark ? mixHex(accent, { r: 255, g: 255, b: 255 }, 0.18) : accent;
  }

  function drawWatermark(ctx, state, g, dark) {
    var wm = state.wm || {};
    var styleId = WM_STYLES[wm.style] ? wm.style : 'editorial';
    var cfg = WM_STYLES[styleId];
    var Wf = g.Wf;
    var ts = (state.frame && state.frame.typeScale) || 1;
    var scale = clamp(wm.size || 1, 0.5, 2) * ts;
    var styleFamily = cfg.family || 'sans';
    var titleFamily = pickFont(wm.titleFont, cfg.titleFamily || styleFamily);
    var specFamily = pickFont(wm.specFont, cfg.specFamily || styleFamily);
    var title = String(wm.title || '').trim();
    var specs = composeSpecs(state, cfg.sep, cfg.upper);
    var hasTitle = !!title;
    var hasSpecs = !!specs;
    var hasCamera = hasTitle || hasSpecs;
    var ink = resolveInk(state, dark);
    var align = wm.align || 'left';
    var topPad = Math.max(0.032 * Wf, g.bottomH * 0.25);
    var blockEnd = g.bottomTop + topPad;

    ctx.save();
    ctx.textBaseline = 'alphabetic';

    if (styleId === 'minimal') {
      if (hasCamera) {
        var segments = [];
        if (hasTitle) segments.push({ text: title, weight: cfg.titleWeight, alpha: 1, family: titleFamily });
        if (hasTitle && hasSpecs) segments.push({ text: '  /  ', weight: 400, alpha: 0.35, family: titleFamily });
        if (hasSpecs) segments.push({ text: specs, weight: cfg.specWeight, alpha: cfg.specAlpha, family: specFamily });

        var baseSize = cfg.lineSize * Wf * scale;
        var size = baseSize;
        var minSize = baseSize * 0.58;
        function measureAll(sz) {
          var total = 0;
          for (var i = 0; i < segments.length; i++) {
            ctx.font = fontStr(segments[i].weight, sz, segments[i].family, false);
            total += ctx.measureText(segments[i].text).width;
          }
          return total;
        }
        var totalW = measureAll(size);
        var guard = 0;
        while (totalW > g.aw && size > minSize && guard < 45) {
          size = Math.max(minSize, size * 0.955);
          totalW = measureAll(size);
          guard++;
        }
        // 极端超长时对最后一段做省略
        if (totalW > g.aw && segments.length > 0) {
          var last = segments[segments.length - 1];
          var others = 0;
          for (var j = 0; j < segments.length - 1; j++) {
            ctx.font = fontStr(segments[j].weight, size, segments[j].family, false);
            others += ctx.measureText(segments[j].text).width;
          }
          var maxLast = Math.max(10, g.aw - others);
          var fit = fitText(ctx, last.text, { size: size, weight: last.weight, family: last.family, maxWidth: maxLast, minRatio: 0.99 });
          last.text = fit.text;
          totalW = others + fit.width;
        }
        var startX = align === 'left' ? g.x : align === 'right' ? g.x + g.aw - totalW : g.x + (g.aw - totalW) / 2;
        var baseY = g.bottomTop + topPad + size * 0.82;
        for (var k = 0; k < segments.length; k++) {
          var sg = segments[k];
          ctx.font = fontStr(sg.weight, size, sg.family, false);
          ctx.textAlign = 'left';
          ctx.fillStyle = rgba(ink, sg.alpha);
          ctx.fillText(sg.text, startX, baseY);
          startX += ctx.measureText(sg.text).width;
        }
        blockEnd = baseY + size * 0.12;
      }
    } else {
      var titleInfo = null;
      if (hasTitle) {
        var dotR = 0;
        var dotGap = 0;
        var maxTitleW = g.aw;
        if (cfg.dot) {
          dotR = Math.max(1.1, 0.0052 * Wf * Math.min(1.25, wm.size || 1));
          dotGap = 0.013 * Wf;
          maxTitleW -= (dotR * 2 + dotGap);
        }
        titleInfo = fitText(ctx, title, {
          size: cfg.titleSize * Wf * scale,
          weight: cfg.titleWeight,
          family: titleFamily,
          maxWidth: Math.max(maxTitleW, g.aw * 0.45),
          minRatio: 0.6
        });
        var baseYTitle = g.bottomTop + topPad + titleInfo.size * 0.8;
        var groupW = titleInfo.width + (dotR ? dotR * 2 + dotGap : 0);
        var groupX = align === 'left' ? g.x : align === 'right' ? g.x + g.aw - groupW : g.x + (g.aw - groupW) / 2;
        var textX = groupX + (dotR ? dotR * 2 + dotGap : 0);

        ctx.font = titleInfo.font;
        ctx.textAlign = 'left';
        ctx.fillStyle = ink;
        ctx.fillText(titleInfo.text, textX, baseYTitle);

        if (dotR) {
          ctx.beginPath();
          ctx.fillStyle = resolveAccent(state, dark);
          ctx.arc(groupX + dotR, baseYTitle - titleInfo.size * 0.3, dotR, 0, Math.PI * 2);
          ctx.fill();
        }
        if (cfg.underscore) {
          ctx.beginPath();
          ctx.strokeStyle = resolveAccent(state, dark);
          ctx.lineWidth = Math.max(1, 0.0022 * Wf);
          ctx.lineCap = 'round';
          var ux = textX + titleInfo.size * 0.04;
          var uy = baseYTitle + titleInfo.size * 0.14;
          ctx.moveTo(ux, uy);
          ctx.quadraticCurveTo(ux + titleInfo.width * 0.26, uy + titleInfo.size * 0.16, ux + titleInfo.width * 0.54, uy - titleInfo.size * 0.015);
          ctx.stroke();
        }
        blockEnd = baseYTitle;
        titleInfo.dotR = dotR;
        titleInfo.dotGap = dotGap;
        titleInfo.textX = textX;
      }

      if (hasSpecs) {
        var rawSize = cfg.specSize * Wf * scale;
        var specFit = fitText(ctx, specs, {
          size: rawSize,
          weight: cfg.specWeight,
          family: specFamily,
          italic: !!cfg.specItalic,
          maxWidth: g.aw,
          minRatio: 0.6
        });
        var specTop = g.bottomTop + topPad;
        if (hasTitle) specTop = blockEnd + Math.max(titleInfo.size * 0.34, 0.011 * Wf);
        var specBase = specTop + specFit.size * 0.82;
        var specX = align === 'left' ? g.x : align === 'right' ? g.x + g.aw - specFit.width : g.x + (g.aw - specFit.width) / 2;
        ctx.font = specFit.font;
        ctx.textAlign = 'left';
        ctx.fillStyle = rgba(ink, cfg.specAlpha);
        ctx.fillText(specFit.text, specX, specBase);
        blockEnd = specBase;
      }
    }

    // 附加题字
    var caption = String(wm.caption || '').trim();
    if (wm.captionOn && caption) {
      var capBaseSize = cfg.capSize * Wf * clamp(wm.size || 1, 0.5, 2);
      var capFit = fitText(ctx, caption, {
        size: capBaseSize,
        weight: 500,
        family: FONTS.serif,
        italic: true,
        maxWidth: g.aw * 0.96,
        minRatio: 0.66
      });
      var capBase;
      if (hasCamera) {
        var secBase = Math.max(blockEnd, g.bottomTop + topPad);
        capBase = Math.max(secBase + capFit.size * 0.70 + 0.006 * Wf, g.Hf - 0.05 * Wf);
      } else {
        capBase = g.bottomTop + g.bottomH * 0.63;
      }
      var capReserve = 0.025 * Wf;
      var deco = frameDeco(state);
      if (deco && deco.band && deco.band.color && deco.band.side !== 'top') {
        capReserve = Math.max(capReserve, clamp(deco.band.height || 0.035, 0.004, 0.06) * Wf + 0.014 * Wf);
      }
      capBase = Math.min(capBase, g.Hf - capReserve);
      var capX = align === 'left' ? g.x : align === 'right' ? g.x + g.aw - capFit.width : g.x + (g.aw - capFit.width) / 2;
      ctx.font = capFit.font;
      ctx.textAlign = 'left';
      ctx.fillStyle = rgba(ink, cfg.capAlpha);
      ctx.fillText(capFit.text, capX, capBase);
    }

    ctx.restore();
  }

  function drawDateStamp(ctx, state, g) {
    var ds = state.dateStamp;
    if (!ds || !ds.on) return;
    var text = String(ds.text || '').trim().toUpperCase();
    if (!text) return;
    var fit = fitText(ctx, text, {
      size: 0.05 * g.Wf,
      weight: 700,
      family: FONTS.mono,
      maxWidth: g.aw * 0.62,
      minRatio: 0.5
    });
    var x = g.x + g.aw - 0.032 * g.Wf;
    var y = g.y + g.ah - 0.03 * g.Wf;
    ctx.save();
    ctx.textAlign = 'right';
    ctx.textBaseline = 'alphabetic';
    ctx.font = fit.font;

    // 压暗一层，保证在浅色照片上也看得清
    ctx.fillStyle = 'rgba(42, 12, 0, 0.42)';
    ctx.fillText(fit.text, x + fit.size * 0.045, y + fit.size * 0.055);

    ctx.shadowColor = 'rgba(255, 118, 28, 0.95)';
    ctx.shadowBlur = fit.size * 0.55;
    ctx.fillStyle = 'rgba(255, 126, 38, 0.95)';
    ctx.fillText(fit.text, x, y);

    ctx.shadowBlur = fit.size * 0.16;
    ctx.fillStyle = 'rgba(255, 190, 120, 0.96)';
    ctx.fillText(fit.text, x, y);
    ctx.restore();
  }

  /* ---------------- 主绘制 ---------------- */

  function drawPhotoEdges(ctx, g) {
    var Wf = g.Wf;
    var topH = Math.min(g.ah * 0.24, 0.045 * Wf);
    var sideW = Math.min(g.aw * 0.12, 0.022 * Wf);
    var gTop = ctx.createLinearGradient(0, g.y, 0, g.y + topH);
    gTop.addColorStop(0, 'rgba(0,0,0,0.20)');
    gTop.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gTop;
    ctx.fillRect(g.x, g.y, g.aw, topH);

    var gLeft = ctx.createLinearGradient(g.x, 0, g.x + sideW, 0);
    gLeft.addColorStop(0, 'rgba(0,0,0,0.12)');
    gLeft.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gLeft;
    ctx.fillRect(g.x, g.y, sideW, g.ah);

    var gRight = ctx.createLinearGradient(g.x + g.aw, 0, g.x + g.aw - sideW * 0.7, 0);
    gRight.addColorStop(0, 'rgba(0,0,0,0.08)');
    gRight.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gRight;
    ctx.fillRect(g.x + g.aw - sideW * 0.7, g.y, sideW * 0.7, g.ah);

    var bottomH = Math.min(g.ah * 0.2, 0.03 * Wf);
    var gBottom = ctx.createLinearGradient(0, g.y + g.ah, 0, g.y + g.ah - bottomH);
    gBottom.addColorStop(0, 'rgba(0,0,0,0.12)');
    gBottom.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gBottom;
    ctx.fillRect(g.x, g.y + g.ah - bottomH, g.aw, bottomH);
  }

  function drawPlaceholderAperture(ctx, g, dark) {
    var grd = ctx.createLinearGradient(g.x, g.y, g.x + g.aw, g.y + g.ah);
    if (dark) {
      grd.addColorStop(0, '#2e2c29');
      grd.addColorStop(1, '#171615');
    } else {
      grd.addColorStop(0, '#e6dfd2');
      grd.addColorStop(0.55, '#d6cdbf');
      grd.addColorStop(1, '#b8ada0');
    }
    ctx.fillStyle = grd;
    ctx.fillRect(g.x, g.y, g.aw, g.ah);
  }

  /* ---------------- 相框装饰 ---------------- */

  function drawPaperDecor(ctx, state, g, dark) {
    var d = frameDeco(state);
    if (!d) return;
    var Wf = g.Wf;

    // 色带：底部型号条 或 顶部细色条
    if (d.band && typeof d.band.color === 'string' && d.band.color) {
      var side = d.band.side === 'top' ? 'top' : 'bottom';
      var maxBand = side === 'top'
        ? Math.max(0.004 * Wf, g.y - 0.014 * Wf)
        : Math.max(0.006 * Wf, g.bottomH * 0.92);
      var bh = Math.min(clamp(d.band.height || 0.035, 0.004, 0.06) * Wf, maxBand);
      var by = side === 'top' ? 0 : g.Hf - bh;
      ctx.save();
      ctx.fillStyle = d.band.color;
      ctx.fillRect(0, by, Wf, bh);
      if (d.band.text) {
        var label = String(d.band.text).toUpperCase();
        var fs = Math.min(bh * 0.5, 0.02 * Wf);
        if (fs >= 0.008 * Wf) {
          ctx.font = fontStr(700, fs, FONTS.mono, false);
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = d.band.textColor || 'rgba(20,18,16,0.86)';
          ctx.fillText(label, Wf * 0.5, by + bh * 0.5 + fs * 0.04);
        }
      }
      ctx.restore();
    }

    // 胶片齿孔：左右两侧各一列
    if (d.sprocket) {
      var m = g.m * Wf;
      var holeW = Math.min(0.022 * Wf, m * 0.46);
      var holeH = 0.034 * Wf;
      var gap = 0.05 * Wf;
      var cxL = m * 0.5;
      var cxR = Wf - m * 0.5;
      ctx.save();
      ctx.fillStyle = d.holeColor || 'rgba(244,240,232,0.92)';
      for (var hy = 0.028 * Wf; hy + holeH < g.Hf - 0.02 * Wf; hy += gap) {
        roundRectPath(ctx, cxL - holeW / 2, hy, holeW, holeH, holeW * 0.26);
        ctx.fill();
        roundRectPath(ctx, cxR - holeW / 2, hy, holeW, holeH, holeW * 0.26);
        ctx.fill();
      }
      ctx.restore();
    }

    // 内嵌细线：画册卡纸 / 品牌描边
    if (d.keyline) {
      var maxInset = Math.max(1, Math.min(g.m * Wf, g.y, g.bottomH) * 0.55);
      var inset = Math.min(clamp(d.keylineInset || 0.03, 0.012, 0.06) * Wf, maxInset);
      if (inset > 0.5) {
        ctx.save();
        roundRectPath(ctx, inset, inset, Wf - inset * 2, g.Hf - inset * 2, Math.max(0, g.frameRadius - inset * 0.4));
        ctx.lineWidth = Math.max(1, 0.0016 * Wf);
        ctx.strokeStyle = d.keylineColor || 'rgba(255,255,255,0.22)';
        ctx.stroke();
        ctx.restore();
      }
    }

    // 顶部微缩文字：片基型号 / 画幅信息
    if (d.topLabel && d.topLabel.text && g.y > 0.058 * Wf) {
      var fs2 = clamp(g.y * 0.24, 0.011 * Wf, 0.022 * Wf);
      ctx.save();
      ctx.font = fontStr(700, fs2, FONTS.mono, false);
      ctx.textBaseline = 'middle';
      ctx.fillStyle = d.topLabel.color || (dark ? 'rgba(246,242,233,0.75)' : 'rgba(30,27,24,0.66)');
      var labelAlign = d.topLabel.align || 'center';
      ctx.textAlign = labelAlign === 'left' ? 'left' : 'center';
      var tx = labelAlign === 'left' ? g.x : Wf * 0.5;
      ctx.fillText(String(d.topLabel.text).toUpperCase(), tx, g.y * 0.5);
      ctx.restore();
    }
  }

  function drawPhotoRing(ctx, state, g) {
    var d = frameDeco(state);
    if (!d || !d.ring) return;
    var rw = Math.max(1, clamp(d.ringWidth || 0.0032, 0.0012, 0.01) * g.Wf);
    ctx.save();
    roundRectPath(ctx, g.x - rw * 0.5, g.y - rw * 0.5, g.aw + rw, g.ah + rw, g.photoRadius + rw * 0.5);
    ctx.lineWidth = rw;
    ctx.strokeStyle = frameAccent(state);
    ctx.stroke();
    ctx.restore();
  }

  function drawFrame(ctx, state, Wf) {
    var g = getGeometry(state, Wf);
    var f = state.frame;
    var paper = f.paper || '#f7f2e8';
    var dark = luminance(paper) < 0.42;

    ctx.save();
    roundRectPath(ctx, 0, 0, g.Wf, g.Hf, g.frameRadius);
    ctx.save();
    ctx.clip();

    // 相纸底色
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, g.Wf, g.Hf);

    // 柔和的光泽
    var sheen = ctx.createLinearGradient(0, 0, g.Wf, g.Hf);
    if (dark) {
      sheen.addColorStop(0, 'rgba(255,255,255,0.075)');
      sheen.addColorStop(0.42, 'rgba(255,255,255,0.012)');
      sheen.addColorStop(1, 'rgba(0,0,0,0.20)');
    } else {
      sheen.addColorStop(0, 'rgba(255,255,255,0.42)');
      sheen.addColorStop(0.42, 'rgba(255,255,255,0.05)');
      sheen.addColorStop(1, 'rgba(80,58,30,0.075)');
    }
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, g.Wf, g.Hf);

    // 相纸颗粒
    drawPaperGrain(ctx, g, f.grain);

    // 相纸装饰（色带 / 齿孔 / 细线 / 顶部微缩字）
    drawPaperDecor(ctx, state, g, dark);

    // 照片窗口
    ctx.save();
    roundRectPath(ctx, g.x, g.y, g.aw, g.ah, g.photoRadius);
    ctx.clip();

    if (state.photo && state.photo.img) {
      ctx.fillStyle = dark ? '#0f0e0d' : '#d6cec1';
      ctx.fillRect(g.x, g.y, g.aw, g.ah);
      var pl = computePlacement(state, g);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(state.photo.img, pl.dx, pl.dy, pl.dw, pl.dh);
      drawPhotoEdges(ctx, g);
      drawDateStamp(ctx, state, g);
    } else {
      drawPlaceholderAperture(ctx, g, dark);
    }
    ctx.restore();

    // 照片边线
    if (g.photoRadius > 0.003 * g.Wf) {
      ctx.save();
      roundRectPath(ctx, g.x, g.y, g.aw, g.ah, g.photoRadius);
      ctx.lineWidth = Math.max(1, 0.0012 * g.Wf);
      ctx.strokeStyle = dark ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.10)';
      ctx.stroke();
      ctx.restore();
    }

    // 品牌撞色圈（如红圈镜头意象）
    drawPhotoRing(ctx, state, g);

    // 相机参数水印与题字
    drawWatermark(ctx, state, g, dark);

    // 极轻的整体颗粒，让文字与相纸更像一体印刷
    var all = ctx.createPattern(getGrainTile(), 'repeat');
    if (all) {
      ctx.save();
      ctx.globalAlpha = clamp(f.grain || 0, 0, 1) * 0.16;
      ctx.fillStyle = all;
      ctx.fillRect(0, 0, g.Wf, g.Hf);
      ctx.restore();
    }

    ctx.restore(); // clip

    // 纸边高光与描边
    ctx.save();
    roundRectPath(ctx, 0.5, 0.5, g.Wf - 1, g.Hf - 1, g.frameRadius);
    ctx.lineWidth = Math.max(1, 0.0015 * g.Wf);
    ctx.strokeStyle = dark ? 'rgba(255,255,255,0.08)' : 'rgba(60,40,15,0.10)';
    ctx.stroke();
    ctx.restore();

    ctx.restore();
    return g;
  }

  /* ---------------- 导出 ---------------- */

  /**
   * 成片只保留「相框本体」：画布尺寸 = 相纸尺寸，不再外扩背景衬底与投影。
   * 长边即所选输出清晰度；PNG 的圆角外侧保持透明，JPG 用相纸底色填平圆角。
   */
  function computeDims(state, longEdge, format, bg) {
    var hr = getHeightRatio(state);
    var Wf = longEdge / Math.max(1, hr);
    var W = Math.max(1, Math.round(Wf));
    Wf = W;
    var H = Math.max(1, Math.round(Wf * hr));
    var transparent = format !== 'jpeg';
    return { width: W, height: H, Wf: Wf, useBg: transparent ? 'transparent' : 'paper', hr: hr, transparent: transparent };
  }

  function estimateDims(state, longEdge, format, bg) {
    var d = computeDims(state, longEdge, format, bg);
    return { width: d.width, height: d.height, bg: d.useBg };
  }

  function renderExport(state, longEdge, format, bg) {
    var d = computeDims(state, longEdge, format, bg);
    var W = d.width;
    var H = d.height;
    var Wf = d.Wf;
    var canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('无法创建导出画布');

    if (!d.transparent) {
      // JPG 没有透明通道：圆角以外用相纸底色填平，避免白边
      ctx.fillStyle = (state.frame && state.frame.paper) || '#f7f2e8';
      ctx.fillRect(0, 0, W, H);
    }

    drawFrame(ctx, state, Wf);

    return { canvas: canvas, width: W, height: H, format: format === 'jpeg' ? 'jpeg' : 'png', bg: d.useBg };
  }

  function exportFrame(state, longEdge, format, bg) {
    return new Promise(function (resolve, reject) {
      var result;
      try {
        result = renderExport(state, longEdge, format, bg);
      } catch (err) {
        reject(err);
        return;
      }
      var isJpeg = result.format === 'jpeg';
      var mime = isJpeg ? 'image/jpeg' : 'image/png';
      var quality = isJpeg ? 0.94 : undefined;
      var finish = function (blob) {
        if (!blob) { reject(new Error('图片编码失败')); return; }
        resolve({
          blob: blob,
          width: result.width,
          height: result.height,
          format: result.format,
          bg: result.bg
        });
      };
      if (result.canvas.toBlob) {
        result.canvas.toBlob(finish, mime, quality);
      } else {
        try {
          var dataUrl = result.canvas.toDataURL(mime, quality);
          var bin = atob(dataUrl.split(',')[1]);
          var arr = new Uint8Array(bin.length);
          for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
          finish(new Blob([arr], { type: mime }));
        } catch (err) {
          reject(err);
        }
      }
    });
  }

  global.JY = global.JY || {};
  global.JY.FONTS = FONTS;
  global.JY.FONT_OPTIONS = FONT_OPTIONS;
  global.JY.RATIOS = RATIOS;
  global.JY.RATIO_OPTIONS = RATIO_OPTIONS;
  global.JY.PRESET_GROUPS = PRESET_GROUPS;
  global.JY.PRESET_IDS = PRESET_IDS;
  global.JY.PRESETS = PRESETS;
  global.JY.DEFAULT_ACCENT = DEFAULT_ACCENT;
  global.JY.PAPER_PRESETS = PAPER_PRESETS;
  global.JY.WM_STYLE_IDS = WM_STYLE_IDS;
  global.JY.WM_STYLES = WM_STYLES;
  global.JY.BACKDROPS = BACKDROPS;
  global.JY.BG_IDS = BG_IDS;
  global.JY.RES_OPTIONS = RES_OPTIONS;
  global.JY.getApertureAspect = getApertureAspect;
  global.JY.getHeightRatio = getHeightRatio;
  global.JY.getGeometry = getGeometry;
  global.JY.computePlacement = computePlacement;
  global.JY.drawFrame = drawFrame;
  global.JY.estimateDims = estimateDims;
  global.JY.renderExport = renderExport;
  global.JY.exportFrame = exportFrame;
  global.JY.helpers = { clamp: clamp, hexToRgb: hexToRgb, luminance: luminance, rgba: rgba, mixHex: mixHex };
})(typeof window !== 'undefined' ? window : this);
