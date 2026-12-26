/*!
 * LINKS · 拍立得工坊 主程序
 * 所有照片处理都在浏览器本地完成。
 */
(function () {
  'use strict';

  var JY = window.JY;
  var $ = function (id) { return document.getElementById(id); };
  var $$ = function (selector, root) { return Array.prototype.slice.call((root || document).querySelectorAll(selector)); };

  var PREF_KEY = 'links.prefs.v1';
  var LEGACY_PREF_KEY = 'jiying.prefs.v1';
  var PARAM_DEFS = [
    { key: 'focal', label: '焦段', placeholder: '35mm', exif: 'focal', defaultOn: true },
    { key: 'aperture', label: '光圈', placeholder: 'f/1.8', exif: 'aperture', defaultOn: true },
    { key: 'shutter', label: '快门', placeholder: '1/250s', exif: 'shutter', defaultOn: true },
    { key: 'iso', label: 'ISO', placeholder: 'ISO 320', exif: 'iso', defaultOn: true },
    { key: 'ev', label: '曝光补偿', placeholder: '+0.3 EV', exif: 'ev', defaultOn: true },
    { key: 'lens', label: '镜头', placeholder: 'FE 35mm F1.8', exif: 'lens', defaultOn: false },
    { key: 'date', label: '拍摄日期', placeholder: '2026.11.08', exif: 'date', defaultOn: true }
  ];

  var INK_OPTIONS = [
    { id: 'auto', label: '自动', dot: 'linear-gradient(135deg, #1f1d1a 0 48%, #f3ecdf 52% 100%)' },
    { id: 'ink', label: '墨黑', dot: '#1f1d1a' },
    { id: 'cream', label: '纸白', dot: '#f6f0e4' },
    { id: 'orange', label: '强调色', dot: '#d9552a' }
  ];

  var FORMAT_OPTIONS = [
    { id: 'png', ext: 'PNG', name: 'PNG', note: '无损画质 · 圆角透明' },
    { id: 'jpeg', ext: 'JPG', name: 'JPG', note: '体积更小 · 方便分享' }
  ];

  var WM_DEMOS = {
    editorial: '<div class="wm-demo wm-demo-editorial"><span class="d-title">Canon EOS R5</span><span class="d-spec">50mm · f/1.8 · 1/250s · ISO 320</span></div>',
    minimal: '<div class="wm-demo wm-demo-minimal"><span class="d-title">X-T5</span><span class="d-slash">/</span><span class="d-spec">23mm · f/2 · 1/250s</span></div>',
    film: '<div class="wm-demo wm-demo-film"><span class="d-title">NIKON Z 8</span><span class="d-spec">35MM / F2.8 / 1/500S</span></div>',
    journal: '<div class="wm-demo wm-demo-journal"><span class="d-title">Leica Q3</span><span class="d-spec">28mm · f/2 · 1/250s · ISO 320</span></div>'
  };

  var state;
  var dom = {};
  var paramEls = {};
  var previewMeta = null;
  var currentTab = 'frame';
  var renderQueued = false;
  var saveTimer = 0;
  var toastTimer = 0;
  var dragState = null;
  var dragDepth = 0;
  var modalOpen = false;
  var lastFocus = null;
  var currentExport = null;
  var exportSeq = 0;
  var installPrompt = null;
  var presetFilter = 'all';

  /* ======================================================================
     状态与偏好
     ====================================================================== */

  function defaultParams() {
    var params = {};
    PARAM_DEFS.forEach(function (def) { params[def.key] = { on: false, value: '' }; });
    return params;
  }

  function clampNum(v, min, max) {
    return Math.min(max, Math.max(min, v));
  }

  function cloneDeco(deco) {
    if (!deco || typeof deco !== 'object') return null;
    try { return JSON.parse(JSON.stringify(deco)); } catch (err) { return null; }
  }

  function frameFromPreset(id) {
    var p = JY.PRESETS[id] || JY.PRESETS.classic;
    return {
      preset: p.id, paper: p.paper, margin: p.margin, top: p.top, bottom: p.bottom,
      radius: p.radius, grain: p.grain, typeScale: p.typeScale,
      accent: p.accent || JY.DEFAULT_ACCENT, deco: cloneDeco(p.deco)
    };
  }

  function freshState() {
    return {
      photo: null,
      view: { zoom: 1, panX: 0, panY: 0 },
      frame: frameFromPreset('classic'),
      crop: { ratio: 'original' },
      wm: {
        style: 'editorial', align: 'left', size: 1, ink: 'auto',
        titleFont: 'auto', specFont: 'auto',
        title: '', captionOn: false, caption: '', params: defaultParams()
      },
      dateStamp: { on: false, text: '' },
      exp: { bg: 'cream', format: 'png', longEdge: 3072 }
    };
  }

  function isHexColor(v) { return typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v); }
  function isNum(v) { return typeof v === 'number' && isFinite(v); }

  function readPrefs() {
    try {
      var raw = window.localStorage.getItem(PREF_KEY) || window.localStorage.getItem(LEGACY_PREF_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (err) {
      return null;
    }
  }

  function applyPrefs(s, prefs) {
    if (!prefs || typeof prefs !== 'object') return;

    if (prefs.frame && typeof prefs.frame === 'object') {
      var pf = prefs.frame;
      var base = JY.PRESETS[pf.preset];
      if (base) {
        s.frame = frameFromPreset(pf.preset);
      } else {
        s.frame.preset = 'custom';
        if (isHexColor(pf.paper)) s.frame.paper = pf.paper.toLowerCase();
        if (isNum(pf.margin)) s.frame.margin = clampNum(pf.margin, 0.03, 0.12);
        if (isNum(pf.top)) s.frame.top = clampNum(pf.top, 0.03, 0.12);
        else if (isNum(pf.margin)) s.frame.top = clampNum(pf.margin, 0.03, 0.12);
        if (isNum(pf.bottom)) s.frame.bottom = clampNum(pf.bottom, 0.12, 0.36);
        if (isNum(pf.radius)) s.frame.radius = clampNum(pf.radius, 0, 0.06);
        if (isNum(pf.grain)) s.frame.grain = clampNum(pf.grain, 0, 1);
        if (isNum(pf.typeScale)) s.frame.typeScale = clampNum(pf.typeScale, 0.6, 1.2);
        if (isHexColor(pf.accent)) s.frame.accent = pf.accent.toLowerCase();
        if (pf.deco && typeof pf.deco === 'object') s.frame.deco = cloneDeco(pf.deco);
      }
    }

    if (prefs.crop && typeof prefs.crop.ratio === 'string' && Object.prototype.hasOwnProperty.call(JY.RATIOS, prefs.crop.ratio)) {
      s.crop.ratio = prefs.crop.ratio;
    }

    if (prefs.wm && typeof prefs.wm === 'object') {
      var pw = prefs.wm;
      if (JY.WM_STYLES[pw.style]) s.wm.style = pw.style;
      if (pw.align === 'left' || pw.align === 'center' || pw.align === 'right') s.wm.align = pw.align;
      if (isNum(pw.size)) s.wm.size = Math.min(1.3, Math.max(0.8, pw.size));
      if (pw.ink === 'auto' || pw.ink === 'ink' || pw.ink === 'cream' || pw.ink === 'orange') s.wm.ink = pw.ink;
      if (typeof pw.titleFont === 'string' && (pw.titleFont === 'auto' || JY.FONTS[pw.titleFont])) s.wm.titleFont = pw.titleFont;
      if (typeof pw.specFont === 'string' && (pw.specFont === 'auto' || JY.FONTS[pw.specFont])) s.wm.specFont = pw.specFont;
    }

    if (prefs.exp && typeof prefs.exp === 'object') {
      var pe = prefs.exp;
      if (pe.bg && JY.BACKDROPS[pe.bg]) s.exp.bg = pe.bg;
      if (pe.format === 'png' || pe.format === 'jpeg') s.exp.format = pe.format;
      var okRes = JY.RES_OPTIONS.some(function (r) { return r.value === pe.longEdge; });
      if (okRes) s.exp.longEdge = pe.longEdge;
    }
  }

  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      try {
        var data = {
          frame: {
            preset: state.frame.preset, paper: state.frame.paper, margin: state.frame.margin,
            top: state.frame.top, bottom: state.frame.bottom, radius: state.frame.radius,
            grain: state.frame.grain, typeScale: state.frame.typeScale,
            accent: state.frame.accent, deco: state.frame.deco
          },
          crop: { ratio: state.crop.ratio },
          wm: {
            style: state.wm.style, align: state.wm.align, size: state.wm.size, ink: state.wm.ink,
            titleFont: state.wm.titleFont, specFont: state.wm.specFont
          },
          exp: { bg: state.exp.bg, format: state.exp.format, longEdge: state.exp.longEdge }
        };
        window.localStorage.setItem(PREF_KEY, JSON.stringify(data));
      } catch (err) { /* 无痕模式或存储空间不足时忽略 */ }
    }, 220);
  }

  /* ======================================================================
     小工具
     ====================================================================== */

  function formatBytes(n) {
    if (!n || !isFinite(n)) return '0 KB';
    if (n < 1024 * 1024) return Math.max(1, Math.round(n / 1024)) + ' KB';
    return (n / 1048576).toFixed(1) + ' MB';
  }

  function trimNum(v) {
    return String(Math.round(v * 10) / 10);
  }

  function formatInt(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  function toast(message, duration) {
    clearTimeout(toastTimer);
    dom.toast.textContent = message;
    dom.toast.classList.remove('is-error');
    dom.toast.classList.add('is-visible');
    toastTimer = setTimeout(function () {
      dom.toast.classList.remove('is-visible');
    }, duration || 2800);
  }

  function errorToast(message, duration) {
    clearTimeout(toastTimer);
    dom.toast.textContent = message;
    dom.toast.classList.add('is-error', 'is-visible');
    toastTimer = setTimeout(function () {
      dom.toast.classList.remove('is-visible', 'is-error');
    }, duration || 4200);
  }

  function isImageFile(file) {
    if (!file) return false;
    if (file.type && file.type.indexOf('image/') === 0) return true;
    return /\.(jpe?g|png|webp|heic|heif|avif|bmp|gif|tiff?)$/i.test(file.name || '');
  }

  /* ======================================================================
     动态界面构建
     ====================================================================== */

  function presetThumbStyle(p) {
    var m = (p.margin * 170).toFixed(1);
    var t = ((p.top != null ? p.top : p.margin) * 170).toFixed(1);
    var b = (p.bottom * 138).toFixed(1);
    var pr = Math.max(1, Math.round(p.radius * 120));
    var style = '--paper:' + p.paper + ';--m:' + m + '%;--t:' + t + '%;--b:' + b + '%;--pr:' + pr + 'px;--accent:' + (p.accent || JY.DEFAULT_ACCENT);
    var d = p.deco || {};
    if (d.band && d.band.color) {
      var bh = clampNum(d.band.height || 0.035, 0.004, 0.06) * 100 / 1.12;
      style += ';--band-c:' + d.band.color + ';--band-h:' + bh.toFixed(2) + '%';
    }
    return style;
  }

  function presetThumbAttrs(p) {
    var attrs = '';
    var d = p.deco || {};
    if (d.band && d.band.color) attrs += ' data-band="' + (d.band.side === 'top' ? 'top' : 'bottom') + '"';
    if (d.sprocket) attrs += ' data-deco="sprocket"';
    if (d.ring) attrs += ' data-ring="1"';
    if (d.keyline) attrs += ' data-keyline="1"';
    return attrs;
  }

  function renderPresetCards() {
    var ids = JY.PRESET_IDS.filter(function (id) {
      return presetFilter === 'all' || JY.PRESETS[id].group === presetFilter;
    });
    dom.presetGrid.innerHTML = ids.map(function (id) {
      var p = JY.PRESETS[id];
      return '<button class="preset-card" type="button" data-preset="' + id + '" aria-pressed="false" title="' + p.name + ' · ' + p.en + '">' +
        '<span class="p-thumb"' + presetThumbAttrs(p) + ' style="' + presetThumbStyle(p) + '"></span>' +
        '<span class="preset-name">' + p.name + '</span>' +
        '<span class="preset-en">' + p.en + '</span>' +
        '</button>';
    }).join('');
    updatePresetIndicator();
  }

  function buildPresetGrid() {
    dom.presetGroups.innerHTML = JY.PRESET_GROUPS.map(function (g) {
      return '<button class="group-chip' + (g.id === presetFilter ? ' is-active' : '') + '" type="button" data-group="' + g.id + '" aria-pressed="' + (g.id === presetFilter ? 'true' : 'false') + '">' + g.label + '</button>';
    }).join('');
    $$('.group-chip', dom.presetGroups).forEach(function (btn) {
      btn.addEventListener('click', function () {
        presetFilter = btn.getAttribute('data-group');
        $$('.group-chip', dom.presetGroups).forEach(function (b) {
          var active = b.getAttribute('data-group') === presetFilter;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
        renderPresetCards();
        dom.tabScroll.scrollTop = 0;
      });
    });
    dom.presetGrid.addEventListener('click', function (e) {
      var card = e.target && e.target.closest ? e.target.closest('.preset-card') : null;
      if (card) selectPreset(card.getAttribute('data-preset'));
    });
    renderPresetCards();
  }

  function buildFontRow(container, key) {
    container.innerHTML = JY.FONT_OPTIONS.map(function (f) {
      var style = f.id === 'auto' ? '' : " style='font-family:" + JY.FONTS[f.id] + "'";
      return '<button class="font-chip" type="button" data-font="' + f.id + '" aria-pressed="false"' + style + '>' +
        '<b>Aa</b><span>' + f.label + '</span></button>';
    }).join('');
    $$('.font-chip', container).forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.wm[key] = btn.getAttribute('data-font');
        syncWmUI();
        requestRender();
        scheduleSave();
      });
    });
  }

  function buildPaperSwatches() {
    dom.paperSwatches.innerHTML = JY.PAPER_PRESETS.map(function (p) {
      return '<button class="swatch" type="button" data-color="' + p.color + '" style="--sw:' + p.color + '" title="' + p.name + '" aria-label="' + p.name + '相纸" aria-pressed="false"></button>';
    }).join('') +
      '<label class="swatch-custom" id="swatchCustom" title="自定义相纸颜色">' +
        '<i aria-hidden="true"></i><span>自定义</span>' +
        '<input type="color" id="paperCustom" value="#f7f2e8" aria-label="自定义相纸颜色">' +
      '</label>';

    $$('.swatch', dom.paperSwatches).forEach(function (btn) {
      btn.addEventListener('click', function () { selectPaper(btn.getAttribute('data-color')); });
    });
    dom.swatchCustom = $('swatchCustom');
    dom.paperCustom = $('paperCustom');
    dom.paperCustom.addEventListener('input', function () {
      selectPaper(dom.paperCustom.value);
    });
  }

  function buildRatioChips() {
    dom.ratioChips.innerHTML = JY.RATIO_OPTIONS.map(function (o) {
      return '<button class="chip-btn" type="button" data-ratio="' + o.id + '" aria-pressed="false">' + o.label + '</button>';
    }).join('');
    $$('.chip-btn', dom.ratioChips).forEach(function (btn) {
      btn.addEventListener('click', function () { selectRatio(btn.getAttribute('data-ratio')); });
    });
  }

  function buildWmStyleGrid() {
    dom.wmStyleGrid.innerHTML = JY.WM_STYLE_IDS.map(function (id) {
      var s = JY.WM_STYLES[id];
      return '<button class="wm-style-card" type="button" data-style="' + id + '" aria-pressed="false">' +
        WM_DEMOS[id] +
        '<span class="wm-card-label"><b>' + s.name + '</b><span>' + s.en + '</span></span>' +
        '</button>';
    }).join('');
    $$('.wm-style-card', dom.wmStyleGrid).forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.wm.style = btn.getAttribute('data-style');
        syncWmUI();
        requestRender();
        scheduleSave();
      });
    });
  }

  function buildInkRow() {
    dom.inkRow.innerHTML = INK_OPTIONS.map(function (o) {
      return '<button class="ink-chip" type="button" data-ink="' + o.id + '" aria-pressed="false" title="' + o.label + '"><i style="--dot:' + o.dot + '" aria-hidden="true"></i><span>' + o.label + '</span></button>';
    }).join('');
    $$('.ink-chip', dom.inkRow).forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.wm.ink = btn.getAttribute('data-ink');
        syncWmUI();
        requestRender();
        scheduleSave();
      });
    });
  }

  function buildParamList() {
    dom.paramList.innerHTML = PARAM_DEFS.map(function (def) {
      return '<div class="param-row" data-key="' + def.key + '">' +
        '<button class="switch" type="button" role="switch" aria-checked="false" aria-label="显示' + def.label + '"><span></span></button>' +
        '<span class="param-label">' + def.label + '</span>' +
        '<input class="param-input" type="text" maxlength="52" placeholder="' + def.placeholder + '" autocomplete="off" spellcheck="false" aria-label="' + def.label + '数值">' +
        '</div>';
    }).join('');

    $$('.param-row', dom.paramList).forEach(function (row) {
      var key = row.getAttribute('data-key');
      var sw = row.querySelector('.switch');
      var input = row.querySelector('.param-input');
      paramEls[key] = { row: row, sw: sw, input: input };

      sw.addEventListener('click', function () {
        var item = state.wm.params[key];
        item.on = !item.on;
        syncParamRow(key);
        if (item.on && !String(item.value || '').trim()) {
          input.focus();
          input.classList.remove('is-flash');
          void input.offsetWidth;
          input.classList.add('is-flash');
        }
        requestRender();
        scheduleSave();
      });

      input.addEventListener('input', function () {
        var item = state.wm.params[key];
        item.value = input.value;
        if (input.value.trim() && !item.on) {
          item.on = true;
          syncParamRow(key);
        }
        requestRender();
      });
    });
  }

  function buildExportUI() {
    dom.bgGrid.innerHTML = JY.BG_IDS.map(function (id) {
      var b = JY.BACKDROPS[id];
      return '<button class="bg-card" type="button" data-bg="' + id + '" aria-pressed="false" title="' + b.note + '">' +
        '<span class="bg-swatch ' + id + '" aria-hidden="true"></span><span>' + b.label + '</span></button>';
    }).join('');
    $$('.bg-card', dom.bgGrid).forEach(function (btn) {
      btn.addEventListener('click', function () { selectBackdrop(btn.getAttribute('data-bg')); });
    });

    dom.formatGrid.innerHTML = FORMAT_OPTIONS.map(function (f) {
      return '<button class="format-card" type="button" data-format="' + f.id + '" aria-pressed="false">' +
        '<span class="format-ext" aria-hidden="true">' + f.ext + '</span>' +
        '<span><span class="format-name">' + f.name + '</span><span class="format-note">' + f.note + '</span></span>' +
        '</button>';
    }).join('');
    $$('.format-card', dom.formatGrid).forEach(function (btn) {
      btn.addEventListener('click', function () { selectFormat(btn.getAttribute('data-format')); });
    });

    dom.resGrid.innerHTML = JY.RES_OPTIONS.map(function (r) {
      return '<button class="res-card" type="button" data-res="' + r.value + '" aria-pressed="false"><b>' + r.label + '</b><span>' + r.note + '</span></button>';
    }).join('');
    $$('.res-card', dom.resGrid).forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.exp.longEdge = Number(btn.getAttribute('data-res'));
        syncExportUI();
        scheduleSave();
      });
    });
  }

  /* ======================================================================
     状态变更：相框 / 水印 / 导出
     ====================================================================== */

  function selectPreset(id) {
    if (!JY.PRESETS[id]) return;
    state.frame = frameFromPreset(id);
    syncFrameUI();
    updateExportInfo();
    requestRender();
    scheduleSave();
  }

  function selectPaper(color) {
    if (!isHexColor(color)) return;
    state.frame.paper = color.toLowerCase();
    state.frame.preset = 'custom';
    syncFrameUI();
    requestRender();
    scheduleSave();
  }

  function selectRatio(id) {
    if (!Object.prototype.hasOwnProperty.call(JY.RATIOS, id) || state.crop.ratio === id) return;
    state.crop.ratio = id;
    resetView(false);
    syncFrameUI();
    syncZoomUI();
    updateExportInfo();
    requestRender();
    scheduleSave();
  }

  function selectBackdrop(id) {
    if (!JY.BACKDROPS[id]) return;
    // 仅切换预览舞台的衬底，不影响导出成片（成片只含相框本体）
    state.exp.bg = id;
    syncExportUI();
    scheduleSave();
  }

  function selectFormat(format) {
    if (format !== 'png' && format !== 'jpeg') return;
    state.exp.format = format;
    syncExportUI();
    scheduleSave();
  }

  function selectAlign(align) {
    if (align !== 'left' && align !== 'center' && align !== 'right') return;
    state.wm.align = align;
    syncWmUI();
    requestRender();
    scheduleSave();
  }

  function syncFrameUI() {
    var f = state.frame;

    $$('.preset-card', dom.presetGrid).forEach(function (btn) {
      var active = btn.getAttribute('data-preset') === f.preset;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    dom.presetState.textContent = JY.PRESETS[f.preset] ? JY.PRESETS[f.preset].name : '自定义';

    var matched = null;
    JY.PAPER_PRESETS.forEach(function (p) {
      if (p.color.toLowerCase() === f.paper.toLowerCase()) matched = p;
    });
    $$('.swatch', dom.paperSwatches).forEach(function (btn) {
      var active = btn.getAttribute('data-color').toLowerCase() === f.paper.toLowerCase();
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    if (dom.paperCustom && dom.paperCustom.value.toLowerCase() !== f.paper.toLowerCase()) {
      dom.paperCustom.value = f.paper;
    }
    dom.swatchCustom.classList.toggle('is-active', !matched);
    dom.swatchCustom.style.setProperty('--custom-c', matched ? 'conic-gradient(#e2552b, #e8b34a, #5f8f7a, #4f7e97, #8a5a9e, #e2552b)' : f.paper);
    dom.paperName.textContent = matched ? matched.name : '自定义';

    $$('.chip-btn', dom.ratioChips).forEach(function (btn) {
      var active = btn.getAttribute('data-ratio') === state.crop.ratio;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    setRange(dom.marginRange, f.margin * 100, dom.marginVal, trimNum(f.margin * 100) + '%');
    setRange(dom.topRange, (f.top != null ? f.top : f.margin) * 100, dom.topVal, trimNum((f.top != null ? f.top : f.margin) * 100) + '%');
    setRange(dom.bottomRange, f.bottom * 100, dom.bottomVal, trimNum(f.bottom * 100) + '%');
    setRange(dom.radiusRange, f.radius * 100, dom.radiusVal, trimNum(f.radius * 100) + '%');
    setRange(dom.grainRange, f.grain * 100, dom.grainVal, String(Math.round(f.grain * 100)));
  }

  function updatePresetIndicator() {
    var f = state.frame;
    $$('.preset-card', dom.presetGrid).forEach(function (btn) {
      var active = btn.getAttribute('data-preset') === f.preset;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    dom.presetState.textContent = JY.PRESETS[f.preset] ? JY.PRESETS[f.preset].name : '自定义';
  }

  function syncParamRow(key) {
    var item = state.wm.params[key];
    var el = paramEls[key];
    if (!item || !el) return;
    el.row.classList.toggle('is-on', !!item.on);
    el.sw.setAttribute('aria-checked', item.on ? 'true' : 'false');
    if (el.input.value !== item.value) el.input.value = item.value;
  }

  function syncWmUI() {
    var wm = state.wm;

    $$('.wm-style-card', dom.wmStyleGrid).forEach(function (btn) {
      var active = btn.getAttribute('data-style') === wm.style;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    dom.wmTitle.value = wm.title || '';
    PARAM_DEFS.forEach(function (def) { syncParamRow(def.key); });

    dom.captionSwitch.setAttribute('aria-checked', wm.captionOn ? 'true' : 'false');
    dom.wmCaption.disabled = !wm.captionOn;
    dom.wmCaption.value = wm.caption || '';

    dom.dateStampSwitch.setAttribute('aria-checked', state.dateStamp.on ? 'true' : 'false');
    dom.dateStampText.disabled = !state.dateStamp.on;
    dom.dateStampText.value = state.dateStamp.text || '';

    $$('button', dom.alignSeg).forEach(function (btn) {
      var active = btn.getAttribute('data-align') === wm.align;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    $$('.ink-chip', dom.inkRow).forEach(function (btn) {
      var active = btn.getAttribute('data-ink') === wm.ink;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    setRange(dom.wmSize, wm.size * 100, dom.wmSizeVal, Math.round(wm.size * 100) + '%');

    var titleFont = wm.titleFont || 'auto';
    $$('.font-chip', dom.titleFontRow).forEach(function (btn) {
      var active = btn.getAttribute('data-font') === titleFont;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    var specFont = wm.specFont || 'auto';
    $$('.font-chip', dom.specFontRow).forEach(function (btn) {
      var active = btn.getAttribute('data-font') === specFont;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function applyStageBg() {
    dom.stage.setAttribute('data-bg', state.exp.bg);
  }

  function syncExportUI() {
    var exp = state.exp;

    $$('.bg-card', dom.bgGrid).forEach(function (btn) {
      var active = btn.getAttribute('data-bg') === exp.bg;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    $$('.format-card', dom.formatGrid).forEach(function (btn) {
      var active = btn.getAttribute('data-format') === exp.format;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    $$('.res-card', dom.resGrid).forEach(function (btn) {
      var active = Number(btn.getAttribute('data-res')) === exp.longEdge;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    applyStageBg();
    updateExportInfo();

    dom.exportBtn.classList.toggle('is-idle', !state.photo);
    dom.exportBtn.title = state.photo ? '导出高清成片（Ctrl / ⌘ + S）' : '先选择一张照片';
  }

  function updateExportInfo() {
    var exp = state.exp;
    var dims = JY.estimateDims(state, exp.longEdge, exp.format, exp.bg);
    var dimText = formatInt(dims.width) + ' × ' + formatInt(dims.height) + ' px';
    var resLabel = '3K';
    JY.RES_OPTIONS.forEach(function (r) { if (r.value === exp.longEdge) resLabel = r.label; });
    var formatLabel = exp.format === 'jpeg' ? 'JPG' : 'PNG';

    dom.exportDims.textContent = dimText;
    dom.sumDims.textContent = dimText;
    dom.sumFormat.textContent = exp.format === 'jpeg' ? 'JPG · 高质量' : 'PNG · 透明圆角';
    dom.resHint.textContent = '长边 ' + exp.longEdge + ' px';
    dom.exportBtnMeta.textContent = formatLabel + ' · ' + resLabel;
  }

  function setRange(input, value, output, text) {
    input.value = String(value);
    input.style.setProperty('--p', rangePercent(input) + '%');
    if (output) output.textContent = text;
  }

  function rangePercent(input) {
    var min = Number(input.min);
    var max = Number(input.max);
    var v = Number(input.value);
    if (!isFinite(min) || !isFinite(max) || max === min) return 0;
    return Math.max(0, Math.min(100, ((v - min) / (max - min)) * 100));
  }

  /* ======================================================================
     照片导入、EXIF 与视图
     ====================================================================== */

  function countExifFields(info) {
    var keys = ['cameraLine', 'focal', 'aperture', 'shutter', 'iso', 'ev', 'lens', 'date'];
    var n = 0;
    keys.forEach(function (k) { if (info && info[k]) n++; });
    return n;
  }

  function resetWatermarkForExif(info) {
    var wm = state.wm;
    wm.title = info.cameraLine || '';
    PARAM_DEFS.forEach(function (def) {
      var value = info[def.exif] || '';
      wm.params[def.key] = { on: !!value && def.defaultOn, value: value };
    });
    wm.captionOn = false;
    wm.caption = '';
    state.dateStamp = { on: false, text: info.dateShort || '' };
  }

  function updateExifNote(info, count, hasPhoto) {
    var el = dom.exifNote;
    if (!hasPhoto) {
      el.textContent = '上传照片后自动读取相机参数；没有 EXIF 也可以直接手动填写。';
      el.classList.remove('is-ok');
      return;
    }
    if (count > 0) {
      var tip = info && info.cameraLine
        ? '已识别机型 ' + info.cameraLine + '，共读取 ' + count + ' 项信息，下面每一项都可以继续修改。'
        : '已从 EXIF 读取 ' + count + ' 项信息，下面每一项都可以继续修改。';
      el.textContent = tip;
      el.classList.add('is-ok');
    } else {
      el.textContent = '未在这张照片里找到 EXIF，可在下面手动填写机型与参数。';
      el.classList.remove('is-ok');
    }
  }

  function resetView(shouldRender) {
    state.view.zoom = 1;
    state.view.panX = 0;
    state.view.panY = 0;
    if (shouldRender) {
      syncZoomUI();
      requestRender();
    }
  }

  function syncZoomUI() {
    if (!dom.zoomRange) return;
    var v = Math.round(state.view.zoom * 100);
    setRange(dom.zoomRange, Math.max(100, Math.min(250, v)), dom.zoomVal, v + '%');
    var changed = state.view.zoom > 1.001 || Math.abs(state.view.panX) > 0.001 || Math.abs(state.view.panY) > 0.001;
    dom.zoomReset.disabled = !changed;

    var pannable = isPannable();
    dom.canvas.classList.toggle('is-pannable', pannable);
    dom.stageHintText.textContent = pannable ? '拖动照片调整构图 · 双击回正' : '放大或裁剪后可拖动照片调整构图';
  }

  function isPannable() {
    if (!state.photo) return false;
    if (state.view.zoom > 1.001) return true;
    var imgAspect = state.photo.width / state.photo.height;
    var apAspect = JY.getApertureAspect(state);
    return Math.abs(imgAspect - apAspect) > 0.008;
  }

  function renderPhotoStrip() {
    var p = state.photo;
    if (!p) {
      dom.photoStrip.hidden = true;
      return;
    }
    dom.photoStrip.hidden = false;
    dom.stripThumb.src = p.url;
    dom.stripName.textContent = p.name;
    dom.stripMeta.textContent = p.origW + ' × ' + p.origH + ' · ' + formatBytes(p.size);
    if (p.exifCount > 0) {
      dom.stripExif.textContent = 'EXIF ' + p.exifCount;
      dom.stripExif.classList.remove('is-none');
    } else {
      dom.stripExif.textContent = '无 EXIF';
      dom.stripExif.classList.add('is-none');
    }
  }

  function showPhotoUI() {
    dom.emptyState.hidden = true;
    dom.canvasShell.hidden = false;
    dom.zoomBar.hidden = false;
    dom.stageHint.hidden = false;
    dom.changeBtn.hidden = false;
    renderPhotoStrip();
  }

  function setLoading(on) {
    dom.stageLoading.hidden = !on;
  }

  function loadImageElement(url) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { reject(new Error('图片解码失败')); };
      img.src = url;
    });
  }

  function decodeImage(file) {
    var attempts = [];
    if (typeof window.createImageBitmap === 'function') {
      attempts.push(function () { return window.createImageBitmap(file, { imageOrientation: 'from-image' }); });
      attempts.push(function () { return window.createImageBitmap(file); });
    }

    function tryNext(i) {
      if (i >= attempts.length) {
        var u = URL.createObjectURL(file);
        return loadImageElement(u).then(function (el) {
          URL.revokeObjectURL(u);
          return el;
        }, function (err) {
          URL.revokeObjectURL(u);
          throw err;
        });
      }
      return attempts[i]().catch(function () { return tryNext(i + 1); });
    }

    return tryNext(0).then(function (img) {
      var w = img.width || img.naturalWidth;
      var h = img.height || img.naturalHeight;
      if (!w || !h) throw new Error('无法读取图片尺寸');
      var origW = w;
      var origH = h;
      var MAX = 6000;
      if (Math.max(w, h) > MAX) {
        var ratio = MAX / Math.max(w, h);
        var cw = Math.round(w * ratio);
        var ch = Math.round(h * ratio);
        var c = document.createElement('canvas');
        c.width = cw;
        c.height = ch;
        var cx = c.getContext('2d');
        cx.imageSmoothingEnabled = true;
        cx.imageSmoothingQuality = 'high';
        cx.drawImage(img, 0, 0, cw, ch);
        if (typeof img.close === 'function') img.close();
        img = c;
        w = cw;
        h = ch;
      }
      return { img: img, w: w, h: h, origW: origW, origH: origH };
    });
  }

  function loadPhotoFromFile(file, opts) {
    opts = opts || {};
    if (!file) return Promise.resolve();
    if (!isImageFile(file)) {
      errorToast('请选择图片文件（JPG、PNG、WEBP 或 HEIC）');
      return Promise.resolve();
    }

    var firstLoad = !state.photo;
    setLoading(true);

    return Promise.resolve().then(function () {
      return file.arrayBuffer().then(function (buffer) {
        return { tags: null, buffer: buffer };
      }, function () {
        return { tags: null, buffer: null };
      });
    }).then(function (res) {
      var parsed = { tags: {}, count: 0, raw: {} };
      if (res.buffer) {
        var ex = JY.parseExif(res.buffer);
        parsed = ex;
      }
      return decodeImage(file).then(function (dec) {
        return { parsed: parsed, dec: dec };
      });
    }).then(function (result) {
      var dec = result.dec;
      if (state.photo && state.photo.url) {
        try { URL.revokeObjectURL(state.photo.url); } catch (err) { /* ignore */ }
      }
      var url = URL.createObjectURL(file);
      state.photo = {
        img: dec.img, width: dec.w, height: dec.h,
        origW: dec.origW, origH: dec.origH,
        name: opts.name || file.name || '未命名照片',
        size: file.size || 0, url: url, exifCount: 0
      };

      resetView(false);
      var info = JY.formatExif(result.parsed.tags);
      var count = countExifFields(info);
      state.photo.exifCount = count;
      resetWatermarkForExif(info);

      showPhotoUI();
      syncZoomUI();
      syncWmUI();
      syncExportUI();
      syncFrameUI();
      updateExifNote(info, count, true);
      requestRender();

      if (firstLoad && !opts.keepTab) activateTab('frame');

      if (!opts.silent) {
        if (count > 0) toast('照片已就位，已读取 ' + count + ' 项拍摄参数');
        else toast('照片已就位，未检测到 EXIF，可手动填写水印');
      }
    }).catch(function (err) {
      if (window.console && console.warn) console.warn('[LINKS] 照片读取失败：', err);
      errorToast('无法读取这张照片，可能是当前浏览器不支持的格式（如 HEIC）。请转为 JPG 或 PNG 后再试。', 4800);
    }).then(function () {
      setLoading(false);
    });
  }

  function loadSample(id) {
    var entry = window.JY_SAMPLES && window.JY_SAMPLES[id];
    if (!entry || !entry.data) {
      errorToast('示例照片暂时不可用，直接选择本地照片即可。');
      return Promise.resolve();
    }
    try {
      var bin = window.atob(entry.data);
      var bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      var file = new File([bytes], entry.name || (id + '-demo.jpg'), { type: 'image/jpeg' });
      return loadPhotoFromFile(file, { silent: false });
    } catch (err) {
      if (window.console && console.warn) console.warn('[LINKS] 示例载入失败：', err);
      errorToast('示例照片载入失败，直接选择本地照片即可。');
      return Promise.resolve();
    }
  }

  /* ======================================================================
     预览渲染
     ====================================================================== */

  function requestRender() {
    if (renderQueued) return;
    renderQueued = true;
    window.requestAnimationFrame(function () {
      renderQueued = false;
      renderPreview();
    });
  }

  function renderPreview() {
    if (!state.photo) return;
    var rect = dom.stageCenter.getBoundingClientRect();
    var availW = rect.width - 8;
    var availH = rect.height - 8;
    if (availW < 40 || availH < 40) return;

    var hr = JY.getHeightRatio(state);
    dom.app.classList.toggle('is-portrait', hr >= 1.22);
    var wcss = Math.min(availW, availH / hr);
    var hcss = wcss * hr;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var wpx = Math.max(1, Math.round(wcss * dpr));
    var hpx = Math.max(1, Math.round(hcss * dpr));

    var canvas = dom.canvas;
    if (canvas.width !== wpx || canvas.height !== hpx) {
      canvas.width = wpx;
      canvas.height = hpx;
    }
    canvas.style.width = wcss + 'px';
    canvas.style.height = hcss + 'px';

    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, wpx, hpx);
    try {
      JY.drawFrame(ctx, state, wpx);
      previewMeta = { wcss: wcss, hcss: hcss, wpx: wpx, hpx: hpx };
    } catch (err) {
      if (window.console && console.warn) console.warn('[LINKS] 预览绘制失败：', err);
    }
  }

  function setZoom(z) {
    z = Math.max(1, Math.min(2.5, Math.round(z * 100) / 100));
    state.view.zoom = z;
    if (z <= 1.001) {
      state.view.zoom = 1;
      state.view.panX = 0;
      state.view.panY = 0;
    }
    syncZoomUI();
    requestRender();
  }

  /* ======================================================================
     拖拽构图 / 缩放
     ====================================================================== */

  function onCanvasPointerDown(e) {
    if (!state.photo || !isPannable()) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    dragState = {
      id: e.pointerId, x: e.clientX, y: e.clientY,
      panX: state.view.panX, panY: state.view.panY
    };
    try { dom.canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    dom.canvas.classList.add('is-dragging');
  }

  function onCanvasPointerMove(e) {
    if (!dragState || e.pointerId !== dragState.id || !previewMeta) return;
    e.preventDefault();
    var g = JY.getGeometry(state, previewMeta.wcss);
    var p = state.photo;
    var base = Math.max(g.aw / p.width, g.ah / p.height);
    var dw = p.width * base * state.view.zoom;
    var dh = p.height * base * state.view.zoom;
    var overX = Math.max(0, dw - g.aw);
    var overY = Math.max(0, dh - g.ah);
    var dx = e.clientX - dragState.x;
    var dy = e.clientY - dragState.y;
    var nx = overX > 0.5 ? dragState.panX - dx / (overX / 2) : 0;
    var ny = overY > 0.5 ? dragState.panY - dy / (overY / 2) : 0;
    state.view.panX = Math.max(-1, Math.min(1, nx));
    state.view.panY = Math.max(-1, Math.min(1, ny));
    dom.zoomReset.disabled = false;
    requestRender();
  }

  function endCanvasDrag(e) {
    if (!dragState) return;
    if (e && e.pointerId !== undefined && e.pointerId !== dragState.id) return;
    dragState = null;
    dom.canvas.classList.remove('is-dragging');
    syncZoomUI();
  }

  /* ======================================================================
     导出与弹窗
     ====================================================================== */

  function openModal() {
    if (modalOpen) return;
    modalOpen = true;
    lastFocus = document.activeElement;
    dom.exportModal.hidden = false;
    document.body.classList.add('modal-open');
  }

  function closeModal() {
    if (!modalOpen) return;
    modalOpen = false;
    exportSeq++;
    dom.exportModal.hidden = true;
    document.body.classList.remove('modal-open');
    if (lastFocus && typeof lastFocus.focus === 'function') {
      try { lastFocus.focus(); } catch (err) { /* ignore */ }
    }
  }

  function setModalLoading() {
    dom.exportImg.hidden = true;
    dom.exportImg.removeAttribute('src');
    dom.modalLoading.hidden = false;
    dom.downloadBtn.disabled = true;
    dom.downloadBtnLabel.textContent = '保存图片';
    dom.modalTip.textContent = TIP_WEB;
    dom.shareBtn.hidden = true;
    dom.modalInfo.textContent = '正在生成高清成片…';
    dom.modalPreview.setAttribute('data-bg', 'transparent');
    dom.modalTitle.textContent = '正在冲洗照片';
  }

  function buildFilename(format) {
    var d = new Date();
    function pad(n) { return ('0' + n).slice(-2); }
    var stamp = '' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' + pad(d.getHours()) + pad(d.getMinutes());
    var style = state.frame.preset && state.frame.preset !== 'custom' ? state.frame.preset : 'custom';
    return 'links-' + style + '-' + stamp + '.' + (format === 'jpeg' ? 'jpg' : 'png');
  }

  function makeShareFile() {
    if (!currentExport) return null;
    try {
      return new File([currentExport.blob], currentExport.filename, { type: currentExport.blob.type });
    } catch (err) {
      return null;
    }
  }

  function canShareCurrent() {
    if (!currentExport || !navigator.canShare) return false;
    var file = makeShareFile();
    if (!file) return false;
    try { return navigator.canShare({ files: [file] }); } catch (err) { return false; }
  }

  var TIP_WEB = '所有处理都在本机完成。手机上也可以长按图片保存到相册。';
  var TIP_NATIVE = '点「保存到相册」后选择「存储图像」即可写入相册，也可以发送给其他 App。';

  /** 仅在 Capacitor 原生容器里返回桥对象；普通浏览器返回 null。 */
  function getNativeBridge() {
    var b = window.JYNative;
    try {
      return b && typeof b.isNative === 'function' && b.isNative() && typeof b.saveAndShare === 'function' ? b : null;
    } catch (err) {
      return null;
    }
  }

  function blobToBase64(blob) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () {
        var result = String(reader.result || '');
        var comma = result.indexOf(',');
        resolve(comma >= 0 ? result.slice(comma + 1) : result);
      };
      reader.onerror = function () { reject(reader.error || new Error('读取成片失败')); };
      reader.readAsDataURL(blob);
    });
  }

  function openExport() {
    if (!state.photo) {
      dom.emptyState.classList.remove('is-nudged');
      void dom.emptyState.offsetWidth;
      dom.emptyState.classList.add('is-nudged');
      toast('先选一张照片，再开始冲洗');
      return;
    }
    if (modalOpen) return;

    var seq = ++exportSeq;
    openModal();
    setModalLoading();
    dom.modalClose.focus({ preventScroll: true });

    var run = function () {
      var exp = { longEdge: state.exp.longEdge, format: state.exp.format, bg: state.exp.bg };
      Promise.resolve().then(function () {
        if (seq !== exportSeq) return null;
        return JY.exportFrame(state, exp.longEdge, exp.format, exp.bg);
      }).then(function (result) {
        if (!result || seq !== exportSeq) return;
        if (currentExport && currentExport.url) {
          try { URL.revokeObjectURL(currentExport.url); } catch (err) { /* ignore */ }
        }
        var url = URL.createObjectURL(result.blob);
        var filename = buildFilename(result.format);
        currentExport = {
          blob: result.blob, url: url, filename: filename,
          width: result.width, height: result.height,
          format: result.format, bg: result.bg
        };
        dom.modalPreview.setAttribute('data-bg', result.bg);
        dom.exportImg.src = url;
        dom.exportImg.hidden = false;
        dom.modalLoading.hidden = true;
        dom.modalTitle.textContent = '照片冲洗完成';
        dom.modalInfo.textContent = formatInt(result.width) + ' × ' + formatInt(result.height) + ' px  ·  ' +
          formatBytes(result.blob.size) + '  ·  ' + (result.format === 'jpeg' ? 'JPG' : 'PNG');
        var nativeBridge = getNativeBridge();
        dom.downloadBtn.disabled = false;
        dom.downloadBtnLabel.textContent = nativeBridge ? '保存到相册' : '保存图片';
        dom.modalTip.textContent = nativeBridge ? TIP_NATIVE : TIP_WEB;
        dom.shareBtn.hidden = nativeBridge ? true : !canShareCurrent();
      }).catch(function (err) {
        if (seq !== exportSeq) return;
        if (window.console && console.warn) console.warn('[LINKS] 导出失败：', err);
        closeModal();
        errorToast('导出没有成功，请尝试降低清晰度或更换一张照片。', 4200);
      });
    };

    // 先让加载动画上屏，再开始重计算
    window.requestAnimationFrame(function () {
      setTimeout(run, 50);
    });
  }

  var nativeSaving = false;

  /** iOS / Android 原生容器：写入缓存后调起系统分享面板，用户选「存储图像」即可进相册。 */
  function saveCurrentNative(bridge) {
    if (!currentExport || nativeSaving) return;
    nativeSaving = true;
    var exp = currentExport;
    dom.downloadBtn.disabled = true;
    dom.downloadBtnLabel.textContent = '正在准备…';
    blobToBase64(exp.blob).then(function (base64) {
      return bridge.saveAndShare({ filename: exp.filename, base64: base64, title: 'LINKS · 拍立得' });
    }).then(function (res) {
      dom.downloadBtnLabel.textContent = '保存到相册';
      if (res && res.cancelled) toast('已取消，成片还在');
    }).catch(function (err) {
      if (window.console && console.warn) console.warn('[LINKS] 保存到相册失败：', err);
      dom.downloadBtnLabel.textContent = '保存到相册';
      errorToast('没有保存成功，请再试一次，或改用 2K 清晰度。', 3800);
    }).then(function () {
      nativeSaving = false;
      dom.downloadBtn.disabled = false;
    });
  }

  function downloadCurrent() {
    if (!currentExport) return;
    var bridge = getNativeBridge();
    if (bridge) { saveCurrentNative(bridge); return; }
    var a = document.createElement('a');
    a.href = currentExport.url;
    a.download = currentExport.filename;
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { a.remove(); }, 200);
    toast('已开始保存，若未自动下载请长按图片保存');
  }

  function shareCurrent() {
    if (!currentExport) return;
    var bridge = getNativeBridge();
    if (bridge) { saveCurrentNative(bridge); return; }
    var file = makeShareFile();
    if (!file || !navigator.canShare || !canShareCurrent()) {
      toast('当前浏览器不支持分享文件，请先保存图片');
      return;
    }
    var payload = { files: [file], title: 'LINKS · 拍立得', text: '用 LINKS 冲洗的拍立得照片' };
    navigator.share(payload).catch(function (err) {
      if (err && err.name === 'AbortError') return;
      toast('分享没有完成，可以先保存图片再发送');
    });
  }

  /* ======================================================================
     标签页
     ====================================================================== */

  function activateTab(name) {
    if (['frame', 'watermark', 'export'].indexOf(name) === -1) return;
    currentTab = name;
    $$('.tab', dom.tabs).forEach(function (btn) {
      var active = btn.getAttribute('data-tab') === name;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
      btn.tabIndex = active ? 0 : -1;
    });
    $$('.tab-panel', dom.tabScroll).forEach(function (panel) {
      panel.classList.toggle('is-active', panel.getAttribute('data-panel') === name);
    });
    dom.tabScroll.scrollTop = 0;
  }

  /* ======================================================================
     拖拽 / 粘贴
     ====================================================================== */

  function hasFileDrag(e) {
    var dt = e.dataTransfer;
    if (!dt || !dt.types) return false;
    for (var i = 0; i < dt.types.length; i++) {
      if (dt.types[i] === 'Files') return true;
    }
    return false;
  }

  function showDropVeil() {
    dragDepth = 1;
    dom.dropVeil.classList.add('is-visible');
    dom.dropVeil.setAttribute('aria-hidden', 'false');
  }

  function hideDropVeil() {
    dragDepth = 0;
    dom.dropVeil.classList.remove('is-visible');
    dom.dropVeil.setAttribute('aria-hidden', 'true');
  }

  function handleDroppedFiles(files) {
    if (!files || !files.length) return;
    var chosen = null;
    for (var i = 0; i < files.length; i++) {
      if (isImageFile(files[i])) { chosen = files[i]; break; }
    }
    if (!chosen) {
      errorToast('请拖入图片文件（JPG、PNG、WEBP 或 HEIC）');
      return;
    }
    loadPhotoFromFile(chosen);
  }

  /* ======================================================================
     移动端底部面板：拖动收起 / 展开（上方预览随面板高度实时放大缩小）
     ====================================================================== */

  var SHEET_MQ = '(max-width: 900px) and (min-height: 541px)';
  var SHEET_PEEK = 54;
  var sheetDrag = null;
  var sheetCollapsed = false;
  var sheetAnimatingTimer = 0;
  var safeBottomProbe = null;

  function isSheetLayout() {
    return !!(window.matchMedia && window.matchMedia(SHEET_MQ).matches);
  }

  function safeBottomInset() {
    if (!safeBottomProbe) {
      safeBottomProbe = document.createElement('div');
      safeBottomProbe.setAttribute('aria-hidden', 'true');
      safeBottomProbe.style.cssText = 'position:fixed;left:0;bottom:0;width:1px;height:0;padding-bottom:env(safe-area-inset-bottom);visibility:hidden;pointer-events:none;';
      document.body.appendChild(safeBottomProbe);
    }
    var v = parseFloat(window.getComputedStyle(safeBottomProbe).paddingBottom);
    return isFinite(v) ? v : 0;
  }

  function sheetBounds() {
    var H = dom.app.clientHeight || window.innerHeight || 0;
    var peek = SHEET_PEEK + safeBottomInset();
    var base = H * (dom.app.classList.contains('is-portrait') ? 0.55 : 0.48);
    base = Math.min(540, Math.max(326, base));
    var max = Math.max(base, H - peek);
    var min = Math.min(base, Math.max(220, H * 0.30));
    return { H: H, peek: peek, base: base, max: max, min: min };
  }

  function sheetFade(stageH, b) {
    var visible = b.H - stageH;
    var full = b.peek + 150;
    if (full <= b.peek) return 1;
    var f = (visible - b.peek) / (full - b.peek);
    return Math.max(0, Math.min(1, f));
  }

  function setSheetCollapsed(collapse, animate) {
    if (!isSheetLayout()) return;
    sheetCollapsed = !!collapse;
    clearTimeout(sheetAnimatingTimer);
    dom.app.classList.remove('is-sheet-dragging', 'is-sheet-compact');
    if (animate) {
      dom.app.classList.add('is-sheet-animating');
      sheetAnimatingTimer = setTimeout(function () {
        dom.app.classList.remove('is-sheet-animating');
      }, 340);
    }
    dom.stage.style.height = '';
    dom.app.classList.toggle('is-sheet-collapsed', sheetCollapsed);
    dom.app.classList.toggle('is-sheet-compact', sheetCollapsed);
    dom.panel.style.setProperty('--sheet-fade', sheetCollapsed ? '0' : '1');
    if (dom.sheetHandle) dom.sheetHandle.setAttribute('aria-valuenow', sheetCollapsed ? '100' : '0');
  }

  function syncSheetLayout() {
    if (!isSheetLayout()) {
      sheetDrag = null;
      sheetCollapsed = false;
      dom.app.classList.remove('is-sheet-collapsed', 'is-sheet-dragging', 'is-sheet-animating', 'is-sheet-compact');
      dom.stage.style.height = '';
      dom.panel.style.removeProperty('--sheet-fade');
      if (dom.sheetHandle) dom.sheetHandle.setAttribute('aria-valuenow', '0');
      return;
    }
    if (sheetCollapsed) {
      dom.app.classList.add('is-sheet-collapsed', 'is-sheet-compact');
      dom.panel.style.setProperty('--sheet-fade', '0');
    }
  }

  function startSheetPointer(e, source) {
    if (!isSheetLayout() || modalOpen) return false;
    if (e.pointerType === 'mouse' && e.button !== 0) return false;
    sheetDrag = {
      id: e.pointerId, source: source,
      startX: e.clientX, startY: e.clientY,
      startH: dom.stage.getBoundingClientRect().height,
      bounds: sheetBounds(),
      dragging: false, lastH: null
    };
    return true;
  }

  function onSheetHandleDown(e) {
    if (!startSheetPointer(e, 'handle')) return;
    e.preventDefault();
    try { dom.sheetHandle.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  }

  function onSheetTabsDown(e) {
    if (e.target && e.target.closest && e.target.closest('input, textarea, select')) return;
    startSheetPointer(e, 'tabs');
  }

  function onSheetPointerMove(e) {
    var d = sheetDrag;
    if (!d || e.pointerId !== d.id) return;
    var dy = e.clientY - d.startY;
    var dx = e.clientX - d.startX;
    if (!d.dragging) {
      if (Math.abs(dy) < 7) return;
      if (d.source === 'tabs' && Math.abs(dx) > Math.abs(dy) * 1.2) { sheetDrag = null; return; }
      d.dragging = true;
      dom.app.classList.add('is-sheet-dragging');
      if (d.source === 'tabs') {
        try { dom.tabs.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      }
    }
    if (e.cancelable) e.preventDefault();
    var b = d.bounds;
    var h = Math.max(b.min, Math.min(b.max, d.startH + dy));
    d.lastH = h;
    dom.stage.style.height = h + 'px';
    var f = sheetFade(h, b);
    dom.panel.style.setProperty('--sheet-fade', f.toFixed(3));
    dom.app.classList.toggle('is-sheet-compact', f < 0.12);
  }

  function onSheetPointerUp(e) {
    var d = sheetDrag;
    if (!d || (e && e.pointerId !== undefined && e.pointerId !== d.id)) return;
    sheetDrag = null;
    dom.app.classList.remove('is-sheet-dragging');
    if (!d.dragging) {
      if (d.source === 'handle' && e && e.type === 'pointerup') {
        setSheetCollapsed(!sheetCollapsed, true);
      }
      return;
    }
    if (d.source === 'tabs') {
      var swallow = function (ev) { ev.preventDefault(); ev.stopPropagation(); };
      dom.tabs.addEventListener('click', swallow, true);
      setTimeout(function () { dom.tabs.removeEventListener('click', swallow, true); }, 60);
    }
    var b = d.bounds;
    var h = d.lastH === null ? d.startH : d.lastH;
    var mid = b.base + (b.max - b.base) * 0.42;
    setSheetCollapsed(h > mid, true);
  }

  /* ======================================================================
     事件绑定
     ====================================================================== */

  function cacheDom() {
    dom.app = $('app');
    dom.panel = $('panel');
    dom.sheetHandle = $('sheetHandle');
    dom.stage = $('stage');
    dom.installBtn = $('installBtn');
    dom.stageCenter = $('stageCenter');
    dom.emptyState = $('emptyState');
    dom.canvasShell = $('canvasShell');
    dom.canvas = $('previewCanvas');
    dom.stageLoading = $('stageLoading');
    dom.stageHint = $('stageHint');
    dom.stageHintText = $('stageHintText');
    dom.zoomBar = $('zoomBar');
    dom.zoomRange = $('zoomRange');
    dom.zoomVal = $('zoomVal');
    dom.zoomOut = $('zoomOut');
    dom.zoomIn = $('zoomIn');
    dom.zoomReset = $('zoomReset');
    dom.changeBtn = $('changeBtn');
    dom.fileInput = $('fileInput');
    dom.pickBtn = $('pickBtn');

    dom.photoStrip = $('photoStrip');
    dom.stripThumb = $('stripThumb');
    dom.stripName = $('stripName');
    dom.stripExif = $('stripExif');
    dom.stripMeta = $('stripMeta');
    dom.stripChange = $('stripChange');

    dom.tabs = document.querySelector('.tabs');
    dom.tabScroll = $('tabScroll');

    dom.presetGroups = $('presetGroups');
    dom.presetGrid = $('presetGrid');
    dom.presetState = $('presetState');
    dom.paperSwatches = $('paperSwatches');
    dom.paperName = $('paperName');
    dom.ratioChips = $('ratioChips');
    dom.marginRange = $('marginRange');
    dom.marginVal = $('marginVal');
    dom.topRange = $('topRange');
    dom.topVal = $('topVal');
    dom.bottomRange = $('bottomRange');
    dom.bottomVal = $('bottomVal');
    dom.radiusRange = $('radiusRange');
    dom.radiusVal = $('radiusVal');
    dom.grainRange = $('grainRange');
    dom.grainVal = $('grainVal');

    dom.wmStyleGrid = $('wmStyleGrid');
    dom.wmTitle = $('wmTitle');
    dom.titleFontRow = $('titleFontRow');
    dom.specFontRow = $('specFontRow');
    dom.exifNote = $('exifNote');
    dom.paramList = $('paramList');
    dom.captionSwitch = $('captionSwitch');
    dom.wmCaption = $('wmCaption');
    dom.dateStampSwitch = $('dateStampSwitch');
    dom.dateStampText = $('dateStampText');
    dom.alignSeg = $('alignSeg');
    dom.inkRow = $('inkRow');
    dom.wmSize = $('wmSize');
    dom.wmSizeVal = $('wmSizeVal');

    dom.bgGrid = $('bgGrid');
    dom.formatGrid = $('formatGrid');
    dom.resGrid = $('resGrid');
    dom.exportDims = $('exportDims');
    dom.sumDims = $('sumDims');
    dom.sumFormat = $('sumFormat');
    dom.resHint = $('resHint');
    dom.exportBtn = $('exportBtn');
    dom.exportBtnMeta = $('exportBtnMeta');

    dom.exportModal = $('exportModal');
    dom.modalPreview = $('modalPreview');
    dom.exportImg = $('exportImg');
    dom.modalLoading = $('modalLoading');
    dom.modalInfo = $('modalInfo');
    dom.modalTitle = $('modalTitle');
    dom.modalClose = $('modalClose');
    dom.downloadBtn = $('downloadBtn');
    dom.downloadBtnLabel = $('downloadBtnLabel');
    dom.modalTip = $('modalTip');
    dom.shareBtn = $('shareBtn');

    dom.dropVeil = $('dropVeil');
    dom.toast = $('toast');
  }

  function init() {
    cacheDom();
    state = freshState();
    applyPrefs(state, readPrefs());

    buildPresetGrid();
    buildPaperSwatches();
    buildRatioChips();
    buildWmStyleGrid();
    buildFontRow(dom.titleFontRow, 'titleFont');
    buildFontRow(dom.specFontRow, 'specFont');
    buildInkRow();
    buildParamList();
    buildExportUI();

    bindEvents();

    syncFrameUI();
    syncWmUI();
    syncExportUI();
    syncZoomUI();
    updateExifNote(null, 0, false);
    renderPhotoStrip();
    dom.photoStrip.hidden = true;
    dom.tabScroll.scrollTop = 0;

    registerServiceWorker();
  }

  function bindFrameSlider(input, key, scale, format) {
    input.addEventListener('input', function () {
      var v = parseFloat(input.value);
      if (!isFinite(v)) return;
      var oldVal = state.frame[key];
      state.frame[key] = v * scale;
      if (key === 'margin') {
        var curTop = state.frame.top != null ? state.frame.top : oldVal;
        if (Math.abs(curTop - oldVal) < 0.0002) {
          state.frame.top = state.frame.margin;
          if (dom.topRange) setRange(dom.topRange, state.frame.top * 100, dom.topVal, trimNum(state.frame.top * 100) + '%');
        }
      }
      state.frame.preset = 'custom';
      input.style.setProperty('--p', rangePercent(input) + '%');
      format(v);
      updatePresetIndicator();
      updateExportInfo();
      requestRender();
      scheduleSave();
    });
  }

  function bindEvents() {
    /* PWA 安装 */
    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      installPrompt = e;
      if (dom.installBtn) dom.installBtn.hidden = false;
    });
    if (dom.installBtn) {
      dom.installBtn.addEventListener('click', function () {
        if (!installPrompt) { dom.installBtn.hidden = true; return; }
        var promptEvent = installPrompt;
        installPrompt = null;
        dom.installBtn.hidden = true;
        promptEvent.prompt();
        if (promptEvent.userChoice && promptEvent.userChoice.then) {
          promptEvent.userChoice.then(function (choice) {
            if (choice && choice.outcome === 'accepted') toast('LINKS 已安装，可以从桌面直接打开');
          }).catch(function () { /* ignore */ });
        }
      });
    }
    window.addEventListener('appinstalled', function () {
      installPrompt = null;
      if (dom.installBtn) dom.installBtn.hidden = true;
      toast('LINKS 已安装到桌面');
    });

    /* 固定页面缩放：App 内禁止双指 / 双击放大页面（画布双击回正不受影响） */
    document.addEventListener('gesturestart', function (e) { e.preventDefault(); }, { passive: false });
    document.addEventListener('gesturechange', function (e) { e.preventDefault(); }, { passive: false });
    document.addEventListener('gestureend', function (e) { e.preventDefault(); }, { passive: false });

    if (dom.sheetHandle) {
      dom.sheetHandle.addEventListener('pointerdown', onSheetHandleDown);
      dom.sheetHandle.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSheetCollapsed(!sheetCollapsed, true); }
        else if (e.key === 'ArrowDown') { e.preventDefault(); setSheetCollapsed(true, true); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); setSheetCollapsed(false, true); }
      });
    }
    dom.tabs.addEventListener('pointerdown', onSheetTabsDown);
    window.addEventListener('pointermove', onSheetPointerMove, { passive: false });
    window.addEventListener('pointerup', onSheetPointerUp);
    window.addEventListener('pointercancel', onSheetPointerUp);

    /* 选择照片 */
    dom.pickBtn.addEventListener('click', function () { dom.fileInput.click(); });
    dom.changeBtn.addEventListener('click', function () { dom.fileInput.click(); });
    dom.stripChange.addEventListener('click', function () { dom.fileInput.click(); });
    dom.fileInput.addEventListener('change', function () {
      var file = dom.fileInput.files && dom.fileInput.files[0];
      dom.fileInput.value = '';
      if (file) loadPhotoFromFile(file);
    });

    $$('[data-sample]').forEach(function (btn) {
      btn.addEventListener('click', function () { loadSample(btn.getAttribute('data-sample')); });
    });

    /* 标签页 */
    $$('.tab', dom.tabs).forEach(function (btn) {
      btn.addEventListener('click', function () { activateTab(btn.getAttribute('data-tab')); });
    });
    dom.tabs.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      var order = ['frame', 'watermark', 'export'];
      var idx = order.indexOf(currentTab);
      var next = order[(idx + (e.key === 'ArrowRight' ? 1 : order.length - 1)) % order.length];
      activateTab(next);
      var target = document.querySelector('.tab[data-tab="' + next + '"]');
      if (target) target.focus();
      e.preventDefault();
    });

    /* 相框滑块 */
    bindFrameSlider(dom.marginRange, 'margin', 0.01, function (v) { dom.marginVal.textContent = trimNum(v) + '%'; });
    bindFrameSlider(dom.topRange, 'top', 0.01, function (v) { dom.topVal.textContent = trimNum(v) + '%'; });
    bindFrameSlider(dom.bottomRange, 'bottom', 0.01, function (v) { dom.bottomVal.textContent = trimNum(v) + '%'; });
    bindFrameSlider(dom.radiusRange, 'radius', 0.01, function (v) { dom.radiusVal.textContent = trimNum(v) + '%'; });
    bindFrameSlider(dom.grainRange, 'grain', 0.01, function (v) { dom.grainVal.textContent = String(Math.round(v)); });

    /* 水印字号 */
    dom.wmSize.addEventListener('input', function () {
      var v = parseFloat(dom.wmSize.value);
      if (!isFinite(v)) return;
      state.wm.size = v / 100;
      dom.wmSize.style.setProperty('--p', rangePercent(dom.wmSize) + '%');
      dom.wmSizeVal.textContent = Math.round(v) + '%';
      requestRender();
      scheduleSave();
    });

    /* 水印输入 */
    dom.wmTitle.addEventListener('input', function () {
      state.wm.title = dom.wmTitle.value;
      requestRender();
    });

    dom.captionSwitch.addEventListener('click', function () {
      state.wm.captionOn = !state.wm.captionOn;
      syncWmUI();
      requestRender();
      if (state.wm.captionOn) dom.wmCaption.focus();
      scheduleSave();
    });
    dom.wmCaption.addEventListener('input', function () {
      state.wm.caption = dom.wmCaption.value;
      requestRender();
    });

    dom.dateStampSwitch.addEventListener('click', function () {
      state.dateStamp.on = !state.dateStamp.on;
      syncWmUI();
      requestRender();
      if (state.dateStamp.on) dom.dateStampText.focus();
      scheduleSave();
    });
    dom.dateStampText.addEventListener('input', function () {
      state.dateStamp.text = dom.dateStampText.value;
      requestRender();
    });

    $$('button', dom.alignSeg).forEach(function (btn) {
      btn.addEventListener('click', function () { selectAlign(btn.getAttribute('data-align')); });
    });

    /* 导出 */
    dom.exportBtn.addEventListener('click', openExport);
    dom.modalClose.addEventListener('click', closeModal);
    dom.exportModal.addEventListener('click', function (e) {
      if (e.target && e.target.getAttribute && e.target.getAttribute('data-close')) closeModal();
    });
    dom.downloadBtn.addEventListener('click', downloadCurrent);
    dom.shareBtn.addEventListener('click', shareCurrent);
    dom.exportModal.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); closeModal(); return; }
      if (e.key !== 'Tab') return;
      var focusables = $$('button:not([disabled]):not([hidden]), [href], input', dom.exportModal).filter(function (el) {
        return el.offsetParent !== null;
      });
      if (!focusables.length) return;
      var first = focusables[0];
      var last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { last.focus(); e.preventDefault(); }
      else if (!e.shiftKey && document.activeElement === last) { first.focus(); e.preventDefault(); }
    });

    /* 缩放 */
    dom.zoomRange.addEventListener('input', function () {
      var v = parseFloat(dom.zoomRange.value);
      if (!isFinite(v)) return;
      setZoom(v / 100);
    });
    dom.zoomOut.addEventListener('click', function () { setZoom(state.view.zoom - 0.1); });
    dom.zoomIn.addEventListener('click', function () { setZoom(state.view.zoom + 0.1); });
    dom.zoomReset.addEventListener('click', function () { resetView(true); });

    /* 画布拖动与双击 */
    dom.canvas.addEventListener('pointerdown', onCanvasPointerDown);
    dom.canvas.addEventListener('pointermove', onCanvasPointerMove);
    dom.canvas.addEventListener('pointerup', endCanvasDrag);
    dom.canvas.addEventListener('pointercancel', endCanvasDrag);
    dom.canvas.addEventListener('lostpointercapture', function () {
      dragState = null;
      dom.canvas.classList.remove('is-dragging');
    });
    dom.canvas.addEventListener('dblclick', function () {
      if (isPannable()) resetView(true);
    });

    /* 拖入文件 */
    window.addEventListener('dragenter', function (e) {
      if (!hasFileDrag(e)) return;
      e.preventDefault();
      if (!dragDepth) showDropVeil();
    });
    window.addEventListener('dragover', function (e) {
      if (!hasFileDrag(e)) return;
      e.preventDefault();
      try { e.dataTransfer.dropEffect = 'copy'; } catch (err) { /* ignore */ }
    });
    window.addEventListener('dragleave', function (e) {
      if (!hasFileDrag(e)) return;
      dragDepth = Math.max(0, dragDepth - 1);
      if (!dragDepth) hideDropVeil();
    });
    window.addEventListener('drop', function (e) {
      if (!hasFileDrag(e)) return;
      e.preventDefault();
      hideDropVeil();
      handleDroppedFiles(e.dataTransfer.files);
    });
    document.addEventListener('dragleave', function (e) {
      if (dragDepth && (e.clientX <= 0 || e.clientY <= 0 || e.clientX >= window.innerWidth || e.clientY >= window.innerHeight)) {
        hideDropVeil();
      }
    });
    window.addEventListener('blur', hideDropVeil);

    /* 粘贴图片 */
    document.addEventListener('paste', function (e) {
      if (modalOpen) return;
      var t = e.target;
      if (t && t.closest && t.closest('input, textarea')) return;
      var items = e.clipboardData && e.clipboardData.items;
      if (!items) return;
      for (var i = 0; i < items.length; i++) {
        var item = items[i];
        if (item.kind === 'file' && item.type && item.type.indexOf('image/') === 0) {
          var file = item.getAsFile();
          if (file) {
            e.preventDefault();
            loadPhotoFromFile(file, { name: '剪贴板图片.' + (file.type.split('/')[1] || 'png') });
            return;
          }
        }
      }
    });

    /* 快捷键：Ctrl / Cmd + S 导出 */
    window.addEventListener('keydown', function (e) {
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && (e.key === 's' || e.key === 'S')) {
        e.preventDefault();
        if (!modalOpen) openExport();
      }
    });

    /* 尺寸变化 */
    if (typeof ResizeObserver !== 'undefined') {
      var ro = new ResizeObserver(function () {
        if (state.photo) requestRender();
      });
      ro.observe(dom.stageCenter);
    }
    window.addEventListener('resize', function () {
      syncSheetLayout();
      if (state.photo) requestRender();
    });
    window.addEventListener('orientationchange', function () {
      setTimeout(function () { syncSheetLayout(); if (state.photo) requestRender(); }, 220);
    });
  }

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    if (location.protocol !== 'http:' && location.protocol !== 'https:') return;
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function (err) {
        if (window.console && console.info) console.info('[LINKS] 离线缓存未启用：', err && err.message);
      });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
