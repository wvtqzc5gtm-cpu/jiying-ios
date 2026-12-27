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
    { key: 'focal', label: '焦距 mm', placeholder: '35mm', exif: 'focal', defaultOn: true },
    { key: 'equiv', label: '35mm 等效焦距', placeholder: '28mm', exif: 'equiv', defaultOn: false },
    { key: 'aperture', label: '光圈 f/', placeholder: 'f/1.8', exif: 'aperture', defaultOn: true },
    { key: 'shutter', label: '快门', placeholder: '1/250s', exif: 'shutter', defaultOn: true },
    { key: 'iso', label: 'ISO', placeholder: 'ISO 320', exif: 'iso', defaultOn: true },
    { key: 'ev', label: '曝光补偿', placeholder: '+0.3 EV', exif: 'ev', defaultOn: true },
    { key: 'lens', label: '镜头', placeholder: 'FE 35mm F1.8', exif: 'lens', defaultOn: false },
    { key: 'date', label: '拍摄日期', placeholder: '2026.11.08', exif: 'date', defaultOn: true }
  ];
  // 拍摄日期不再混在参数串里重复出现：只由「内容排布 → 拍摄日期」槽位与胶片日期印控制
  var PARAM_UI_DEFS = PARAM_DEFS.filter(function (d) { return d.key !== 'date'; });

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

  var LAYOUT_MARK = {
    outside: [
      { id: 'left', label: '左侧标志' },
      { id: 'right-spec', label: '右标配参' },
      { id: 'right', label: '右侧标志' },
      { id: 'axis', label: '中轴对称' },
      { id: 'row', label: '标志同排' },
      { id: 'none', label: '不显示' }
    ],
    inside: [
      { id: 'left-corner', label: '左标角标' },
      { id: 'right-spec', label: '右标配参' },
      { id: 'right-corner', label: '右标角标' },
      { id: 'row', label: '标志同排' },
      { id: 'single', label: '单枚印记' },
      { id: 'echo', label: '左右呼应' },
      { id: 'axis', label: '中轴对称' },
      { id: 'none', label: '不显示' }
    ]
  };

  var LAYOUT_TEXT = {
    outside: [
      { id: 'classic', label: '跟随水印风格' },
      { id: 'simple-left', label: '简洁左排' },
      { id: 'single-center', label: '单列居中' },
      { id: 'split', label: '对开双栏' },
      { id: 'exhibit', label: '居中展签' },
      { id: 'title-sign', label: '标题落款' },
      { id: 'three-col', label: '三列页脚' }
    ],
    inside: [
      { id: 'simple-left', label: '简洁左排' },
      { id: 'single-center', label: '单列居中' },
      { id: 'split', label: '对开双栏' },
      { id: 'three-col', label: '三列页脚' }
    ]
  };

  var TEXTURE_OPTIONS = [
    { id: 'auto', label: '跟随模板' },
    { id: 'none', label: '无' },
    { id: 'paper', label: '拍立得相纸' },
    { id: 'sand', label: '细砂' },
    { id: 'weave', label: '织纹' },
    { id: 'grid', label: '网格' },
    { id: 'speckle', label: '纸屑' }
  ];

  var FRAME_STYLE_OPTIONS = [
    { id: 'auto', label: '跟随模板' },
    { id: 'none', label: '无框' },
    { id: 'thin', label: '细框' },
    { id: 'bar', label: '底栏' },
    { id: 'all', label: '四周留白' },
    { id: 'wide', label: '宽底留白' }
  ];

  var FRAME_STYLE_VALUES = {
    none: { margin: 0.018, top: 0.018, bottom: 0.055, radius: 0 },
    thin: { margin: 0.022, top: 0.022, bottom: 0.07, radius: 0.002 },
    bar: { margin: 0.06, top: 0.06, bottom: 0.262, radius: 0.012 },
    all: { margin: 0.085, top: 0.085, bottom: 0.085, radius: 0.012 },
    wide: { margin: 0.05, top: 0.05, bottom: 0.32, radius: 0.01 }
  };

  var PROTECT_OPTIONS = [
    { id: 'none', label: '无' },
    { id: 'shadow', label: '轻阴影' },
    { id: 'soft', label: '柔和底色' },
    { id: 'glass', label: '液态玻璃' }
  ];

  var QUALITY_OPTIONS = [
    { id: 'flat', label: '平坦' },
    { id: 'inset', label: '内嵌' },
    { id: 'emboss', label: '拍立得压痕' }
  ];

  var MY_TPL_KEY = 'links.tpls.v1';
  var SLOT_KEYS = ['title', 'specs', 'date', 'none'];
  var SLOT_LABELS = { title: '机型', specs: '拍摄参数', date: '拍摄日期', none: '不显示' };
  var SLOT_NAMES = { tl: '左上', bl: '左下', tr: '右侧', br: '右下' };
  var ATTR_OPTIONS = [
    { id: 'title', label: '机型 / 主标题' },
    { id: 'specs', label: '拍摄参数' },
    { id: 'date', label: '拍摄日期' },
    { id: 'none', label: '不显示' }
  ];
  var SHUTTER_CHIPS = ['1/4000', '1/2000', '1/1000', '1/500', '1/250', '1/125', '1/60', '1/30'];

  var state;
  var dom = {};
  var paramEls = {};
  var previewMeta = null;
  var currentTab = 'frame';
  var activeSlot = 'tl';
  var undoStack = [];
  var committedSnap = null;
  var styleSub = 'font';
  var fontSplitOpen = false;
  var renderQueued = false;
  var saveTimer = 0;
  var prefsSavedAt = 0;            // 偏好最近一次落盘时间，用于避免旧草稿快照覆盖更新的偏好
  var toastTimer = 0;
  var dragState = null;
  var dragDepth = 0;
  var modalOpen = false;
  var lastFocus = null;
  var currentExport = null;
  var exportSeq = 0;
  var installPrompt = null;
  var presetOpenCat = null;
  var presetFilter = 'all';
  var myTemplates = [];
  var PRESET_CAT_EN = { outside: 'OUTSIDE', inside: 'INSIDE', instant: 'INSTANT', film: 'FILM', gallery: 'GALLERY', material: 'MATERIAL', brand: 'BRAND', mine: 'MY TEMPLATES' };
  var CAT_CHEVRON = '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6.2l4 4 4-4"/></svg>';
  var TAB_ORDER = ['frame', 'layout', 'content', 'style', 'saved'];

  /* 自动存档（IndexedDB）相关状态 */
  var DRAFT_DB = 'links-drafts';
  var DRAFT_STORE_META = 'meta';
  var DRAFT_STORE_FILE = 'files';
  var DRAFT_MAX = 12;
  var draftDbPromise = null;
  var draftDbOk = null;          // null 未检测 / true 可用 / false 不可用
  var autoSaveOn = true;
  var draftTimer = 0;
  var draftSaving = false;
  var draftQueued = false;
  var draftRestoring = false;
  var draftLastSavedAt = 0;
  var draftMetas = [];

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
    if (p.mine && p.data && p.data.frame) {
      var mf = p.data.frame;
      var mineFrame = {
        preset: p.id, paper: mf.paper, margin: mf.margin, top: mf.top, bottom: mf.bottom,
        radius: mf.radius, grain: mf.grain, typeScale: mf.typeScale,
        accent: mf.accent || JY.DEFAULT_ACCENT, deco: cloneDeco(mf.deco),
        outline: mf.outline || 'auto',
        shape: (mf.shape === 'square' || mf.shape === 'circle') ? mf.shape : 'round',
        blurBg: mf.blurBg === true,
        texture: typeof mf.texture === 'string' ? mf.texture : 'auto',
        textureStrength: isNum(mf.textureStrength) ? clampNum(mf.textureStrength, 0, 1) : 0.7,
        quality: typeof mf.quality === 'string' ? mf.quality : 'flat'
      };
      if (typeof mf.alpha === 'number') mineFrame.alpha = mf.alpha;
      if (mf.inkDark === true) mineFrame.inkDark = true;
      return mineFrame;
    }
    var frame = {
      preset: p.id, paper: p.paper, margin: p.margin, top: p.top, bottom: p.bottom,
      radius: p.radius, grain: p.grain, typeScale: p.typeScale,
      accent: p.accent || JY.DEFAULT_ACCENT, deco: cloneDeco(p.deco),
      outline: 'auto', shape: (p.shape === 'square' || p.shape === 'circle') ? p.shape : 'round',
      blurBg: false,
      texture: typeof p.texture === 'string' ? p.texture : 'auto',
      textureStrength: typeof p.textureStrength === 'number' ? clampNum(p.textureStrength, 0, 1) : 0.7,
      quality: typeof p.quality === 'string' ? p.quality : 'flat'
    };
    if (typeof p.alpha === 'number') frame.alpha = p.alpha;
    if (p.inkDark) frame.inkDark = true;
    return frame;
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
        title: '', brand: '', captionOn: false, caption: '', params: defaultParams(),
        protect: 'shadow', opacity: 1
      },
      layout: {
        zone: 'outside', mark: 'none', markIn: 'none',
        text: 'classic', textIn: 'simple-left',
        hWidth: 100, hPos: 0, vPos: 100
      },
      content: { slots: { tl: 'title', bl: 'specs', tr: 'none', br: 'none' }, divider: false },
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
      if (base) s.frame = frameFromPreset(pf.preset);
      else { s.frame = frameFromPreset('classic'); s.frame.preset = 'custom'; }

      if (isHexColor(pf.paper)) s.frame.paper = pf.paper.toLowerCase();
      if (isNum(pf.margin)) s.frame.margin = clampNum(pf.margin, 0, 0.2);
      if (isNum(pf.top)) s.frame.top = clampNum(pf.top, 0, 0.2);
      else if (isNum(pf.margin)) s.frame.top = clampNum(pf.margin, 0, 0.2);
      if (isNum(pf.bottom)) s.frame.bottom = clampNum(pf.bottom, 0.02, 0.4);
      if (isNum(pf.radius)) s.frame.radius = clampNum(pf.radius, 0, 0.08);
      if (isNum(pf.grain)) s.frame.grain = clampNum(pf.grain, 0, 1);
      if (isNum(pf.typeScale)) s.frame.typeScale = clampNum(pf.typeScale, 0.6, 1.4);
      if (isHexColor(pf.accent)) s.frame.accent = pf.accent.toLowerCase();
      if (isNum(pf.alpha)) s.frame.alpha = clampNum(pf.alpha, 0.15, 1);
      if (pf.inkDark === true) s.frame.inkDark = true;
      if (pf.deco && typeof pf.deco === 'object') s.frame.deco = cloneDeco(pf.deco);
      if (typeof pf.quality === 'string' && QUALITY_OPTIONS.some(function (q) { return q.id === pf.quality; })) s.frame.quality = pf.quality;
      if (pf.shape === 'square' || pf.shape === 'round' || pf.shape === 'circle') s.frame.shape = pf.shape;
      if (pf.blurBg === true) s.frame.blurBg = true;
      if (typeof pf.texture === 'string' && TEXTURE_OPTIONS.some(function (t) { return t.id === pf.texture; })) s.frame.texture = pf.texture;
      if (isNum(pf.textureStrength)) s.frame.textureStrength = clampNum(pf.textureStrength, 0, 1);
      if (typeof pf.outline === 'string' && FRAME_STYLE_OPTIONS.some(function (t) { return t.id === pf.outline; })) s.frame.outline = pf.outline;
    }

    if (prefs.crop && typeof prefs.crop.ratio === 'string' && Object.prototype.hasOwnProperty.call(JY.RATIOS, prefs.crop.ratio)) {
      s.crop.ratio = prefs.crop.ratio;
    }

    if (prefs.layout && typeof prefs.layout === 'object') {
      var pl = prefs.layout;
      if (pl.zone === 'inside' || pl.zone === 'outside') s.layout.zone = pl.zone;
      if (typeof pl.mark === 'string' && LAYOUT_MARK.outside.some(function (o) { return o.id === pl.mark; })) s.layout.mark = pl.mark;
      if (typeof pl.markIn === 'string' && LAYOUT_MARK.inside.some(function (o) { return o.id === pl.markIn; })) s.layout.markIn = pl.markIn;
      if (typeof pl.text === 'string' && LAYOUT_TEXT.outside.some(function (o) { return o.id === pl.text; })) s.layout.text = pl.text;
      if (typeof pl.textIn === 'string' && LAYOUT_TEXT.inside.some(function (o) { return o.id === pl.textIn; })) s.layout.textIn = pl.textIn;
      if (isNum(pl.hWidth)) s.layout.hWidth = clampNum(pl.hWidth, 50, 100);
      if (isNum(pl.hPos)) s.layout.hPos = clampNum(pl.hPos, 0, 100);
      if (isNum(pl.vPos)) s.layout.vPos = clampNum(pl.vPos, 0, 100);
    }

    if (prefs.content && typeof prefs.content === 'object') {
      if (prefs.content.slots && typeof prefs.content.slots === 'object') {
        ['tl', 'bl', 'tr', 'br'].forEach(function (k) {
          var sv = prefs.content.slots[k];
          if (sv === 'mark') s.content.slots[k] = 'none';       // 标志已统一交给「布局」管理
          else if (SLOT_KEYS.indexOf(sv) >= 0) s.content.slots[k] = sv;
        });
      }
      if (prefs.content.divider === true) s.content.divider = true;
    }

    if (prefs.wm && typeof prefs.wm === 'object') {
      var pw = prefs.wm;
      if (JY.WM_STYLES[pw.style]) s.wm.style = pw.style;
      if (typeof pw.brand === 'string') s.wm.brand = pw.brand.slice(0, 20);
      if (pw.align === 'left' || pw.align === 'center' || pw.align === 'right') s.wm.align = pw.align;
      if (isNum(pw.size)) s.wm.size = Math.min(1.3, Math.max(0.8, pw.size));
      if (pw.ink === 'auto' || pw.ink === 'ink' || pw.ink === 'cream' || pw.ink === 'orange') s.wm.ink = pw.ink;
      if (typeof pw.titleFont === 'string' && (pw.titleFont === 'auto' || JY.FONTS[pw.titleFont])) s.wm.titleFont = pw.titleFont;
      if (typeof pw.specFont === 'string' && (pw.specFont === 'auto' || JY.FONTS[pw.specFont])) s.wm.specFont = pw.specFont;
      if (PROTECT_OPTIONS.some(function (o) { return o.id === pw.protect; })) s.wm.protect = pw.protect;
      if (isNum(pw.opacity)) s.wm.opacity = clampNum(pw.opacity, 0.3, 1);
      if (typeof pw.title === 'string') s.wm.title = pw.title.slice(0, 80);
      if (typeof pw.caption === 'string') s.wm.caption = pw.caption.slice(0, 60);
      if (typeof pw.captionOn === 'boolean') s.wm.captionOn = pw.captionOn;
      if (pw.params && typeof pw.params === 'object') {
        PARAM_DEFS.forEach(function (def) {
          var it = pw.params[def.key];
          if (it && typeof it === 'object') {
            s.wm.params[def.key] = { on: !!it.on, value: typeof it.value === 'string' ? it.value.slice(0, 60) : '' };
          }
        });
      }
    }

    if (prefs.dateStamp && typeof prefs.dateStamp === 'object') {
      s.dateStamp.on = prefs.dateStamp.on === true;
      if (typeof prefs.dateStamp.text === 'string') s.dateStamp.text = prefs.dateStamp.text.slice(0, 20);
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
        var wmParams = {};
        PARAM_DEFS.forEach(function (def) {
          var it = state.wm.params[def.key] || {};
          wmParams[def.key] = { on: !!it.on, value: typeof it.value === 'string' ? it.value : '' };
        });
        var data = {
          frame: {
            preset: state.frame.preset, paper: state.frame.paper, margin: state.frame.margin,
            top: state.frame.top, bottom: state.frame.bottom, radius: state.frame.radius,
            grain: state.frame.grain, typeScale: state.frame.typeScale,
            accent: state.frame.accent, alpha: state.frame.alpha, inkDark: state.frame.inkDark,
            deco: state.frame.deco,
            outline: state.frame.outline, shape: state.frame.shape, blurBg: state.frame.blurBg,
            texture: state.frame.texture, textureStrength: state.frame.textureStrength,
            quality: state.frame.quality || 'flat'
          },
          crop: { ratio: state.crop.ratio },
          wm: {
            style: state.wm.style, align: state.wm.align, size: state.wm.size, ink: state.wm.ink,
            titleFont: state.wm.titleFont, specFont: state.wm.specFont, brand: state.wm.brand || '',
            protect: state.wm.protect, opacity: state.wm.opacity,
            title: state.wm.title || '', captionOn: !!state.wm.captionOn, caption: state.wm.caption || '',
            params: wmParams
          },
          layout: {
            zone: state.layout.zone, mark: state.layout.mark, markIn: state.layout.markIn,
            text: state.layout.text, textIn: state.layout.textIn,
            hWidth: state.layout.hWidth, hPos: state.layout.hPos, vPos: state.layout.vPos
          },
          content: {
            slots: { tl: state.content.slots.tl, bl: state.content.slots.bl, tr: state.content.slots.tr, br: state.content.slots.br },
            divider: !!state.content.divider
          },
          dateStamp: { on: !!state.dateStamp.on, text: state.dateStamp.text || '' },
          exp: { bg: state.exp.bg, format: state.exp.format, longEdge: state.exp.longEdge },
          autoSave: autoSaveOn,
          savedAt: Date.now()
        };
        window.localStorage.setItem(PREF_KEY, JSON.stringify(data));
        prefsSavedAt = data.savedAt;
        commitHistory();
      } catch (err) { /* 无痕模式或存储空间不足时忽略 */ }
      scheduleDraftSave();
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

  function hexToRgbTuple(hex) {
    var h = String(hex || '#000000').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    if (!isFinite(n)) return [0, 0, 0];
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function presetDisplay(p) {
    if (p && p.mine && p.data && p.data.frame) {
      var f = p.data.frame;
      return {
        paper: f.paper, margin: f.margin, top: f.top, bottom: f.bottom, radius: f.radius,
        alpha: f.alpha, inkDark: f.inkDark, accent: f.accent, deco: f.deco
      };
    }
    return p || {};
  }

  function presetThumbStyle(p) {
    p = presetDisplay(p);
    var m = (p.margin * 170).toFixed(1);
    var t = ((p.top != null ? p.top : p.margin) * 170).toFixed(1);
    var b = (p.bottom * 138).toFixed(1);
    var pr = Math.max(1, Math.round(p.radius * 120));
    var style = '--paper:' + p.paper + ';--m:' + m + '%;--t:' + t + '%;--b:' + b + '%;--pr:' + pr + 'px;--accent:' + (p.accent || JY.DEFAULT_ACCENT);
    if (typeof p.alpha === 'number' && p.alpha < 0.985) {
      var c = hexToRgbTuple(p.paper);
      style += ';--paper-a:rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + p.alpha + ')';
    } else {
      style += ';--paper-a:' + p.paper;
    }
    var d = p.deco || {};
    if (d.band && d.band.color) {
      var bh = clampNum(d.band.height || 0.035, 0.004, 0.06) * 100 / 1.12;
      style += ';--band-c:' + d.band.color + ';--band-h:' + bh.toFixed(2) + '%';
    }
    if (d.badge && d.badge.bg) style += ';--badge-c:' + d.badge.bg + ';--badge-t:' + (d.badge.text.length * 2.4 + 16).toFixed(0) + 'px';
    return style;
  }

  function presetThumbAttrs(p) {
    p = presetDisplay(p);
    var attrs = '';
    var d = p.deco || {};
    if (d.band && d.band.color) attrs += ' data-band="' + (d.band.side === 'top' ? 'top' : 'bottom') + '"';
    if (d.sprocket) attrs += ' data-deco="sprocket"';
    if (d.ring) attrs += ' data-ring="1"';
    if (d.keyline) attrs += ' data-keyline="1"';
    if (d.badge) attrs += ' data-badge="1"';
    if (d.perforate) attrs += ' data-stamp="1"';
    if (d.holo) attrs += ' data-holo="1"';
    if (d.weave) attrs += ' data-weave="1"';
    if (d.edgeCodes) attrs += ' data-contact="1"';
    if (typeof p.alpha === 'number' && p.alpha < 0.985) attrs += ' data-alpha="1"';
    if (d.frostGlow || d.frostTexture) attrs += ' data-frost="' + (p.alpha && p.alpha < 0.985 ? '2' : '1') + '"';
    if (d.glass) attrs += ' data-glass="1"';
    return attrs;
  }

  function presetIsInside(p) {
    return !!(p && (p.group === 'inside' || (p.layout && p.layout.zone === 'inside') || (p.mine && p.data && p.data.layout && p.data.layout.zone === 'inside')));
  }

  function presetCardHtml(id) {
    var p = JY.PRESETS[id];
    var inside = presetIsInside(p);
    var mine = p.group === 'mine' || p.mine;
    return '<div class="tpl-cell">' +
      '<button class="preset-card" type="button" data-preset="' + id + '" aria-pressed="false" title="' + p.name + ' · ' + (p.en || '') + '">' +
        '<span class="p-well"><span class="p-thumb"' + presetThumbAttrs(p) + ' style="' + presetThumbStyle(p) + '"></span>' +
          (inside ? '<span class="tpl-tag">照片内</span>' : '') +
        '</span>' +
        '<span class="preset-name">' + p.name + '</span>' +
        '<span class="preset-en">' + (p.en || '') + '</span>' +
      '</button>' +
      (mine ? '<button class="tpl-del" type="button" data-del-tpl="' + id + '" aria-label="删除模板 ' + p.name + '">×</button>' : '') +
    '</div>';
  }

  /* ---------------- 模板库：分类筛选 / 我的模板 ---------------- */

  function presetFilterIds(filter) {
    return JY.PRESET_IDS.filter(function (id) {
      var p = JY.PRESETS[id];
      if (!p) return false;
      if (!filter || filter === 'all') return true;
      return p.group === filter;
    });
  }

  function loadMyTemplates() {
    myTemplates = [];
    var arr = [];
    try { arr = JSON.parse(window.localStorage.getItem(MY_TPL_KEY) || '[]'); } catch (err) { arr = []; }
    if (!Array.isArray(arr)) arr = [];
    arr.forEach(function (t) {
      if (!t || !t.id || !t.data || !t.data.frame) return;
      if (JY.PRESETS[t.id] && !JY.PRESETS[t.id].mine) return;
      JY.PRESETS[t.id] = { id: t.id, name: String(t.name || '我的模板').slice(0, 16), en: 'MY TEMPLATE', group: 'mine', mine: true, data: t.data };
      if (JY.PRESET_IDS.indexOf(t.id) < 0) JY.PRESET_IDS.push(t.id);
      myTemplates.push(t);
    });
  }

  function persistMyTemplates() {
    try { window.localStorage.setItem(MY_TPL_KEY, JSON.stringify(myTemplates)); } catch (err) { /* ignore */ }
  }

  function snapshotForTemplate() {
    var f = state.frame;
    var frame = {
      preset: '__mine__', paper: f.paper, margin: f.margin, top: f.top, bottom: f.bottom,
      radius: f.radius, grain: f.grain, typeScale: f.typeScale, accent: f.accent,
      alpha: f.alpha, inkDark: f.inkDark, deco: cloneDeco(f.deco),
      outline: f.outline, shape: f.shape, blurBg: f.blurBg,
      texture: f.texture, textureStrength: f.textureStrength, quality: f.quality || 'flat'
    };
    return {
      frame: frame,
      layout: {
        zone: state.layout.zone, mark: state.layout.mark, markIn: state.layout.markIn,
        text: state.layout.text, textIn: state.layout.textIn,
        hWidth: state.layout.hWidth, hPos: state.layout.hPos, vPos: state.layout.vPos
      },
      content: {
        slots: { tl: state.content.slots.tl, bl: state.content.slots.bl, tr: state.content.slots.tr, br: state.content.slots.br },
        divider: !!state.content.divider
      },
      wm: {
        style: state.wm.style, ink: state.wm.ink, size: state.wm.size,
        titleFont: state.wm.titleFont, specFont: state.wm.specFont,
        protect: state.wm.protect, opacity: state.wm.opacity
      }
    };
  }

  function saveMyTemplate() {
    var id = 'mine-' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
    var name = '我的模板 ' + (myTemplates.length + 1);
    var tpl = { id: id, name: name, data: snapshotForTemplate() };
    myTemplates.push(tpl);
    persistMyTemplates();
    JY.PRESETS[id] = { id: id, name: name, en: 'MY TEMPLATE', group: 'mine', mine: true, data: tpl.data };
    if (JY.PRESET_IDS.indexOf(id) < 0) JY.PRESET_IDS.push(id);
    state.frame.preset = id;
    if (currentTab !== 'frame') activateTab('frame');
    presetFilter = 'mine';
    renderPresetPanel();
    syncFrameUI();
    scheduleSave();
    toast('已存入「模板 → 我的」：' + name);
  }

  function deleteMyTemplate(id) {
    var idx = -1;
    for (var i = 0; i < myTemplates.length; i++) { if (myTemplates[i].id === id) { idx = i; break; } }
    if (idx < 0) return;
    myTemplates.splice(idx, 1);
    persistMyTemplates();
    delete JY.PRESETS[id];
    var pi = JY.PRESET_IDS.indexOf(id);
    if (pi >= 0) JY.PRESET_IDS.splice(pi, 1);
    if (state.frame.preset === id) state.frame.preset = 'custom';
    renderPresetPanel();
    updatePresetIndicator();
    scheduleSave();
    toast('已删除模板');
  }

  function renderPresetPanel() {
    if (!dom.presetGroups) return;
    var groups = JY.PRESET_GROUPS.concat([{ id: 'mine', label: '我的' }]);
    var chips = groups.map(function (g) {
      var on = presetFilter === g.id;
      return '<button class="pchip' + (on ? ' is-active' : '') + '" type="button" role="tab" aria-selected="' + (on ? 'true' : 'false') + '" data-pfilter="' + g.id + '">' + g.label + '</button>';
    }).join('');
    var ids = presetFilterIds(presetFilter);
    var body = ids.length
      ? '<div class="preset-grid tpl-grid">' + ids.map(presetCardHtml).join('') + '</div>'
      : '<div class="tpl-empty"><b>还没有自己的模板</b><span>调好相框、布局或水印后，点顶部「存模板」或更多菜单里的「存为我的模板」，下次一点即用。</span></div>';
    dom.presetGroups.innerHTML = '<div class="preset-chips" role="tablist" aria-label="模板分类">' + chips + '</div>' + body;
    updatePresetIndicator();
  }

  function buildPresetGrid() {
    if (!dom.presetGroups) return;
    dom.presetGroups.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      var del = t.closest('[data-del-tpl]');
      if (del) { e.stopPropagation(); deleteMyTemplate(del.getAttribute('data-del-tpl')); return; }
      var chip = t.closest('[data-pfilter]');
      if (chip) {
        presetFilter = chip.getAttribute('data-pfilter');
        renderPresetPanel();
        if (dom.tabScroll) dom.tabScroll.scrollTop = 0;
        return;
      }
      var card = t.closest('.preset-card');
      if (card) selectPreset(card.getAttribute('data-preset'));
    });
    renderPresetPanel();
  }

  function buildFontRow(container, key) {
    if (!container) return;
    container.innerHTML = JY.FONT_OPTIONS.map(function (f) {
      var style = f.id === 'auto' ? '' : " style='font-family:" + JY.FONTS[f.id] + "'";
      return '<button class="font-chip" type="button" data-font="' + f.id + '" aria-pressed="false"' + style + '>' +
        '<b>Aa</b><span>' + f.label + '</span></button>';
    }).join('');
    $$('.font-chip', container).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-font');
        if (key === 'font') {
          // 统一字体：同时作用于机型与参数
          state.wm.titleFont = id;
          state.wm.specFont = id;
        } else {
          state.wm[key] = id;
        }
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
        // 风格自带字体气质：切换风格时把单独替换过的字体复位为「跟随风格」
        state.wm.titleFont = 'auto';
        state.wm.specFont = 'auto';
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
    dom.paramList.innerHTML = PARAM_UI_DEFS.map(function (def) {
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
     布局 / 内容 / 样式：动态界面与同步
     ====================================================================== */

  function layoutThumbClass(id, kind) {
    if (kind === 'mark') {
      if (id === 'none') return 't-none';
      if (id === 'left' || id === 'left-corner') return 't-left d-left';
      if (id === 'right-spec') return 't-left d-right';
      if (id === 'right' || id === 'right-corner') return 't-right d-right';
      if (id === 'axis') return 't-center d-center';
      if (id === 'row') return 't-row d-left';
      if (id === 'single') return 't-single d-center';
      if (id === 'echo') return 't-center d-pair';
      return 't-left';
    }
    if (id === 'classic' || id === 'simple-left') return 't-left';
    if (id === 'single-center') return 't-center';
    if (id === 'split') return 't-split';
    if (id === 'exhibit') return 't-exhibit';
    if (id === 'title-sign') return 't-sign';
    if (id === 'three-col') return 't-col3';
    return 't-left';
  }

  function layoutCardHtml(id, label, kind, pressed) {
    return '<button class="lyt-card" type="button" data-lyt="' + id + '" data-kind="' + kind + '" aria-pressed="' + (pressed ? 'true' : 'false') + '">' +
      '<span class="lyt-thumb ' + layoutThumbClass(id, kind) + '" aria-hidden="true">' +
        '<svg class="lyt-mtn" viewBox="0 0 100 42" preserveAspectRatio="none"><path d="M0 33 L15 24 L27 29 L43 15 L57 26 L71 19 L85 27 L100 18 L100 42 L0 42Z" fill="currentColor" opacity=".22"/></svg>' +
        '<i class="ly-b b1"></i><i class="ly-b b2"></i><i class="ly-b b3"></i><i class="ly-dot d1"></i><i class="ly-dot d2"></i>' +
      '</span>' +
      '<span class="lyt-name">' + label + '</span>' +
    '</button>';
  }

  function buildLayoutUI() {
    dom.markGridOutside.innerHTML = LAYOUT_MARK.outside.map(function (o) { return layoutCardHtml(o.id, o.label, 'mark', false); }).join('');
    dom.markGridInside.innerHTML = LAYOUT_MARK.inside.map(function (o) { return layoutCardHtml(o.id, o.label, 'mark', false); }).join('');
    dom.textGridOutside.innerHTML = LAYOUT_TEXT.outside.map(function (o) { return layoutCardHtml(o.id, o.label, 'text', false); }).join('');
    dom.textGridInside.innerHTML = LAYOUT_TEXT.inside.map(function (o) { return layoutCardHtml(o.id, o.label, 'text', false); }).join('');
    [dom.markGridOutside, dom.markGridInside, dom.textGridOutside, dom.textGridInside].forEach(function (grid) {
      if (!grid) return;
      grid.addEventListener('click', function (e) {
        var btn = e.target && e.target.closest ? e.target.closest('.lyt-card') : null;
        if (!btn) return;
        var pane = btn.closest('.zone-pane');
        var inside = pane ? pane.getAttribute('data-zone') === 'inside' : dom.zoneInside.hidden === false;
        var kind = btn.getAttribute('data-kind');
        var id = btn.getAttribute('data-lyt');
        if (kind === 'mark') selectLayoutMark(id, inside);
        else selectLayoutText(id, inside);
      });
    });
  }

  function buildTextureUI() {
    dom.textureGrid.innerHTML = TEXTURE_OPTIONS.map(function (t) {
      return '<button class="tex-card" type="button" data-texture="' + t.id + '" aria-pressed="false" title="' + t.label + '">' +
        '<span class="tex-swatch tex-' + t.id + '" aria-hidden="true"></span>' +
        '<span class="tex-name">' + t.label + '</span></button>';
    }).join('');
    $$('.tex-card', dom.textureGrid).forEach(function (btn) {
      btn.addEventListener('click', function () { selectTexture(btn.getAttribute('data-texture')); });
    });

    dom.frameStyleGrid.innerHTML = FRAME_STYLE_OPTIONS.map(function (o) {
      return '<button class="fs-card" type="button" data-fstyle="' + o.id + '" aria-pressed="false" title="' + o.label + '">' +
        '<span class="fs-thumb fs-' + o.id + '" aria-hidden="true"><i></i></span>' +
        '<span class="fs-name">' + o.label + '</span></button>';
    }).join('');
    $$('.fs-card', dom.frameStyleGrid).forEach(function (btn) {
      btn.addEventListener('click', function () { selectFrameStyle(btn.getAttribute('data-fstyle')); });
    });

    dom.slotOptions.innerHTML = ATTR_OPTIONS.map(function (o) {
      return '<button class="option-item" type="button" data-slot-val="' + o.id + '"><span class="option-check" aria-hidden="true"></span>' + o.label + '</button>';
    }).join('');
    $$('.option-item', dom.slotOptions).forEach(function (btn) {
      btn.addEventListener('click', function () { selectSlotVal(btn.getAttribute('data-slot-val')); });
    });
  }

  function selectLayoutMark(id, inside) {
    if (inside) state.layout.markIn = id; else state.layout.mark = id;
    syncLayoutUI();
    requestRender();
    scheduleSave();
  }

  function selectLayoutText(id, inside) {
    if (inside) state.layout.textIn = id; else state.layout.text = id;
    syncLayoutUI();
    requestRender();
    scheduleSave();
  }

  function selectZone(zone) {
    state.layout.zone = zone === 'inside' ? 'inside' : 'outside';
    syncLayoutUI();
    requestRender();
    scheduleSave();
  }

  function syncLayoutUI() {
    var lay = state.layout;
    $$('#zoneSeg button').forEach(function (btn) {
      var on = btn.getAttribute('data-zone') === lay.zone;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    $$('.zone-pane').forEach(function (pane) {
      var on = pane.getAttribute('data-zone') === lay.zone;
      pane.hidden = !on;
      pane.classList.toggle('is-active', on);
    });
    if (dom.layoutState) dom.layoutState.textContent = lay.zone === 'inside' ? '照片内' : '照片外';

    function markGrid(grid, cur) {
      if (!grid) return;
      $$('.lyt-card', grid).forEach(function (b) {
        if (b.getAttribute('data-kind') !== 'mark') return;
        var on = b.getAttribute('data-lyt') === cur;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }
    function textGrid(grid, cur) {
      if (!grid) return;
      $$('.lyt-card', grid).forEach(function (b) {
        if (b.getAttribute('data-kind') !== 'text') return;
        var on = b.getAttribute('data-lyt') === cur;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }
    markGrid(dom.markGridOutside, lay.mark);
    markGrid(dom.markGridInside, lay.markIn);
    textGrid(dom.textGridOutside, lay.text);
    textGrid(dom.textGridInside, lay.textIn);

    var hp = Math.round(clampNum(lay.hPos, 0, 100));
    var vp = Math.round(clampNum(lay.vPos, 0, 100));
    var hZone = hp <= 33 ? 'left' : hp >= 67 ? 'right' : 'center';
    var vZone = vp <= 33 ? 'top' : vp >= 67 ? 'bottom' : 'middle';
    $$('#insidePosGrid [data-hpos]').forEach(function (btn) {
      var on = btn.getAttribute('data-hpos') === hZone && btn.getAttribute('data-vpos') === vZone;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    if (dom.wmHPos) setRange(dom.wmHPos, hp, dom.wmHPosVal, hp + '%');
    if (dom.wmVPos) setRange(dom.wmVPos, vp, dom.wmVPosVal, vp + '%');
    syncContentUI();
  }

  function selectTexture(id) {
    if (!TEXTURE_OPTIONS.some(function (t) { return t.id === id; })) return;
    state.frame.texture = id;
    syncStyleUI();
    requestRender();
    scheduleSave();
  }

  function selectFrameStyle(id) {
    if (!FRAME_STYLE_OPTIONS.some(function (t) { return t.id === id; })) return;
    if (id === 'auto') {
      var keepA = {
        shape: state.frame.shape, blurBg: state.frame.blurBg, quality: state.frame.quality || 'flat',
        texture: state.frame.texture, textureStrength: state.frame.textureStrength
      };
      if (JY.PRESETS[state.frame.preset]) state.frame = frameFromPreset(state.frame.preset);
      else state.frame.outline = 'auto';
      state.frame.shape = keepA.shape || 'round';
      state.frame.blurBg = keepA.blurBg === true && state.frame.shape !== 'square';
      state.frame.quality = keepA.quality;
      if (keepA.texture) state.frame.texture = keepA.texture;
      if (isNum(keepA.textureStrength)) state.frame.textureStrength = keepA.textureStrength;
    } else {
      var v = FRAME_STYLE_VALUES[id];
      if (!v) return;
      var f = state.frame;
      var keepShape = f.shape || 'round';
      var keepQuality = f.quality || 'flat';
      f.preset = 'custom';
      f.outline = id;
      f.margin = v.margin;
      f.top = v.top;
      f.bottom = v.bottom;
      f.radius = v.radius;
      f.deco = null;
      delete f.alpha;
      f.inkDark = false;
      f.shape = keepShape;
      f.quality = keepQuality;
      f.blurBg = f.blurBg === true && keepShape !== 'square';
    }
    syncFrameUI();
    syncStyleUI();
    updateExportInfo();
    resetView(false);
    syncZoomUI();
    requestRender();
    scheduleSave();
  }

  function selectShape(sh) {
    if (['square', 'round', 'circle'].indexOf(sh) < 0) return;
    state.frame.shape = sh;
    if (sh === 'square' && state.frame.blurBg) state.frame.blurBg = false;
    syncStyleUI();
    updateExportInfo();
    requestRender();
    scheduleSave();
  }

  function selectProtect(pid) {
    if (!PROTECT_OPTIONS.some(function (o) { return o.id === pid; })) return;
    state.wm.protect = pid;
    syncStyleUI();
    requestRender();
    scheduleSave();
  }

  function selectQuality(qid) {
    if (!QUALITY_OPTIONS.some(function (o) { return o.id === qid; })) return;
    state.frame.quality = qid;
    syncStyleUI();
    requestRender();
    scheduleSave();
  }

  function syncStyleUI() {
    var f = state.frame, wm = state.wm;
    $$('#styleSeg button').forEach(function (btn) {
      var on = btn.getAttribute('data-stab') === styleSub;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    $$('.style-sub').forEach(function (pane) {
      var on = pane.getAttribute('data-stab') === styleSub;
      pane.hidden = !on;
      pane.classList.toggle('is-active', on);
    });
    if (dom.styleState) dom.styleState.textContent = styleSub === 'font' ? '水印' : styleSub === 'paper' ? '纸纹与色' : '画框比例';

    $$('#protectSeg button').forEach(function (btn) {
      var on = btn.getAttribute('data-protect') === wm.protect;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    if (dom.wmOpacity) {
      var op = Math.round(wm.opacity * 100);
      setRange(dom.wmOpacity, op, dom.wmOpacityVal, op + '%');
    }

    $$('.tex-card', dom.textureGrid).forEach(function (btn) {
      var on = btn.getAttribute('data-texture') === f.texture;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var texOpt = TEXTURE_OPTIONS.filter(function (t) { return t.id === f.texture; })[0];
    if (dom.textureName) dom.textureName.textContent = texOpt ? texOpt.label : '跟随模板';
    if (dom.textureStrength) {
      var ts = Math.round(f.textureStrength * 100);
      setRange(dom.textureStrength, ts, dom.textureStrengthVal, ts + '%');
    }

    $$('.fs-card', dom.frameStyleGrid).forEach(function (btn) {
      var on = btn.getAttribute('data-fstyle') === f.outline;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var fOpt = FRAME_STYLE_OPTIONS.filter(function (o) { return o.id === f.outline; })[0];
    if (dom.frameStyleName) dom.frameStyleName.textContent = fOpt && f.outline !== 'auto' ? fOpt.label : '跟随模板';

    $$('#shapeSeg button').forEach(function (btn) {
      var on = btn.getAttribute('data-shape') === (f.shape || 'round');
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    if (dom.blurBgBtn) {
      dom.blurBgBtn.classList.toggle('is-active', !!f.blurBg);
      dom.blurBgBtn.setAttribute('aria-pressed', f.blurBg ? 'true' : 'false');
    }
    $$('#qualitySeg button').forEach(function (btn) {
      var on = btn.getAttribute('data-quality') === (f.quality || 'flat');
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function syncContentUI() {
    var c = state.content.slots;
    if (dom.slotTlVal) {
      dom.slotTlVal.textContent = SLOT_LABELS[c.tl] || '不显示';
      dom.slotBlVal.textContent = SLOT_LABELS[c.bl] || '不显示';
      dom.slotTrVal.textContent = SLOT_LABELS[c.tr] || '不显示';
      dom.slotBrVal.textContent = SLOT_LABELS[c.br] || '不显示';
      var n = ['tl', 'bl', 'tr', 'br'].filter(function (k) { return c[k] && c[k] !== 'none'; }).length;
      dom.slotState.textContent = n + ' 项';
      $$('.slot-item', dom.slotMap).forEach(function (btn) {
        var k = btn.getAttribute('data-slot');
        btn.classList.toggle('is-empty', !c[k] || c[k] === 'none');
        btn.classList.toggle('is-active', activeSlot === k && dom.slotSheet && !dom.slotSheet.hidden);
      });
    }
    var wm = state.wm;
    var parts = [];
    if (wm.title && String(wm.title).trim()) parts.push(String(wm.title).trim());
    ['focal', 'equiv', 'aperture', 'shutter', 'iso'].forEach(function (k) {
      var it = wm.params[k];
      if (it && it.on && String(it.value || '').trim()) parts.push(String(it.value).trim());
    });
    if (dom.metaSummary) {
      dom.metaSummary.textContent = parts.length ? parts.join(' · ') : '机型 · 焦距 · 光圈 · 快门 · ISO';
      dom.metaSummary.classList.toggle('is-empty', !parts.length);
    }
    if (dom.metaHint) {
      var needFill = !!state.photo && (parts.length < 2);
      dom.metaHint.hidden = !needFill;
    }
    if (dom.dividerSwitch) dom.dividerSwitch.setAttribute('aria-checked', state.content.divider ? 'true' : 'false');
    var sh = wm.params.shutter && wm.params.shutter.value ? String(wm.params.shutter.value).trim() : '';
    $$('#shutterChips button').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-shutter') === sh);
    });
  }

  /* ---------------- 底部弹层（拍摄参数 / 内容槽位 / 导出设置） ---------------- */

  var sheetOpenEl = null;

  function openSheet(el) {
    if (!el || modalOpen) return;
    modalOpen = true;
    lastFocus = document.activeElement;
    sheetOpenEl = el;
    el.hidden = false;
    document.body.classList.add('modal-open');
    el.querySelectorAll('.sheet-body')[0] && (el.querySelectorAll('.sheet-body')[0].scrollTop = 0);
  }

  function closeSheet(el) {
    if (!el) return;
    el.hidden = true;
    if (sheetOpenEl === el) {
      sheetOpenEl = null;
      modalOpen = false;
      document.body.classList.remove('modal-open');
    }
    if (lastFocus && typeof lastFocus.focus === 'function') {
      try { lastFocus.focus(); } catch (err) { /* ignore */ }
    }
  }

  function openMetaSheet() {
    if (!dom.metaSheet) return;
    syncWmUI();
    openSheet(dom.metaSheet);
  }

  function openSlotSheet(key) {
    if (!SLOT_NAMES[key]) return;
    activeSlot = key;
    dom.slotSheetTitle.textContent = SLOT_NAMES[key] + '内容';
    $$('.option-item', dom.slotOptions).forEach(function (b) {
      var on = b.getAttribute('data-slot-val') === state.content.slots[key];
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    openSheet(dom.slotSheet);
    syncContentUI();
  }

  function selectSlotVal(val) {
    if (SLOT_KEYS.indexOf(val) < 0 || !activeSlot) return;
    state.content.slots[activeSlot] = val;
    closeSheet(dom.slotSheet);
    syncContentUI();
    requestRender();
    scheduleSave();
  }

  /* ---------------- 撤销 ---------------- */

  function syncUndoBtn() {
    if (dom.undoBtn) dom.undoBtn.disabled = undoStack.length === 0;
  }

  function resetHistory() {
    undoStack = [];
    try { committedSnap = JSON.stringify(snapshotState()); } catch (err) { committedSnap = null; }
    syncUndoBtn();
  }

  function commitHistory() {
    var snap;
    try { snap = JSON.stringify(snapshotState()); } catch (err) { return; }
    if (committedSnap === null) { committedSnap = snap; return; }
    if (snap === committedSnap) return;
    undoStack.push(committedSnap);
    if (undoStack.length > 40) undoStack.shift();
    committedSnap = snap;
    syncUndoBtn();
  }

  function undoLast() {
    if (!undoStack.length) { toast('没有可撤销的操作'); return; }
    var prev = undoStack.pop();
    var snap;
    try { snap = JSON.parse(prev); } catch (err) { return; }
    applySnapshot(state, snap);
    committedSnap = prev;
    syncUndoBtn();
    syncFrameUI();
    syncWmUI();
    syncLayoutUI();
    syncStyleUI();
    syncExportUI();
    syncZoomUI();
    syncContentUI();
    requestRender();
    scheduleDraftSave();
    toast('已撤销上一步');
  }

  /* ======================================================================
     状态变更：相框 / 水印 / 导出
     ====================================================================== */

  function applyMineTemplateData(p) {
    var d = p.data || {};
    if (d.layout && typeof d.layout === 'object') {
      ['zone', 'mark', 'markIn', 'text', 'textIn'].forEach(function (k) {
        if (typeof d.layout[k] === 'string') state.layout[k] = d.layout[k];
      });
      ['hWidth', 'hPos', 'vPos'].forEach(function (k) { if (isNum(d.layout[k])) state.layout[k] = d.layout[k]; });
    }
    if (d.content && typeof d.content === 'object') {
      if (d.content.slots) {
        ['tl', 'bl', 'tr', 'br'].forEach(function (k) { if (SLOT_KEYS.indexOf(d.content.slots[k]) >= 0) state.content.slots[k] = d.content.slots[k]; });
      }
      state.content.divider = d.content.divider === true;
    }
    if (d.wm && typeof d.wm === 'object') {
      if (JY.WM_STYLES[d.wm.style]) state.wm.style = d.wm.style;
      if (['auto', 'ink', 'cream', 'orange'].indexOf(d.wm.ink) >= 0) state.wm.ink = d.wm.ink;
      if (isNum(d.wm.size)) state.wm.size = clampNum(d.wm.size, 0.8, 1.3);
      state.wm.titleFont = (typeof d.wm.titleFont === 'string') ? d.wm.titleFont : 'auto';
      state.wm.specFont = (typeof d.wm.specFont === 'string') ? d.wm.specFont : 'auto';
      if (PROTECT_OPTIONS.some(function (o) { return o.id === d.wm.protect; })) state.wm.protect = d.wm.protect;
      if (isNum(d.wm.opacity)) state.wm.opacity = clampNum(d.wm.opacity, 0.3, 1);
    }
  }

  function applyPresetConfig(id) {
    var p = JY.PRESETS[id];
    if (!p) return;
    var prev = state.frame || {};
    var keepShape = prev.shape || 'round';
    var keepBlur = !!prev.blurBg;
    state.frame = frameFromPreset(id);
    if (p.mine && p.data) {
      applyMineTemplateData(p);
      return;
    }
    // 保留用户选过的画框形状 / 模糊背景，模板只决定相纸、留白与质感
    if (keepShape === 'square' || keepShape === 'round' || keepShape === 'circle') state.frame.shape = keepShape;
    state.frame.blurBg = keepBlur && state.frame.shape !== 'square';
    if (p.group === 'inside') {
      var layIn = { zone: 'inside', mark: 'none', markIn: 'none', text: 'classic', textIn: 'simple-left', hWidth: 100, hPos: 0, vPos: 100 };
      if (p.layout) Object.keys(layIn).forEach(function (k) { if (p.layout[k] !== undefined) layIn[k] = p.layout[k]; });
      state.layout = layIn;
      if (p.wm) {
        if (JY.WM_STYLES[p.wm.style]) state.wm.style = p.wm.style;
        if (PROTECT_OPTIONS.some(function (o) { return o.id === p.wm.protect; })) state.wm.protect = p.wm.protect;
        if (['auto', 'ink', 'cream', 'orange'].indexOf(p.wm.ink) >= 0) state.wm.ink = p.wm.ink;
        if (isNum(p.wm.opacity)) state.wm.opacity = clampNum(p.wm.opacity, 0.3, 1);
      }
      state.wm.titleFont = 'auto';
      state.wm.specFont = 'auto';
    } else if (state.layout.zone === 'inside') {
      state.layout.zone = 'outside';
    }
  }

  function selectPreset(id) {
    if (!JY.PRESETS[id]) return;
    applyPresetConfig(id);
    syncFrameUI();
    syncWmUI();
    syncLayoutUI();
    syncStyleUI();
    syncContentUI();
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

  function syncFrameUI() {
    var f = state.frame;

    updatePresetIndicator();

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
    if (dom.textureName) syncStyleUI();
  }

  function updatePresetIndicator() {
    var f = state.frame;
    if (dom.presetGroups) {
      $$('.preset-card', dom.presetGroups).forEach(function (btn) {
        var active = btn.getAttribute('data-preset') === f.preset;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
    }
    var presetName = JY.PRESETS[f.preset] ? JY.PRESETS[f.preset].name : '自定义';
    if (dom.presetState) dom.presetState.textContent = presetName;
    if (dom.topPresetName) dom.topPresetName.textContent = state.photo ? presetName : 'LINKS';
    if (dom.topPresetDot) dom.topPresetDot.hidden = !state.photo || f.preset !== 'custom';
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

    $$('.ink-chip', dom.inkRow).forEach(function (btn) {
      var active = btn.getAttribute('data-ink') === wm.ink;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    setRange(dom.wmSize, wm.size * 100, dom.wmSizeVal, Math.round(wm.size * 100) + '%');

    var titleFont = wm.titleFont || 'auto';
    var specFont = wm.specFont || 'auto';
    var sameFont = titleFont === specFont;
    $$('.font-chip', dom.fontRow).forEach(function (btn) {
      var active = sameFont && btn.getAttribute('data-font') === titleFont;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    $$('.font-chip', dom.titleFontRow).forEach(function (btn) {
      var active = btn.getAttribute('data-font') === titleFont;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    $$('.font-chip', dom.specFontRow).forEach(function (btn) {
      var active = btn.getAttribute('data-font') === specFont;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    if (dom.fontSplit) dom.fontSplit.hidden = !fontSplitOpen;
    if (dom.fontSplitToggle) {
      dom.fontSplitToggle.setAttribute('aria-expanded', fontSplitOpen ? 'true' : 'false');
      dom.fontSplitToggle.classList.toggle('is-open', fontSplitOpen);
      dom.fontSplitToggle.classList.toggle('is-split', !sameFont);
      dom.fontSplitToggle.textContent = fontSplitOpen ? '收起分别设置' : (sameFont ? '分别设置机型与参数字体' : '机型与参数已分别设置 · 展开');
    }
    if (dom.metaSummary) syncContentUI();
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
    wm.brand = info.brandName ? String(info.brandName).trim().slice(0, 20) : '';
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
    dom.app.classList.add('has-photo');
    renderPhotoStrip();
    updatePresetIndicator();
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
        size: file.size || 0, url: url, exifCount: 0,
        file: file, draftId: opts.draftId || null, draftStored: !!opts.draftId
      };

      resetView(false);
      var info = JY.formatExif(result.parsed.tags);
      var count = countExifFields(info);
      state.photo.exifCount = count;
      resetWatermarkForExif(info);
      // 启动时自动恢复草稿：若偏好比草稿更新，说明草稿快照已过期，保留较新的偏好
      var staleSnap = opts.snapshotIfNewer && prefsSavedAt > (+opts.snapshotAt || 0) + 30;
      if (opts.snapshot && !staleSnap) applySnapshot(state, opts.snapshot);

      showPhotoUI();
      syncZoomUI();
      syncWmUI();
      syncExportUI();
      syncFrameUI();
      syncLayoutUI();
      syncStyleUI();
      syncContentUI();
      resetHistory();
      updateExifNote(info, count, true);
      requestRender();
      updateDraftNowUI();
      if (currentTab === 'saved') renderDraftPanel();

      if (firstLoad && !opts.keepTab) activateTab('frame', { keepClosed: true });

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
    scheduleDraftSave();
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

    var hr = JY.getSceneRatio ? JY.getSceneRatio(state) : JY.getHeightRatio(state);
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
      var blurOn = JY.blurActive && JY.blurActive(state);
      if (JY.drawScene) JY.drawScene(ctx, state, wpx);
      else JY.drawFrame(ctx, state, wpx);
      previewMeta = {
        wcss: wcss, hcss: hcss, wpx: wpx, hpx: hpx,
        wf: blurOn ? wpx / (1 + (JY.BLUR_PAD || 0) * 2) : wpx
      };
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
    var g = JY.getGeometry(state, previewMeta.wf || previewMeta.wcss);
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
  var TIP_NATIVE = '成片已直接写入系统相册「最近项目」，不需要再点其他按钮。';
  var TIP_NATIVE_SHARE = '点「保存到相册」后，在系统面板选择「存储图像」即可写入相册。';

  /** 仅在 Capacitor 原生容器里返回桥对象；普通浏览器返回 null。 */
  function getNativeBridge() {
    var b = window.JYNative;
    try {
      if (!b || typeof b.isNative !== 'function' || !b.isNative()) return null;
      if (typeof b.saveToAlbum === 'function' || typeof b.saveAndShare === 'function') return b;
      return null;
    } catch (err) {
      return null;
    }
  }

  function nativeSaveErrorText(err) {
    var msg = String((err && (err.message || err)) || '');
    if (/PERMISSION|权限|denied/i.test(msg)) {
      return '没有相册写入权限：请到 设置 → LINKS → 照片，允许「添加照片」后再试。';
    }
    if (/unimplemented|not implemented|not available/i.test(msg)) {
      return '当前版本不支持直接保存，请改用系统面板保存。';
    }
    return '直接保存没有成功，请点「保存到相册」再试一次，或检查存储空间。';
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
        var baseInfo = formatInt(result.width) + ' × ' + formatInt(result.height) + ' px  ·  ' +
          formatBytes(result.blob.size) + '  ·  ' + (result.format === 'jpeg' ? 'JPG' : 'PNG');
        dom.modalInfo.textContent = baseInfo;
        var nativeBridge = getNativeBridge();
        dom.downloadBtn.disabled = false;
        dom.downloadBtnLabel.textContent = nativeBridge ? '保存到相册' : '保存图片';
        dom.modalTip.textContent = nativeBridge ? TIP_NATIVE : TIP_WEB;
        dom.shareBtn.hidden = nativeBridge ? true : !canShareCurrent();
        if (nativeBridge && typeof nativeBridge.saveToAlbum === 'function') {
          // 原生 App：冲洗完成后直接写入系统相册，不弹系统分享面板
          autoSaveExportToAlbum(nativeBridge, seq, baseInfo);
        } else if (nativeBridge) {
          dom.modalTip.textContent = TIP_NATIVE_SHARE;
        }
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

  /** 原生 App 导出完成后：直接写入系统相册（PHPhotoLibrary），无需跳转系统保存面板。 */
  function autoSaveExportToAlbum(bridge, seq, baseInfo) {
    if (!currentExport) return;
    var exp = currentExport;
    dom.downloadBtn.disabled = true;
    dom.downloadBtnLabel.textContent = '正在保存到相册…';
    dom.modalTitle.textContent = '正在保存到相册';
    dom.modalTip.textContent = '正在直接写入系统相册，无需其他操作…';
    dom.shareBtn.hidden = true;
    blobToBase64(exp.blob).then(function (base64) {
      return bridge.saveToAlbum({ filename: exp.filename, base64: base64 });
    }).then(function () {
      if (seq !== exportSeq || exp !== currentExport) return;
      dom.modalTitle.textContent = '已保存到相册';
      dom.modalInfo.textContent = baseInfo + '  ·  已存入相册';
      dom.downloadBtn.disabled = false;
      dom.downloadBtnLabel.textContent = '再保存一次';
      dom.modalTip.textContent = TIP_NATIVE;
      dom.shareBtn.hidden = true;
      toast('已直接保存到系统相册');
    }).catch(function (err) {
      if (window.console && console.warn) console.warn('[LINKS] 直接保存到相册失败：', err);
      if (seq !== exportSeq || exp !== currentExport) return;
      var msg = String((err && (err.message || err)) || '');
      dom.modalTitle.textContent = '照片冲洗完成';
      dom.modalInfo.textContent = baseInfo;
      dom.downloadBtn.disabled = false;
      dom.downloadBtnLabel.textContent = '保存到相册';
      dom.shareBtn.hidden = true;
      if (/unimplemented|not implemented|not available/i.test(msg) && typeof bridge.saveAndShare === 'function') {
        dom.modalTip.textContent = TIP_NATIVE_SHARE;
        return;
      }
      dom.modalTip.textContent = nativeSaveErrorText(err);
      errorToast(nativeSaveErrorText(err), 4600);
    });
  }

  /** 旧版原生桥（没有直接保存插件）：写缓存后调起系统分享面板，用户选「存储图像」写入相册。 */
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
      else if (res && res.saved) {
        dom.modalTitle.textContent = '已保存到相册';
        dom.modalTip.textContent = TIP_NATIVE;
        dom.downloadBtnLabel.textContent = '再保存一次';
      }
    }).catch(function (err) {
      if (window.console && console.warn) console.warn('[LINKS] 保存到相册失败：', err);
      dom.downloadBtnLabel.textContent = '保存到相册';
      errorToast(nativeSaveErrorText(err), 3800);
    }).then(function () {
      nativeSaving = false;
      dom.downloadBtn.disabled = false;
    });
  }

  function downloadCurrent() {
    if (!currentExport) return;
    var bridge = getNativeBridge();
    if (bridge) {
      if (typeof bridge.saveToAlbum === 'function') {
        if (nativeSaving) return;
        nativeSaving = true;
        var exp = currentExport;
        dom.downloadBtn.disabled = true;
        dom.downloadBtnLabel.textContent = '正在保存到相册…';
        blobToBase64(exp.blob).then(function (base64) {
          return bridge.saveToAlbum({ filename: exp.filename, base64: base64 });
        }).then(function () {
          dom.downloadBtnLabel.textContent = '再保存一次';
          dom.modalTitle.textContent = '已保存到相册';
          dom.modalTip.textContent = TIP_NATIVE;
          dom.modalInfo.textContent = dom.modalInfo.textContent.replace(/\s*·\s*已存入相册$/, '') + '  ·  已存入相册';
          toast('已保存到系统相册');
        }).catch(function (err) {
          if (window.console && console.warn) console.warn('[LINKS] 保存到相册失败：', err);
          dom.downloadBtnLabel.textContent = '保存到相册';
          dom.modalTip.textContent = nativeSaveErrorText(err);
          errorToast(nativeSaveErrorText(err), 4600);
        }).then(function () {
          nativeSaving = false;
          dom.downloadBtn.disabled = false;
        });
        return;
      }
      saveCurrentNative(bridge);
      return;
    }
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
    if (bridge) { downloadCurrent(); return; }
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

  function activateTab(name, opts) {
    if (TAB_ORDER.indexOf(name) === -1) return;
    var prev = currentTab;
    var dir = opts && opts.dir;
    if (!dir && prev && prev !== name) {
      dir = TAB_ORDER.indexOf(name) > TAB_ORDER.indexOf(prev) ? 'next' : 'prev';
    }
    if (prev === name && currentTab === name) {
      // 重复点击当前标签不重播动画
      dir = null;
    }
    currentTab = name;
    $$('.tab', dom.tabs).forEach(function (btn) {
      var active = btn.getAttribute('data-tab') === name;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
      btn.tabIndex = active ? 0 : -1;
    });
    $$('.tab-panel', dom.tabScroll).forEach(function (panel) {
      var on = panel.getAttribute('data-panel') === name;
      panel.classList.toggle('is-active', on);
      panel.classList.remove('from-left', 'from-right');
      if (on && dir) panel.classList.add(dir === 'next' ? 'from-right' : 'from-left');
    });
    dom.tabScroll.scrollTop = 0;
    dom.tabScroll.scrollLeft = 0;
    if (name === 'saved') renderDraftPanel();
    if (name === 'layout') syncLayoutUI();
    if (name === 'style') syncStyleUI();
    if (name === 'content') syncContentUI();
    if (name === 'frame') requestAnimationFrame(function () { renderPresetPanel(); });
    if (isSheetLayout() && sheetMode === 'closed' && !(opts && opts.keepClosed)) {
      setSheetMode('split', true);
    }
  }

  /* ---------------- 标签页左右滑动切换 ---------------- */

  var tabSwipe = null;

  function activeTabPanel() {
    return dom.tabScroll ? dom.tabScroll.querySelector('.tab-panel.is-active') : null;
  }

  function onTabSwipeDown(e) {
    if (modalOpen) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    var t = e.target;
    if (t && t.closest && t.closest('input, textarea, select, .range, .switch, .preset-cat:not(.is-open) .preset-grid')) return;
    if (tabSwipe) return;
    tabSwipe = {
      id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0,
      active: false, panel: activeTabPanel()
    };
  }

  function onTabSwipeMove(e) {
    var sw = tabSwipe;
    if (!sw || e.pointerId !== sw.id) return;
    var dx = e.clientX - sw.x;
    var dy = e.clientY - sw.y;
    if (!sw.active) {
      if (Math.abs(dx) < 12) return;
      if (Math.abs(dx) < Math.abs(dy) * 1.35) {
        tabSwipe = null;
        return;
      }
      // 已经在第一页继续向右滑 / 最后一页继续向左滑：只做轻微回弹
      sw.active = true;
      if (sw.panel) sw.panel.classList.add('is-swiping');
    }
    sw.dx = dx;
    sw.dy = dy;
    if (sw.panel) {
      var idx = TAB_ORDER.indexOf(currentTab);
      var blocked = (dx > 0 && idx === 0) || (dx < 0 && idx === TAB_ORDER.length - 1);
      var shift = dx * (blocked ? 0.08 : 0.24);
      sw.panel.style.transform = 'translateX(' + shift.toFixed(1) + 'px)';
      sw.panel.style.opacity = String(Math.max(0.55, 1 - Math.abs(shift) / 300));
    }
  }

  function onTabSwipeUp(e) {
    var sw = tabSwipe;
    if (!sw || (e && e.pointerId !== undefined && e.pointerId !== sw.id)) return;
    tabSwipe = null;
    if (!sw.active) return;
    var panel = sw.panel;
    if (panel) {
      panel.classList.remove('is-swiping');
      panel.style.transform = '';
      panel.style.opacity = '';
    }
    // 滑动过程中松手不要误触卡片 / 按钮
    var swallow = function (ev) { ev.preventDefault(); ev.stopPropagation(); };
    dom.tabScroll.addEventListener('click', swallow, true);
    setTimeout(function () { dom.tabScroll.removeEventListener('click', swallow, true); }, 70);
    var threshold = Math.min(72, Math.max(46, (dom.tabScroll.clientWidth || 360) * 0.14));
    if (Math.abs(sw.dx) < threshold) return;
    var idx = TAB_ORDER.indexOf(currentTab);
    var next = sw.dx < 0 ? idx + 1 : idx - 1;
    if (next < 0 || next >= TAB_ORDER.length) return;
    activateTab(TAB_ORDER[next], { dir: sw.dx < 0 ? 'next' : 'prev' });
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
     移动端底部面板：三档吸附（收起 / 默认 / 面板到顶）
     - 向下拖：收起只看预览
     - 向上拖到顶：面板滑到最上方，只保留顶部品牌栏，露出最多设置
     - 上方预览随面板高度实时放大缩小
     ====================================================================== */

  var SHEET_MQ = '(max-width: 900px) and (min-height: 541px)';
  var sheetDrag = null;
  var sheetMode = 'closed'; // 'closed' 只看预览与底部菜单 | 'split' 默认展开 | 'full' 面板到顶
  var sheetAnimatingTimer = 0;
  var safeProbe = null;

  function isSheetLayout() {
    return !!(window.matchMedia && window.matchMedia(SHEET_MQ).matches);
  }

  function safeInset(side) {
    if (!safeProbe) {
      safeProbe = document.createElement('div');
      safeProbe.setAttribute('aria-hidden', 'true');
      safeProbe.style.cssText = 'position:fixed;left:0;bottom:0;width:1px;height:0;visibility:hidden;pointer-events:none;padding-bottom:env(safe-area-inset-bottom);padding-top:env(safe-area-inset-top);';
      document.body.appendChild(safeProbe);
    }
    var v = parseFloat(window.getComputedStyle(safeProbe)['padding' + (side === 'top' ? 'Top' : 'Bottom')]);
    return isFinite(v) ? v : 0;
  }

  function sheetBounds() {
    var H = dom.app.clientHeight || window.innerHeight || 0;
    var full = Math.max(46, 50 + safeInset('top')); // 面板到顶时预览只剩一条顶部栏
    var base = H * (dom.app.classList.contains('is-portrait') ? 0.55 : 0.48);
    base = Math.min(540, Math.max(308, base));
    base = Math.min(base, Math.max(220, H - 170));
    var max = H; // 收起：预览铺满整屏，底部只留悬浮菜单栏
    return { H: H, max: max, base: base, full: full };
  }

  function sheetFade(stageH, b) {
    var visible = b.H - stageH;
    var start = 46, span = 140;
    var f = (visible - start) / span;
    return Math.max(0.35, Math.min(1, f));
  }

  function setSheetMode(mode, animate) {
    if (!isSheetLayout()) return;
    if (mode !== 'full' && mode !== 'closed') mode = 'split';
    sheetMode = mode;
    clearTimeout(sheetAnimatingTimer);
    dom.app.classList.remove('is-sheet-dragging', 'is-sheet-compact');
    if (animate) {
      dom.app.classList.add('is-sheet-animating');
      sheetAnimatingTimer = setTimeout(function () {
        dom.app.classList.remove('is-sheet-animating');
      }, 340);
    }
    dom.stage.style.height = '';
    dom.panel.style.removeProperty('--sheet-fade');
    dom.panel.style.marginTop = '';
    dom.app.classList.toggle('is-sheet-closed', sheetMode === 'closed');
    dom.app.classList.toggle('is-sheet-full', sheetMode === 'full');
    if (dom.sheetHandle) {
      dom.sheetHandle.setAttribute('aria-valuenow', sheetMode === 'closed' ? '100' : sheetMode === 'full' ? '55' : '0');
      var hint = dom.sheetHandle.querySelector('.sheet-peek-label');
      if (hint) hint.textContent = sheetMode === 'split' ? '下滑收起 · 上滑到顶' : '';
    }
  }

  function syncSheetLayout() {
    if (!isSheetLayout()) {
      sheetDrag = null;
      sheetMode = 'split';
      dom.app.classList.remove('is-sheet-closed', 'is-sheet-full', 'is-sheet-dragging', 'is-sheet-animating', 'is-sheet-compact');
      dom.stage.style.height = '';
      dom.panel.style.removeProperty('--sheet-fade');
      dom.panel.style.marginTop = '';
      if (dom.sheetHandle) dom.sheetHandle.setAttribute('aria-valuenow', '0');
      return;
    }
    dom.app.classList.toggle('is-sheet-closed', sheetMode === 'closed');
    dom.app.classList.toggle('is-sheet-full', sheetMode === 'full');
  }

  function startSheetPointer(e, source) {
    if (!isSheetLayout() || modalOpen) return false;
    if (sheetMode === 'closed' && source === 'tabs') return false;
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
    if (sheetMode === 'closed') return;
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
      dom.app.classList.remove('is-sheet-full', 'is-sheet-closed');
      if (d.source === 'tabs') {
        try { dom.tabs.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      }
    }
    if (e.cancelable) e.preventDefault();
    var b = d.bounds;
    var h = Math.max(b.full, Math.min(b.max, d.startH + dy));
    d.lastH = h;
    dom.stage.style.height = h + 'px';
    var f = sheetFade(h, b);
    // 面板与预览的重叠量随预览收起一起衰减，拖到顶时不再盖住顶部栏
    dom.panel.style.marginTop = (-22 * f).toFixed(2) + 'px';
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
        setSheetMode(sheetMode === 'split' || sheetMode === 'full' ? 'closed' : 'split', true);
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
    var closeLine = b.base + (b.max - b.base) * 0.42;
    var fullLine = b.base - (b.base - b.full) * 0.34;
    if (h >= closeLine) setSheetMode('closed', true);
    else if (h <= fullLine) setSheetMode('full', true);
    else setSheetMode('split', true);
  }

  /* ======================================================================
     自动存档：把正在编辑的照片（原图 + 相框 + 水印 + 构图）存进本机 IndexedDB
     ====================================================================== */

  function openDraftDb() {
    if (draftDbPromise) return draftDbPromise;
    draftDbPromise = new Promise(function (resolve, reject) {
      if (!window.indexedDB) { reject(new Error('IndexedDB unavailable')); return; }
      var req;
      try { req = window.indexedDB.open(DRAFT_DB, 1); } catch (err) { reject(err); return; }
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains(DRAFT_STORE_META)) db.createObjectStore(DRAFT_STORE_META, { keyPath: 'id' });
        if (!db.objectStoreNames.contains(DRAFT_STORE_FILE)) db.createObjectStore(DRAFT_STORE_FILE);
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error || new Error('无法打开存档数据库')); };
    }).catch(function (err) {
      draftDbPromise = null;
      throw err;
    });
    return draftDbPromise;
  }

  function draftGetAllMeta() {
    return openDraftDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(DRAFT_STORE_META, 'readonly');
        var req = tx.objectStore(DRAFT_STORE_META).getAll();
        req.onsuccess = function () { resolve(req.result || []); };
        req.onerror = function () { reject(req.error); };
      });
    });
  }

  function draftGetFile(id) {
    return openDraftDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(DRAFT_STORE_FILE, 'readonly');
        var req = tx.objectStore(DRAFT_STORE_FILE).get(id);
        req.onsuccess = function () { resolve(req.result || null); };
        req.onerror = function () { reject(req.error); };
      });
    });
  }

  function draftPut(meta, fileBlob) {
    return openDraftDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction([DRAFT_STORE_META, DRAFT_STORE_FILE], 'readwrite');
        tx.objectStore(DRAFT_STORE_META).put(meta);
        if (fileBlob) tx.objectStore(DRAFT_STORE_FILE).put(fileBlob, meta.id);
        tx.oncomplete = function () { resolve(true); };
        tx.onerror = function () { reject(tx.error || new Error('写入存档失败')); };
        tx.onabort = function () { reject(tx.error || new Error('写入存档被中止')); };
      });
    });
  }

  function draftDelete(id) {
    return openDraftDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction([DRAFT_STORE_META, DRAFT_STORE_FILE], 'readwrite');
        tx.objectStore(DRAFT_STORE_META).delete(id);
        tx.objectStore(DRAFT_STORE_FILE).delete(id);
        tx.oncomplete = function () { resolve(true); };
        tx.onerror = function () { reject(tx.error || new Error('删除存档失败')); };
      });
    });
  }

  function findDraftMeta(id) {
    if (!id) return null;
    for (var i = 0; i < draftMetas.length; i++) {
      if (draftMetas[i].id === id) return draftMetas[i];
    }
    return null;
  }

  function refreshDraftMetas() {
    return draftGetAllMeta().then(function (list) {
      list.sort(function (a, b) { return (b.updatedAt || 0) - (a.updatedAt || 0); });
      draftMetas = list;
      return draftMetas;
    }).catch(function () {
      draftMetas = [];
      return draftMetas;
    });
  }

  function pruneDrafts() {
    if (draftMetas.length <= DRAFT_MAX) return Promise.resolve();
    var extra = draftMetas.slice(DRAFT_MAX);
    return Promise.all(extra.map(function (m) {
      return draftDelete(m.id).catch(function () { /* ignore */ });
    })).then(refreshDraftMetas);
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (ch) {
      return ch === '&' ? '&amp;' : ch === '<' ? '&lt;' : ch === '>' ? '&gt;' : ch === '"' ? '&quot;' : '&#39;';
    });
  }

  function formatStamp(ts) {
    if (!ts) return '';
    var d = new Date(ts);
    function pad(n) { return ('0' + n).slice(-2); }
    var now = new Date();
    var time = pad(d.getHours()) + ':' + pad(d.getMinutes());
    if (d.toDateString() === now.toDateString()) return '今天 ' + time;
    return (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + time;
  }

  function snapshotState() {
    var params = {};
    PARAM_DEFS.forEach(function (def) {
      var item = state.wm.params[def.key] || {};
      params[def.key] = { on: !!item.on, value: typeof item.value === 'string' ? item.value : '' };
    });
    return {
      frame: {
        preset: state.frame.preset, paper: state.frame.paper, margin: state.frame.margin,
        top: state.frame.top, bottom: state.frame.bottom, radius: state.frame.radius,
        grain: state.frame.grain, typeScale: state.frame.typeScale, accent: state.frame.accent,
        alpha: state.frame.alpha, inkDark: state.frame.inkDark, deco: cloneDeco(state.frame.deco),
        outline: state.frame.outline, shape: state.frame.shape, blurBg: state.frame.blurBg,
        texture: state.frame.texture, textureStrength: state.frame.textureStrength,
        quality: state.frame.quality || 'flat'
      },
      crop: { ratio: state.crop.ratio },
      view: { zoom: state.view.zoom, panX: state.view.panX, panY: state.view.panY },
      wm: {
        style: state.wm.style, align: state.wm.align, size: state.wm.size, ink: state.wm.ink,
        titleFont: state.wm.titleFont, specFont: state.wm.specFont, brand: state.wm.brand || '',
        protect: state.wm.protect, opacity: state.wm.opacity,
        title: state.wm.title || '', captionOn: !!state.wm.captionOn, caption: state.wm.caption || '',
        params: params
      },
      layout: {
        zone: state.layout.zone, mark: state.layout.mark, markIn: state.layout.markIn,
        text: state.layout.text, textIn: state.layout.textIn,
        hWidth: state.layout.hWidth, hPos: state.layout.hPos, vPos: state.layout.vPos
      },
      content: {
        slots: { tl: state.content.slots.tl, bl: state.content.slots.bl, tr: state.content.slots.tr, br: state.content.slots.br },
        divider: !!state.content.divider
      },
      dateStamp: { on: !!state.dateStamp.on, text: state.dateStamp.text || '' },
      exp: { bg: state.exp.bg, format: state.exp.format, longEdge: state.exp.longEdge }
    };
  }

  function applySnapshot(s, snap) {
    if (!snap || typeof snap !== 'object') return;
    applyPrefs(s, snap);
    if (snap.frame && typeof snap.frame === 'object') {
      if (isNum(snap.frame.alpha)) s.frame.alpha = clampNum(snap.frame.alpha, 0.15, 1);
      if (snap.frame.inkDark === true) s.frame.inkDark = true;
    }
    if (snap.wm && typeof snap.wm === 'object') {
      if (typeof snap.wm.title === 'string') s.wm.title = snap.wm.title.slice(0, 80);
      if (typeof snap.wm.brand === 'string') s.wm.brand = snap.wm.brand.slice(0, 20);
      s.wm.captionOn = snap.wm.captionOn === true;
      if (typeof snap.wm.caption === 'string') s.wm.caption = snap.wm.caption.slice(0, 60);
      if (snap.wm.params && typeof snap.wm.params === 'object') {
        PARAM_DEFS.forEach(function (def) {
          var it = snap.wm.params[def.key];
          if (it && typeof it === 'object') {
            s.wm.params[def.key] = { on: !!it.on, value: typeof it.value === 'string' ? it.value.slice(0, 60) : '' };
          }
        });
      }
    }
    if (snap.dateStamp && typeof snap.dateStamp === 'object') {
      s.dateStamp.on = !!snap.dateStamp.on;
      s.dateStamp.text = typeof snap.dateStamp.text === 'string' ? snap.dateStamp.text.slice(0, 20) : '';
    }
    if (snap.view && typeof snap.view === 'object') {
      if (isNum(snap.view.zoom)) s.view.zoom = Math.min(2.5, Math.max(1, snap.view.zoom));
      if (isNum(snap.view.panX)) s.view.panX = Math.min(1, Math.max(-1, snap.view.panX));
      if (isNum(snap.view.panY)) s.view.panY = Math.min(1, Math.max(-1, snap.view.panY));
    }
  }

  function makeDraftThumb() {
    try {
      var res = JY.renderExport(state, 360, 'jpeg', 'cream');
      return res.canvas.toDataURL('image/jpeg', 0.74);
    } catch (err) {
      return '';
    }
  }

  function prepareDraftFile(p) {
    var f = p.file;
    if (f && f.size <= 30 * 1024 * 1024) return Promise.resolve(f);
    return new Promise(function (resolve) {
      try {
        var iw = p.img.width || p.width;
        var ih = p.img.height || p.height;
        var scale = Math.min(1, 3600 / Math.max(iw, ih));
        var c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(iw * scale));
        c.height = Math.max(1, Math.round(ih * scale));
        c.getContext('2d').drawImage(p.img, 0, 0, c.width, c.height);
        if (c.toBlob) {
          c.toBlob(function (b) { resolve(b || f || null); }, 'image/jpeg', 0.92);
        } else {
          resolve(f || null);
        }
      } catch (err) {
        resolve(f || null);
      }
    });
  }

  function scheduleDraftSave() {
    if (!autoSaveOn || draftRestoring || !state.photo) return;
    clearTimeout(draftTimer);
    draftTimer = setTimeout(function () { saveDraftNow(false); }, 900);
  }

  function saveDraftNow(manual) {
    if (!manual && (!autoSaveOn || draftRestoring)) return Promise.resolve(false);
    if (!state.photo) {
      if (manual) toast('先选一张照片再保存');
      return Promise.resolve(false);
    }
    if (draftSaving) {
      draftQueued = true;
      if (manual) toast('正在保存，请稍候');
      return Promise.resolve(false);
    }
    clearTimeout(draftTimer);
    draftSaving = true;
    var p = state.photo;
    if (!p.draftId) p.draftId = 'd-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 1679616).toString(36);
    var id = p.draftId;
    var prevMeta = findDraftMeta(id);
    var meta = {
      id: id,
      name: p.name || '未命名照片',
      createdAt: prevMeta && prevMeta.createdAt ? prevMeta.createdAt : Date.now(),
      updatedAt: Date.now(),
      camera: state.wm.title || '',
      preset: state.frame.preset,
      width: p.width, height: p.height, origW: p.origW, origH: p.origH,
      size: p.size || 0, exifCount: p.exifCount || 0,
      thumb: makeDraftThumb(),
      state: snapshotState()
    };
    var needFile = !prevMeta || !p.draftStored;
    return (needFile ? prepareDraftFile(p) : Promise.resolve(null)).then(function (blob) {
      return draftPut(meta, blob);
    }).then(function () {
      p.draftStored = true;
      draftLastSavedAt = meta.updatedAt;
      draftDbOk = true;
      return refreshDraftMetas();
    }).then(function () {
      return pruneDrafts();
    }).then(function () {
      draftSaving = false;
      updateDraftNowUI();
      if (currentTab === 'saved') renderDraftPanel();
      if (manual) toast('已保存到本机存档');
      if (draftQueued) { draftQueued = false; scheduleDraftSave(); }
      return true;
    }).catch(function (err) {
      draftSaving = false;
      if (window.console && console.warn) console.warn('[LINKS] 存档保存失败：', err);
      if (manual) errorToast('存档没有保存成功，可能是本机存储空间不足。');
      updateDraftNowUI();
      return false;
    });
  }

  function restoreDraft(id, opts) {
    opts = opts || {};
    var meta = findDraftMeta(id);
    if (!meta) return Promise.resolve(false);
    return draftGetFile(id).then(function (blob) {
      if (!blob) throw new Error('存档文件缺失');
      var file;
      try { file = new File([blob], meta.name || 'draft.jpg', { type: blob.type || 'image/jpeg' }); }
      catch (err) { file = blob; }
      return loadPhotoFromFile(file, { silent: true, keepTab: true, snapshot: meta.state, draftId: id, draftMeta: meta, snapshotAt: meta.updatedAt || 0, snapshotIfNewer: !!opts.auto });
    }).then(function () {
      if (!state.photo || state.photo.draftId !== id) throw new Error('恢复未完成');
      state.photo.draftStored = true;
      draftLastSavedAt = meta.updatedAt || 0;
      updateDraftNowUI();
      if (currentTab === 'saved') renderDraftPanel();
      if (!opts.silent) toast('已打开存档：' + (meta.name || '未命名照片'));
      return true;
    }).catch(function (err) {
      if (window.console && console.warn) console.warn('[LINKS] 恢复存档失败：', err);
      if (!opts.silent) errorToast('这个存档打不开，可能文件已损坏。');
      return false;
    });
  }

  function deleteDraft(id) {
    var meta = findDraftMeta(id);
    return draftDelete(id).then(function () {
      if (state.photo && state.photo.draftId === id) {
        state.photo.draftId = null;
        state.photo.draftStored = false;
      }
      return refreshDraftMetas();
    }).then(function () {
      updateDraftNowUI();
      renderDraftPanel();
      toast('已删除存档' + (meta ? '：' + (meta.name || '') : ''));
    }).catch(function (err) {
      if (window.console && console.warn) console.warn('[LINKS] 删除存档失败：', err);
      errorToast('删除没有成功，请再试一次。');
    });
  }

  function updateDraftNowUI() {
    if (!dom.draftStatus) return;
    if (dom.autoSaveSwitch) dom.autoSaveSwitch.setAttribute('aria-checked', autoSaveOn ? 'true' : 'false');
    dom.draftStatus.textContent = autoSaveOn ? '自动保存已开启' : '自动保存已关闭';
    var p = state.photo;
    if (p) {
      var cur = findDraftMeta(p.draftId);
      var st = (cur && cur.updatedAt) || draftLastSavedAt;
      dom.draftNowTitle.textContent = p.name || '未命名照片';
      var parts = [];
      if (state.wm.title) parts.push(state.wm.title);
      parts.push(st ? '已保存 ' + formatStamp(st) : '即将自动保存…');
      dom.draftNowMeta.textContent = parts.join(' · ');
    } else {
      dom.draftNowTitle.textContent = '还没有正在编辑的照片';
      dom.draftNowMeta.textContent = '选一张照片后会自动保存在本机';
    }
    dom.draftSaveNow.disabled = !p;
    dom.draftCount.textContent = draftMetas.length + ' 张';
    if (draftDbOk === false) {
      dom.draftNote.textContent = '当前环境不支持本机存档，仍可正常编辑与导出照片。';
    } else {
      dom.draftNote.textContent = '存档只保存在这台设备里，不会上传，最多保留 ' + DRAFT_MAX + ' 张。';
    }
  }

  function renderDraftPanel() {
    if (!dom.draftList) return;
    updateDraftNowUI();
    if (draftDbOk === false) {
      dom.draftList.innerHTML = '<div class="draft-empty"><b>当前环境不支持本机存档</b><span>仍可正常编辑与导出照片。</span></div>';
      return;
    }
    if (!draftMetas.length) {
      dom.draftList.innerHTML = '<div class="draft-empty"><b>还没有存档</b><span>选一张照片并调整相框或水印，几秒后会自动保存在这里。</span></div>';
      return;
    }
    var currentId = state.photo && state.photo.draftId;
    dom.draftList.innerHTML = draftMetas.map(function (m) {
      var cur = !!currentId && m.id === currentId;
      var thumb = m.thumb ? '<img class="draft-thumb" src="' + m.thumb + '" alt="">' : '<span class="draft-thumb draft-thumb-empty" aria-hidden="true"></span>';
      var name = escapeHtml(m.name || '未命名照片');
      return '<article class="draft-card' + (cur ? ' is-current' : '') + '">' +
        '<button class="draft-main" type="button" data-draft="' + escapeHtml(m.id) + '" aria-label="继续编辑 ' + name + '">' +
          thumb +
          (cur ? '<span class="draft-tag">正在编辑</span>' : '') +
          '<span class="draft-meta"><b>' + name + '</b><span>' + escapeHtml(m.camera || '未识别机型') + ' · ' + formatStamp(m.updatedAt) + '</span></span>' +
        '</button>' +
        '<button class="draft-del" type="button" data-del="' + escapeHtml(m.id) + '" aria-label="删除存档 ' + name + '">删除</button>' +
      '</article>';
    }).join('');
  }

  function initDrafts() {
    updateDraftNowUI();
    if (currentTab === 'saved') renderDraftPanel();
    if (!window.indexedDB) {
      draftDbOk = false;
      updateDraftNowUI();
      renderDraftPanel();
      return;
    }
    refreshDraftMetas().then(function (list) {
      draftDbOk = true;
      updateDraftNowUI();
      if (currentTab === 'saved') renderDraftPanel();
      if (autoSaveOn && list.length) {
        draftRestoring = true;
        restoreDraft(list[0].id, { silent: true, auto: true }).then(function (ok) {
          draftRestoring = false;
          updateDraftNowUI();
          if (currentTab === 'saved') renderDraftPanel();
          if (ok) toast('已恢复上次编辑的存档');
        });
      }
    }).catch(function (err) {
      draftDbOk = false;
      if (window.console && console.warn) console.warn('[LINKS] 自动存档不可用：', err);
      updateDraftNowUI();
      renderDraftPanel();
    });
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
    dom.fontRow = $('fontRow');
    dom.fontSplit = $('fontSplit');
    dom.fontSplitToggle = $('fontSplitToggle');
    dom.titleFontRow = $('titleFontRow');
    dom.specFontRow = $('specFontRow');
    dom.exifNote = $('exifNote');
    dom.paramList = $('paramList');
    dom.captionSwitch = $('captionSwitch');
    dom.wmCaption = $('wmCaption');
    dom.dateStampSwitch = $('dateStampSwitch');
    dom.dateStampText = $('dateStampText');
    dom.inkRow = $('inkRow');    dom.wmSize = $('wmSize');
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
    dom.topPresetPill = $('topPresetPill');
    dom.topPresetName = $('topPresetName');
    dom.topPresetDot = $('topPresetDot');
    dom.topSaveTpl = $('topSaveTpl');
    dom.topExportBtn = $('topExportBtn');
    dom.moreBtn = $('moreBtn');
    dom.moreMenu = $('moreMenu');
    dom.undoBtn = $('undoBtn');
    dom.metaHint = $('metaHint');
    dom.metaRow = $('metaRow');
    dom.metaSummary = $('metaSummary');
    dom.slotMap = $('slotMap');
    dom.slotState = $('slotState');
    dom.slotTlVal = $('slotTlVal');
    dom.slotBlVal = $('slotBlVal');
    dom.slotTrVal = $('slotTrVal');
    dom.slotBrVal = $('slotBrVal');
    dom.layoutState = $('layoutState');
    dom.zoneSeg = $('zoneSeg');
    dom.markGridOutside = $('markGridOutside');
    dom.textGridOutside = $('textGridOutside');
    dom.markGridInside = $('markGridInside');
    dom.textGridInside = $('textGridInside');
    dom.wmHPos = $('wmHPos');
    dom.wmHPosVal = $('wmHPosVal');
    dom.wmVPos = $('wmVPos');
    dom.wmVPosVal = $('wmVPosVal');
    dom.insidePosGrid = $('insidePosGrid');
    dom.qualitySeg = $('qualitySeg');
    dom.dividerSwitch = $('dividerSwitch');
    dom.styleSeg = $('styleSeg');
    dom.styleState = $('styleState');
    dom.protectSeg = $('protectSeg');
    dom.wmOpacity = $('wmOpacity');
    dom.wmOpacityVal = $('wmOpacityVal');
    dom.textureGrid = $('textureGrid');
    dom.textureName = $('textureName');
    dom.textureStrength = $('textureStrength');
    dom.textureStrengthVal = $('textureStrengthVal');
    dom.frameStyleGrid = $('frameStyleGrid');
    dom.frameStyleName = $('frameStyleName');
    dom.shapeSeg = $('shapeSeg');
    dom.blurBgBtn = $('blurBgBtn');
    dom.metaSheet = $('metaSheet');
    dom.metaDone = $('metaDone');
    dom.slotSheet = $('slotSheet');
    dom.slotSheetTitle = $('slotSheetTitle');
    dom.slotOptions = $('slotOptions');
    dom.slotDone = $('slotDone');
    dom.shutterChips = $('shutterChips');
    dom.dateTodayBtn = $('dateTodayBtn');
    dom.exportSheet = $('exportSheet');
    dom.exportSheetGo = $('exportSheetGo');
    dom.zoneInside = document.querySelector('.zone-pane[data-zone="inside"]');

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

    dom.draftStatus = $('draftStatus');
    dom.autoSaveSwitch = $('autoSaveSwitch');
    dom.draftNowTitle = $('draftNowTitle');
    dom.draftNowMeta = $('draftNowMeta');
    dom.draftSaveNow = $('draftSaveNow');
    dom.draftCount = $('draftCount');
    dom.draftList = $('draftList');
    dom.draftNote = $('draftNote');
  }

  function init() {
    cacheDom();
    state = freshState();
    var savedPrefs = readPrefs();
    applyPrefs(state, savedPrefs);
    if (savedPrefs && isNum(savedPrefs.savedAt)) prefsSavedAt = savedPrefs.savedAt;
    if (savedPrefs && savedPrefs.autoSave === false) autoSaveOn = false;

    loadMyTemplates();
    buildPresetGrid();
    buildPaperSwatches();
    buildRatioChips();
    buildWmStyleGrid();
    buildFontRow(dom.fontRow, 'font');
    buildFontRow(dom.titleFontRow, 'titleFont');
    buildFontRow(dom.specFontRow, 'specFont');
    buildInkRow();
    buildParamList();
    buildExportUI();
    buildLayoutUI();
    buildTextureUI();

    bindEvents();

    syncFrameUI();
    syncWmUI();
    syncExportUI();
    syncLayoutUI();
    syncStyleUI();
    syncContentUI();
    syncUndoBtn();
    syncZoomUI();
    updateExifNote(null, 0, false);
    renderPhotoStrip();
    dom.photoStrip.hidden = true;
    dom.tabScroll.scrollTop = 0;

    syncSheetLayout();
    initDrafts();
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

  /* ======================================================================
     顶部胶囊：更多菜单 / 存模板 / 移除当前照片
     ====================================================================== */

  function toggleMoreMenu(open) {
    if (!dom.moreMenu || !dom.moreBtn) return;
    if (open) {
      var r = dom.moreBtn.getBoundingClientRect();
      var top = Math.round(r.bottom + 8);
      var maxTop = Math.max(12, (window.innerHeight || 800) - 320);
      dom.moreMenu.style.top = Math.min(top, maxTop) + 'px';
      dom.moreMenu.style.right = Math.round(Math.max(12, (window.innerWidth || 390) - r.right)) + 'px';
    }
    dom.moreMenu.hidden = !open;
    dom.moreBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  function clearCurrentPhoto() {
    if (!state.photo) { toast('还没有选照片'); return; }
    var id = state.photo.draftId;
    clearTimeout(draftTimer);
    draftQueued = false;
    if (state.photo.url) { try { URL.revokeObjectURL(state.photo.url); } catch (err) { /* ignore */ } }
    state.photo = null;
    currentExport = null;
    dom.emptyState.hidden = false;
    dom.canvasShell.hidden = true;
    dom.zoomBar.hidden = true;
    dom.stageHint.hidden = true;
    dom.photoStrip.hidden = true;
    dom.exportBtn.classList.add('is-idle');
    dom.exportBtn.title = '先选择一张照片';
    dom.app.classList.remove('is-portrait', 'has-photo');
    updatePresetIndicator();
    if (dom.fileInput) { try { dom.fileInput.value = ''; } catch (err) { /* ignore */ } }
    var finish = function () {
      updateDraftNowUI();
      if (currentTab === 'saved') renderDraftPanel();
    };
    if (id) {
      draftDelete(id).then(function () { return refreshDraftMetas(); }).then(finish).catch(finish);
    } else {
      finish();
    }
    if (isSheetLayout()) setSheetMode('closed', true);
    else syncSheetLayout();
    if (dom.metaHint) dom.metaHint.hidden = true;
    toast('已移除当前照片');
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
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSheetMode(sheetMode === 'split' ? 'closed' : 'split', true); }
        else if (e.key === 'ArrowDown') { e.preventDefault(); setSheetMode('closed', true); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); setSheetMode('full', true); }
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

    /* 顶部胶囊：当前相框 / 存模板 / 导入 / 导出 / 更多菜单 */
    if (dom.topPresetPill) {
      dom.topPresetPill.addEventListener('click', function () {
        activateTab('frame');
        dom.tabScroll.scrollTop = 0;
      });
    }
    if (dom.topSaveTpl) dom.topSaveTpl.addEventListener('click', function () { saveMyTemplate(); });
    if (dom.topExportBtn) dom.topExportBtn.addEventListener('click', openExport);
    if (dom.moreBtn && dom.moreMenu) {
      dom.moreBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        toggleMoreMenu(dom.moreMenu.hidden);
      });
      dom.moreMenu.addEventListener('click', function (e) {
        var item = e.target && e.target.closest ? e.target.closest('[data-menu]') : null;
        if (!item) return;
        var action = item.getAttribute('data-menu');
        toggleMoreMenu(false);
        if (action === 'import') dom.fileInput.click();
        else if (action === 'save') saveMyTemplate();
        else if (action === 'saved') activateTab('saved');
        else if (action === 'exportSettings') openSheet(dom.exportSheet);
        else if (action === 'reset') { resetView(true); if (state.photo) toast('构图已重置'); }
        else if (action === 'remove') clearCurrentPhoto();
      });
      document.addEventListener('pointerdown', function (e) {
        if (dom.moreMenu.hidden) return;
        var t = e.target;
        if (t && t.closest && (t.closest('#moreMenu') || t.closest('#moreBtn'))) return;
        toggleMoreMenu(false);
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && !dom.moreMenu.hidden) toggleMoreMenu(false);
      });
      window.addEventListener('resize', function () { if (!dom.moreMenu.hidden) toggleMoreMenu(false); });
      dom.tabScroll.addEventListener('scroll', function () { if (!dom.moreMenu.hidden) toggleMoreMenu(false); }, { passive: true });
    }
    dom.fileInput.addEventListener('change', function () {
      var file = dom.fileInput.files && dom.fileInput.files[0];
      dom.fileInput.value = '';
      if (file) loadPhotoFromFile(file);
    });

    $$('[data-sample]').forEach(function (btn) {
      btn.addEventListener('click', function () { loadSample(btn.getAttribute('data-sample')); });
    });

    /* 标签页：点击 / 键盘方向键 / 内容区左右滑动 */
    $$('.tab', dom.tabs).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var name = btn.getAttribute('data-tab');
        if (isSheetLayout() && sheetMode !== 'closed' && name === currentTab) {
          setSheetMode('closed', true);
          return;
        }
        activateTab(name);
      });
    });
    dom.tabs.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      var idx = TAB_ORDER.indexOf(currentTab);
      var next = TAB_ORDER[(idx + (e.key === 'ArrowRight' ? 1 : TAB_ORDER.length - 1)) % TAB_ORDER.length];
      activateTab(next);
      var target = document.querySelector('.tab[data-tab="' + next + '"]');
      if (target) target.focus();
      e.preventDefault();
    });
    dom.tabScroll.addEventListener('pointerdown', onTabSwipeDown);
    window.addEventListener('pointermove', onTabSwipeMove, { passive: true });
    window.addEventListener('pointerup', onTabSwipeUp);
    window.addEventListener('pointercancel', onTabSwipeUp);

    /* 自动存档面板 */
    if (dom.autoSaveSwitch) {
      dom.autoSaveSwitch.addEventListener('click', function () {
        autoSaveOn = !autoSaveOn;
        updateDraftNowUI();
        scheduleSave();
        if (autoSaveOn) {
          if (state.photo) scheduleDraftSave();
          toast('自动保存已开启');
        } else {
          clearTimeout(draftTimer);
          toast('自动保存已关闭，已有存档仍然保留');
        }
      });
    }
    if (dom.draftSaveNow) {
      dom.draftSaveNow.addEventListener('click', function () { saveDraftNow(true); });
    }
    if (dom.draftList) {
      dom.draftList.addEventListener('click', function (e) {
        var del = e.target && e.target.closest ? e.target.closest('[data-del]') : null;
        if (del) {
          var did = del.getAttribute('data-del');
          if (did) deleteDraft(did);
          return;
        }
        var open = e.target && e.target.closest ? e.target.closest('[data-draft]') : null;
        if (!open) return;
        var id = open.getAttribute('data-draft');
        if (!id) return;
        if (state.photo && state.photo.draftId === id) {
          toast('正在编辑这张存档');
          return;
        }
        if (draftSaving) { toast('正在保存当前照片，请稍候'); return; }
        restoreDraft(id, { silent: false });
      });
    }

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
      state.wm.brand = ''; // 手动改了机型，品牌标志改为从新机型里重新提取
      syncContentUI();
      requestRender();
      scheduleSave();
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
      scheduleSave();
    });

    /* 撤销 / 参数提示 / 拍摄参数弹层 / 内容槽位 / 导出设置弹层 */
    if (dom.undoBtn) dom.undoBtn.addEventListener('click', undoLast);
    if (dom.metaHint) dom.metaHint.addEventListener('click', openMetaSheet);
    if (dom.metaRow) dom.metaRow.addEventListener('click', openMetaSheet);
    if (dom.metaDone) dom.metaDone.addEventListener('click', function () { closeSheet(dom.metaSheet); });
    if (dom.slotDone) dom.slotDone.addEventListener('click', function () { closeSheet(dom.slotSheet); });
    if (dom.exportSheetGo) dom.exportSheetGo.addEventListener('click', function () { closeSheet(dom.exportSheet); openExport(); });

    [dom.metaSheet, dom.slotSheet, dom.exportSheet].forEach(function (sheet) {
      if (!sheet) return;
      sheet.addEventListener('click', function (e) {
        if (e.target && e.target.closest && e.target.closest('[data-close]')) closeSheet(sheet);
      });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && sheetOpenEl) { e.preventDefault(); closeSheet(sheetOpenEl); }
    });

    if (dom.slotMap) {
      dom.slotMap.addEventListener('click', function (e) {
        var btn = e.target && e.target.closest ? e.target.closest('.slot-item') : null;
        if (btn) openSlotSheet(btn.getAttribute('data-slot'));
      });
    }

    if (dom.shutterChips) {
      dom.shutterChips.addEventListener('click', function (e) {
        var btn = e.target && e.target.closest ? e.target.closest('[data-shutter]') : null;
        if (!btn) return;
        state.wm.params.shutter = { on: true, value: btn.getAttribute('data-shutter') };
        syncWmUI();
        requestRender();
        scheduleSave();
      });
    }
    if (dom.dateTodayBtn) {
      dom.dateTodayBtn.addEventListener('click', function () {
        var d = new Date();
        var pad = function (n) { return ('0' + n).slice(-2); };
        state.wm.params.date = { on: true, value: d.getFullYear() + '.' + pad(d.getMonth() + 1) + '.' + pad(d.getDate()) };
        syncWmUI();
        requestRender();
        scheduleSave();
        toast('已填入今天：' + state.wm.params.date.value);
      });
    }

    /* 布局：照片外 / 照片内、位置与宽高 */
    if (dom.zoneSeg) {
      $$('button', dom.zoneSeg).forEach(function (btn) {
        btn.addEventListener('click', function () { selectZone(btn.getAttribute('data-zone')); });
      });
    }
    if (dom.insidePosGrid) {
      dom.insidePosGrid.addEventListener('click', function (e) {
        var btn = e.target && e.target.closest ? e.target.closest('[data-hpos]') : null;
        if (!btn) return;
        var h = btn.getAttribute('data-hpos');
        var v = btn.getAttribute('data-vpos');
        state.layout.hPos = h === 'left' ? 0 : h === 'right' ? 100 : 50;
        state.layout.vPos = v === 'top' ? 0 : v === 'bottom' ? 100 : 50;
        syncLayoutUI();
        requestRender();
        scheduleSave();
      });
    }
    if (dom.wmHPos) {
      dom.wmHPos.addEventListener('input', function () {
        var v = parseFloat(dom.wmHPos.value);
        if (!isFinite(v)) return;
        state.layout.hPos = v;
        syncLayoutUI();
        requestRender();
        scheduleSave();
      });
    }
    if (dom.wmVPos) {
      dom.wmVPos.addEventListener('input', function () {
        var v = parseFloat(dom.wmVPos.value);
        if (!isFinite(v)) return;
        state.layout.vPos = v;
        syncLayoutUI();
        requestRender();
        scheduleSave();
      });
    }
    if (dom.dividerSwitch) {
      dom.dividerSwitch.addEventListener('click', function () {
        state.content.divider = !state.content.divider;
        syncContentUI();
        requestRender();
        scheduleSave();
      });
    }
    if (dom.qualitySeg) {
      dom.qualitySeg.addEventListener('click', function (e) {
        var btn = e.target && e.target.closest ? e.target.closest('[data-quality]') : null;
        if (btn) selectQuality(btn.getAttribute('data-quality'));
      });
    }

    /* 样式：子标签、保护、不透明度、纹路、形状、模糊背景 */
    if (dom.fontSplitToggle) {
      dom.fontSplitToggle.addEventListener('click', function () {
        fontSplitOpen = !fontSplitOpen;
        syncWmUI();
      });
    }
    if (dom.styleSeg) {
      $$('button', dom.styleSeg).forEach(function (btn) {
        btn.addEventListener('click', function () {
          styleSub = btn.getAttribute('data-stab');
          syncStyleUI();
        });
      });
    }
    if (dom.protectSeg) {
      dom.protectSeg.addEventListener('click', function (e) {
        var btn = e.target && e.target.closest ? e.target.closest('[data-protect]') : null;
        if (btn) selectProtect(btn.getAttribute('data-protect'));
      });
    }
    if (dom.wmOpacity) {
      dom.wmOpacity.addEventListener('input', function () {
        var v = parseFloat(dom.wmOpacity.value);
        if (!isFinite(v)) return;
        state.wm.opacity = clampNum(v / 100, 0.3, 1);
        dom.wmOpacity.style.setProperty('--p', rangePercent(dom.wmOpacity) + '%');
        dom.wmOpacityVal.textContent = Math.round(v) + '%';
        requestRender();
        scheduleSave();
      });
    }
    if (dom.textureStrength) {
      dom.textureStrength.addEventListener('input', function () {
        var v = parseFloat(dom.textureStrength.value);
        if (!isFinite(v)) return;
        state.frame.textureStrength = clampNum(v / 100, 0, 1);
        dom.textureStrength.style.setProperty('--p', rangePercent(dom.textureStrength) + '%');
        dom.textureStrengthVal.textContent = Math.round(v) + '%';
        requestRender();
        scheduleSave();
      });
    }
    if (dom.shapeSeg) {
      dom.shapeSeg.addEventListener('click', function (e) {
        var btn = e.target && e.target.closest ? e.target.closest('[data-shape]') : null;
        if (btn) selectShape(btn.getAttribute('data-shape'));
      });
    }
    if (dom.blurBgBtn) {
      dom.blurBgBtn.addEventListener('click', function () {
        if (state.frame.shape === 'square') state.frame.shape = 'round';
        state.frame.blurBg = !state.frame.blurBg;
        if (state.frame.blurBg && state.frame.radius <= 0) state.frame.radius = 0.018;
        syncStyleUI();
        syncFrameUI();
        updateExportInfo();
        requestRender();
        scheduleSave();
      });
    }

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
