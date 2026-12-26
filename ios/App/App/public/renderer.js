/*!
 * 即影 · 拍立得渲染引擎
 * 同一套绘制逻辑同时服务屏幕预览与高清导出，保证所见即所得。
 */
(function (global) {
  'use strict';

  var FONTS = {
    sans: '"Segoe UI", "Helvetica Neue", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", Arial, sans-serif',
    serif: '"Palatino Linotype", "Book Antiqua", Palatino, Georgia, "Songti SC", "STSong", "SimSun", "Noto Serif SC", "Times New Roman", serif',
    mono: 'Consolas, "SFMono-Regular", Menlo, Monaco, "Courier New", "PingFang SC", monospace'
  };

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

  var PRESET_IDS = ['classic', 'wide', 'mini', 'black', 'print'];

  var PRESETS = {
    classic: {
      id: 'classic', name: '经典', en: 'CLASSIC',
      paper: '#f7f2e8', margin: 0.064, bottom: 0.255, radius: 0.018, grain: 0.34, typeScale: 1
    },
    wide: {
      id: 'wide', name: '宽幅', en: 'WIDE',
      paper: '#f4efe5', margin: 0.05, bottom: 0.305, radius: 0.008, grain: 0.32, typeScale: 1.03
    },
    mini: {
      id: 'mini', name: '迷你', en: 'MINI',
      paper: '#fcfaf5', margin: 0.09, bottom: 0.215, radius: 0.032, grain: 0.22, typeScale: 0.88
    },
    black: {
      id: 'black', name: '黑框', en: 'NOIR',
      paper: '#191817', margin: 0.064, bottom: 0.25, radius: 0.018, grain: 0.26, typeScale: 1
    },
    print: {
      id: 'print', name: '微喷', en: 'PRINT',
      paper: '#f5f2ec', margin: 0.095, bottom: 0.18, radius: 0.002, grain: 0.14, typeScale: 0.72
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

  var EXPORT_PAD = 0.095;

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

  function getHeightRatio(state) {
    var A = getApertureAspect(state);
    var f = state.frame;
    var m = clamp(f.margin, 0.02, 0.2);
    return 2 * m + f.bottom + (1 - 2 * m) / A;
  }

  function getGeometry(state, Wf) {
    var A = getApertureAspect(state);
    var f = state.frame;
    var m = f.margin;
    var b = f.bottom;
    var aw = (1 - 2 * m) * Wf;
    var ah = aw / A;
    var Hf = (2 * m + b) * Wf + ah;
    var radius = Math.max(0, f.radius) * Wf;
    var photoRadius = Math.min(radius * 0.75, 0.024 * Wf);
    return {
      Wf: Wf, Hf: Hf, A: A, m: m, b: b,
      x: m * Wf, y: m * Wf, aw: aw, ah: ah,
      bottomTop: m * Wf + ah, bottomH: b * Wf,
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
    if (mode === 'orange') return dark ? '#f07a48' : '#d14d23';
    return dark ? '#f2ebde' : '#1f1d1a';
  }

  function resolveAccent(dark) {
    return dark ? '#f07a48' : '#db562c';
  }

  function drawWatermark(ctx, state, g, dark) {
    var wm = state.wm || {};
    var styleId = WM_STYLES[wm.style] ? wm.style : 'editorial';
    var cfg = WM_STYLES[styleId];
    var Wf = g.Wf;
    var ts = (state.frame && state.frame.typeScale) || 1;
    var scale = clamp(wm.size || 1, 0.5, 2) * ts;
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
        if (hasTitle) segments.push({ text: title, weight: cfg.titleWeight, alpha: 1 });
        if (hasTitle && hasSpecs) segments.push({ text: '  /  ', weight: 400, alpha: 0.35 });
        if (hasSpecs) segments.push({ text: specs, weight: cfg.specWeight, alpha: cfg.specAlpha });

        var baseSize = cfg.lineSize * Wf * scale;
        var size = baseSize;
        var minSize = baseSize * 0.58;
        function measureAll(sz) {
          var total = 0;
          for (var i = 0; i < segments.length; i++) {
            ctx.font = fontStr(segments[i].weight, sz, FONTS.sans, false);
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
            ctx.font = fontStr(segments[j].weight, size, FONTS.sans, false);
            others += ctx.measureText(segments[j].text).width;
          }
          var maxLast = Math.max(10, g.aw - others);
          var fit = fitText(ctx, last.text, { size: size, weight: last.weight, family: FONTS.sans, maxWidth: maxLast, minRatio: 0.99 });
          last.text = fit.text;
          totalW = others + fit.width;
        }
        var startX = align === 'left' ? g.x : align === 'right' ? g.x + g.aw - totalW : g.x + (g.aw - totalW) / 2;
        var baseY = g.bottomTop + topPad + size * 0.82;
        for (var k = 0; k < segments.length; k++) {
          var sg = segments[k];
          ctx.font = fontStr(sg.weight, size, FONTS.sans, false);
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
          family: FONTS[cfg.titleFamily],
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
          ctx.fillStyle = resolveAccent(dark);
          ctx.arc(groupX + dotR, baseYTitle - titleInfo.size * 0.3, dotR, 0, Math.PI * 2);
          ctx.fill();
        }
        if (cfg.underscore) {
          ctx.beginPath();
          ctx.strokeStyle = resolveAccent(dark);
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
          family: FONTS[cfg.specFamily],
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
      capBase = Math.min(capBase, g.Hf - 0.025 * Wf);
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

  function resolveExportBg(format, bg) {
    if (format === 'jpeg' && bg === 'transparent') return 'cream';
    return BACKDROPS[bg] ? bg : 'cream';
  }

  function computeDims(state, longEdge, format, bg) {
    var useBg = resolveExportBg(format, bg);
    var transparent = useBg === 'transparent';
    var hr = getHeightRatio(state);
    var Wf, W, H;
    if (transparent) {
      Wf = longEdge / Math.max(1, hr);
      W = Math.max(1, Math.round(Wf));
      H = Math.max(1, Math.round(Wf * hr));
    } else {
      var s = longEdge / Math.max(1 + 2 * EXPORT_PAD, hr + 2 * EXPORT_PAD);
      Wf = s;
      W = Math.max(1, Math.round(Wf * (1 + 2 * EXPORT_PAD)));
      H = Math.max(1, Math.round(Wf * (hr + 2 * EXPORT_PAD)));
    }
    return { width: W, height: H, Wf: Wf, useBg: useBg, hr: hr, transparent: transparent };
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
    var useBg = d.useBg;
    var transparent = d.transparent;
    var canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('无法创建导出画布');

    var ox = 0;
    var oy = 0;

    if (!transparent) {
      var conf = BACKDROPS[useBg] || BACKDROPS.cream;
      var cx = W * 0.5;
      var cy = H * 0.42;
      var rad = Math.max(W, H) * 0.82;
      var grd = ctx.createRadialGradient(cx, cy, rad * 0.04, cx, cy, rad);
      grd.addColorStop(0, conf.center);
      grd.addColorStop(1, conf.edge);
      ctx.fillStyle = grd;
      ctx.fillRect(0, 0, W, H);

      ox = EXPORT_PAD * Wf;
      oy = EXPORT_PAD * Wf;
      var hr = d.hr;
      var f = state.frame;

      // 相纸投影（先画带阴影的纸形，再覆盖真实相框）
      ctx.save();
      ctx.shadowColor = conf.shadow;
      ctx.shadowBlur = Math.max(6, 0.052 * Wf);
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0.034 * Wf;
      roundRectPath(ctx, ox, oy, Wf, Wf * hr, Math.max(0, f.radius) * Wf);
      ctx.fillStyle = f.paper;
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(ox, oy);
    drawFrame(ctx, state, Wf);
    ctx.restore();

    return { canvas: canvas, width: W, height: H, format: format === 'jpeg' ? 'jpeg' : 'png', bg: useBg };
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
  global.JY.RATIOS = RATIOS;
  global.JY.RATIO_OPTIONS = RATIO_OPTIONS;
  global.JY.PRESET_IDS = PRESET_IDS;
  global.JY.PRESETS = PRESETS;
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
  global.JY.helpers = { clamp: clamp, hexToRgb: hexToRgb, luminance: luminance, rgba: rgba };
})(typeof window !== 'undefined' ? window : this);
