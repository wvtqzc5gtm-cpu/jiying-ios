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
    '4:5': 4 / 5,
    '3:4': 3 / 4,
    '3:2': 3 / 2,
    '16:9': 16 / 9
  };

  var RATIO_OPTIONS = [
    { id: 'original', label: '原始' },
    { id: '1:1', label: '1:1' },
    { id: '4:5', label: '4:5' },
    { id: '3:4', label: '3:4' },
    { id: '3:2', label: '3:2' },
    { id: '16:9', label: '16:9' }
  ];

  var DEFAULT_ACCENT = '#db562c';

  var PRESET_GROUPS = [
    { id: 'all', label: '全部' },
    { id: 'outside', label: '照片外' },
    { id: 'inside', label: '照片内' },
    { id: 'instant', label: '拍立得' },
    { id: 'film', label: '胶片' },
    { id: 'gallery', label: '画册' },
    { id: 'material', label: '材质' },
    { id: 'brand', label: '品牌' }
  ];

  var PRESET_IDS = [
    // 照片外 · 通用相框
    'bense', 'bottombar', 'whitebar', 'liubai', 'sumiao', 'yemu', 'zhanqian', 'lvji', 'yinyan', 'yubai', 'camlabel', 'instant', 'realinstant',
    // 照片内 · 画面内文字/印记
    'lglass', 'signature', 'onestamp', 'footer', 'credits', 'frameless',
    // 拍立得
    'classic', 'wide', 'mini', 'square', 'polaroid',
    // 胶片
    'filmstrip', 'slide', 'warm', 'mono', 'black', 'chrome', 'reala', 'velvia', 'acros', 'contact',
    // 画册
    'gallery', 'print', 'thin', 'poster', 'canvas',
    // 材质
    'frosted', 'frostglass', 'ice', 'holo', 'stamp', 'milk',
    // 品牌
    'fujifilm', 'leica', 'nikon', 'canon', 'sony', 'hasselblad', 'ricoh', 'apple', 'lumix', 'olympus', 'pentax'
  ];

  var PRESETS = {
    /* ---------- 照片外（通用相框，不局限于拍立得） ---------- */
    bense: {
      id: 'bense', name: '本色', en: 'TRUE TONE', group: 'outside',
      paper: '#fbfaf7', margin: 0.03, top: 0.03, bottom: 0.088, radius: 0.004, grain: 0.08, typeScale: 0.78, accent: '#2c2c2c'
    },
    whitebar: {
      id: 'whitebar', name: '经典白栏', en: 'WHITE BAR', group: 'outside',
      paper: '#ffffff', margin: 0.06, top: 0.06, bottom: 0.265, radius: 0.008, grain: 0.14, typeScale: 0.98, accent: '#1f1f1f'
    },
    bottombar: {
      id: 'bottombar', name: '底栏参数', en: 'CAPTION BAR', group: 'outside',
      paper: '#ffffff', margin: 0.024, top: 0.024, bottom: 0.145, radius: 0.004, grain: 0.1, typeScale: 0.86, accent: '#1f1f1f'
    },
    liubai: {
      id: 'liubai', name: '留白', en: 'NEGATIVE SPACE', group: 'outside',
      paper: '#faf8f3', margin: 0.1, top: 0.1, bottom: 0.17, radius: 0.004, grain: 0.18, typeScale: 0.76, accent: '#8b7c67'
    },
    sumiao: {
      id: 'sumiao', name: '素描', en: 'SKETCH', group: 'outside',
      paper: '#f3f0e8', margin: 0.07, top: 0.075, bottom: 0.215, radius: 0.002, grain: 0.5, typeScale: 0.86,
      accent: '#3b3a36', texture: 'sand',
      deco: { keyline: true, keylineColor: 'rgba(40,36,30,0.28)', keylineInset: 0.03 }
    },
    yemu: {
      id: 'yemu', name: '夜幕', en: 'NIGHTFALL', group: 'outside',
      paper: '#121417', margin: 0.064, top: 0.064, bottom: 0.235, radius: 0.012, grain: 0.26, typeScale: 1,
      accent: '#f0a34a', inkDark: true
    },
    zhanqian: {
      id: 'zhanqian', name: '展签', en: 'MUSEUM LABEL', group: 'outside',
      paper: '#f6f4ef', margin: 0.085, top: 0.115, bottom: 0.22, radius: 0.002, grain: 0.16, typeScale: 0.76, accent: '#8a6a3c',
      deco: {
        badge: { text: 'EXHIBITION', sub: 'LINKS GALLERY', bg: '#20201e', color: '#f6f1e4' },
        keyline: true, keylineColor: 'rgba(40,36,30,0.22)', keylineInset: 0.028
      }
    },
    lvji: {
      id: 'lvji', name: '旅记', en: 'TRAVEL NOTES', group: 'outside',
      paper: '#f3ead8', margin: 0.068, top: 0.068, bottom: 0.25, radius: 0.018, grain: 0.4, typeScale: 0.94,
      accent: '#c26a2d', texture: 'paper',
      deco: { band: { color: '#c26a2d', height: 0.018, side: 'top', text: 'TRAVEL NOTES', textColor: 'rgba(255,250,240,0.92)' } }
    },
    yinyan: {
      id: 'yinyan', name: '银盐', en: 'SILVER PRINT', group: 'outside',
      paper: '#f1efe9', margin: 0.072, top: 0.072, bottom: 0.245, radius: 0.004, grain: 0.58, typeScale: 0.94,
      accent: '#1c1c1c', texture: 'speckle'
    },
    yubai: {
      id: 'yubai', name: '余白', en: 'MA', group: 'outside',
      paper: '#fdfdfb', margin: 0.108, top: 0.105, bottom: 0.15, radius: 0.002, grain: 0.1, typeScale: 0.72, accent: '#6b6257'
    },
    camlabel: {
      id: 'camlabel', name: '相机展签', en: 'CAMERA LABEL', group: 'outside',
      paper: '#f7f5f0', margin: 0.07, top: 0.12, bottom: 0.225, radius: 0.006, grain: 0.2, typeScale: 0.88, accent: '#2f4b63',
      deco: {
        topLabel: { text: 'CAMERA EXHIBIT · LINKS', color: 'rgba(46,42,36,0.62)' },
        keyline: true, keylineColor: 'rgba(46,42,36,0.24)', keylineInset: 0.03
      }
    },
    instant: {
      id: 'instant', name: '拍立得', en: 'INSTANT', group: 'outside',
      paper: '#fbf8f1', margin: 0.062, top: 0.058, bottom: 0.29, radius: 0.006, grain: 0.28, typeScale: 1, accent: '#db562c'
    },
    realinstant: {
      id: 'realinstant', name: '拟真拍立得', en: 'REAL POLAROID', group: 'outside',
      paper: '#faf6ec', margin: 0.064, top: 0.06, bottom: 0.3, radius: 0.01, grain: 0.44, typeScale: 1.02,
      accent: '#d9532b', texture: 'paper', quality: 'emboss',
      deco: { frostGlow: true, glowColor: 'rgba(255,255,255,0.55)', keyline: true, keylineColor: 'rgba(120,100,70,0.16)', keylineInset: 0.024 }
    },

    /* ---------- 照片内（画面内文字 / 印记模板） ---------- */
    lglass: {
      id: 'lglass', name: '液态玻璃', en: 'LIQUID GLASS', group: 'inside',
      paper: '#f8f9fb', margin: 0.045, top: 0.045, bottom: 0.065, radius: 0.03, grain: 0.05, typeScale: 0.9, accent: '#7fb6e8',
      layout: { zone: 'inside', markIn: 'left-corner', textIn: 'simple-left', hPos: 0, vPos: 86 },
      wm: { style: 'editorial', protect: 'glass' }
    },
    signature: {
      id: 'signature', name: '随拍署名', en: 'SIGNATURE', group: 'inside',
      paper: '#fbfaf7', margin: 0.04, top: 0.04, bottom: 0.06, radius: 0.02, grain: 0.1, typeScale: 0.86, accent: '#3e3e3e',
      layout: { zone: 'inside', markIn: 'right-corner', textIn: 'split', hPos: 0, vPos: 94 },
      wm: { style: 'minimal', protect: 'shadow' }
    },
    onestamp: {
      id: 'onestamp', name: '一枚印记', en: 'ONE STAMP', group: 'inside',
      paper: '#f7f5f0', margin: 0.05, top: 0.05, bottom: 0.055, radius: 0.012, grain: 0.2, typeScale: 0.82, accent: '#b23a2f',
      layout: { zone: 'inside', markIn: 'single', textIn: 'single-center', hPos: 50, vPos: 50 },
      wm: { style: 'journal', protect: 'soft' }
    },
    footer: {
      id: 'footer', name: '摄影页脚', en: 'PHOTO FOOTER', group: 'inside',
      paper: '#fbfaf8', margin: 0.04, top: 0.04, bottom: 0.07, radius: 0.02, grain: 0.08, typeScale: 0.86, accent: '#2f2f2f',
      layout: { zone: 'inside', markIn: 'left-corner', textIn: 'three-col', hPos: 0, vPos: 96 },
      wm: { style: 'film', protect: 'shadow' }
    },
    credits: {
      id: 'credits', name: '片尾', en: 'END CREDITS', group: 'inside',
      paper: '#f7f6f2', margin: 0.045, top: 0.045, bottom: 0.06, radius: 0.028, grain: 0.12, typeScale: 0.84, accent: '#6c6c6c',
      layout: { zone: 'inside', markIn: 'row', textIn: 'split', hPos: 0, vPos: 92 },
      wm: { style: 'journal', protect: 'glass' }
    },
    frameless: {
      id: 'frameless', name: '无框参数', en: 'FULL BLEED', group: 'inside',
      paper: '#101214', margin: 0, top: 0, bottom: 0, radius: 0, grain: 0, typeScale: 1.28, accent: '#ffffff',
      layout: { zone: 'inside', markIn: 'none', textIn: 'simple-left', hPos: 0, vPos: 100 },
      wm: { style: 'editorial', protect: 'shadow' }
    },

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
    chrome: {
      id: 'chrome', name: '正片印章', en: 'CLASSIC CHROME', group: 'film',
      paper: '#f7f4ec', margin: 0.062, top: 0.118, bottom: 0.235, radius: 0.012, grain: 0.22, typeScale: 0.96, accent: '#31586f',
      deco: { badge: { text: 'CLASSIC CHROME', sub: 'FILM SIMULATION', bg: '#2e556c', color: '#f6f1e4' } }
    },
    reala: {
      id: 'reala', name: '瑞拉印章', en: 'REALA ACE', group: 'film',
      paper: '#f6f3ea', margin: 0.062, top: 0.118, bottom: 0.235, radius: 0.012, grain: 0.2, typeScale: 0.96, accent: '#2f7d5b',
      deco: { badge: { text: 'REALA ACE', sub: 'FILM SIMULATION', bg: '#2c6e54', color: '#f4f0e2' } }
    },
    velvia: {
      id: 'velvia', name: '维尔维亚', en: 'VELVIA', group: 'film',
      paper: '#f8f5ef', margin: 0.06, top: 0.118, bottom: 0.245, radius: 0.01, grain: 0.2, typeScale: 0.98, accent: '#b8282e',
      deco: { badge: { text: 'VELVIA', sub: 'VIVID COLOR', bg: '#b3262d', color: '#fff7ea' } }
    },
    acros: {
      id: 'acros', name: '阿科罗斯', en: 'ACROS', group: 'film',
      paper: '#171716', margin: 0.066, top: 0.118, bottom: 0.235, radius: 0.008, grain: 0.3, typeScale: 0.96, accent: '#d9d4c8',
      deco: {
        badge: { text: 'ACROS', sub: 'MONOCHROME', bg: '#efeade', color: '#171716', subColor: 'rgba(239,234,222,0.62)' },
        keyline: true, keylineColor: 'rgba(239,234,222,0.22)', keylineInset: 0.028
      }
    },
    contact: {
      id: 'contact', name: '接触印样', en: 'CONTACT', group: 'film',
      paper: '#1a1a19', margin: 0.075, top: 0.1, bottom: 0.2, radius: 0.004, grain: 0.18, typeScale: 0.8, accent: '#f0b23e',
      deco: {
        edgeCodes: true, edgeColor: 'rgba(240,178,62,0.9)',
        topLabel: { text: 'LINKS CONTACT SHEET · 36 EXP', color: 'rgba(240,226,200,0.72)' },
        keyline: true, keylineColor: 'rgba(240,226,200,0.16)', keylineInset: 0.03
      }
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
    canvas: {
      id: 'canvas', name: '油画布', en: 'CANVAS', group: 'gallery',
      paper: '#efe6d3', margin: 0.06, top: 0.06, bottom: 0.25, radius: 0.01, grain: 0.5, typeScale: 1, accent: '#8a6a3c',
      deco: { weave: true }
    },

    /* ---------- 材质（磨砂 / 透明 / 特殊工艺） ---------- */
    frosted: {
      id: 'frosted', name: '磨砂白', en: 'FROSTED', group: 'material',
      paper: '#fbfaf7', alpha: 0.6, margin: 0.066, top: 0.066, bottom: 0.255, radius: 0.032, grain: 0.46, typeScale: 1, accent: '#6f8699',
      deco: { frostGlow: true, frostTexture: true }
    },
    frostglass: {
      id: 'frostglass', name: '烟熏磨砂', en: 'SMOKE GLASS', group: 'material',
      paper: '#23272e', alpha: 0.55, inkDark: true, margin: 0.062, top: 0.062, bottom: 0.245, radius: 0.036, grain: 0.16, typeScale: 1, accent: '#9fd8ff',
      deco: { glass: true, frostTexture: true, glowColor: 'rgba(190,225,255,0.5)' }
    },
    ice: {
      id: 'ice', name: '冰透琉璃', en: 'ICE CLEAR', group: 'material',
      paper: '#e8f3f7', alpha: 0.36, margin: 0.058, top: 0.058, bottom: 0.235, radius: 0.046, grain: 0.06, typeScale: 1, accent: '#3f93b5',
      deco: { glass: true, frostGlow: true, glowColor: 'rgba(255,255,255,0.8)' }
    },
    holo: {
      id: 'holo', name: '镭射幻彩', en: 'HOLO', group: 'material',
      paper: '#f4ecff', margin: 0.06, top: 0.06, bottom: 0.25, radius: 0.03, grain: 0.1, typeScale: 1, accent: '#7a52e8',
      deco: { holo: true }
    },
    stamp: {
      id: 'stamp', name: '邮票齿孔', en: 'STAMP', group: 'material',
      paper: '#fffdf8', margin: 0.075, top: 0.08, bottom: 0.175, radius: 0.006, grain: 0.2, typeScale: 0.82, accent: '#c8372d',
      deco: {
        perforate: true, perforateRadius: 0.014, perforateGap: 0.048,
        topLabel: { text: 'LINKS POST · 80', color: 'rgba(50,42,34,0.56)' },
        keyline: true, keylineColor: 'rgba(40,34,26,0.26)', keylineInset: 0.034
      }
    },
    milk: {
      id: 'milk', name: '奶霜磨砂', en: 'MILK FROST', group: 'material',
      paper: '#f6ecdb', alpha: 0.58, margin: 0.07, top: 0.07, bottom: 0.265, radius: 0.04, grain: 0.4, typeScale: 1, accent: '#c98a4b',
      deco: { frostTexture: true, frostGlow: true, glowColor: 'rgba(255,246,230,0.85)' }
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
    },
    lumix: {
      id: 'lumix', name: '松下蓝', en: 'LUMIX', group: 'brand',
      paper: '#17191c', margin: 0.064, top: 0.082, bottom: 0.25, radius: 0.006, grain: 0.22, typeScale: 0.98, accent: '#2a8fd6',
      deco: {
        band: { color: '#1f7fc4', height: 0.016, side: 'top' },
        keyline: true, keylineColor: 'rgba(120,180,230,0.24)', keylineInset: 0.026
      }
    },
    olympus: {
      id: 'olympus', name: '奥林巴斯', en: 'OLYMPUS', group: 'brand',
      paper: '#f4f2ed', margin: 0.062, top: 0.062, bottom: 0.265, radius: 0.012, grain: 0.22, typeScale: 1, accent: '#1f6fb2',
      deco: { band: { color: '#1f6fb2', height: 0.026, text: 'OLYMPUS', textColor: 'rgba(255,255,255,0.92)' } }
    },
    pentax: {
      id: 'pentax', name: '宾得红条', en: 'PENTAX', group: 'brand',
      paper: '#161616', margin: 0.064, top: 0.082, bottom: 0.245, radius: 0.006, grain: 0.24, typeScale: 1, accent: '#d8262c',
      deco: { band: { color: '#d8262c', height: 0.02, side: 'top' } }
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
    cream: { id: 'cream', label: '雾白', note: '清透留白', center: '#f3f5f8', edge: '#d7dde5', shadow: 'rgba(28, 42, 62, 0.24)' },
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
    return clamp(t, 0, 0.2);
  }

  function frameShape(f) {
    var sh = f && f.shape;
    return (sh === 'square' || sh === 'circle') ? sh : 'round';
  }

  function getHeightRatio(state) {
    var f = state.frame;
    if (frameShape(f) === 'circle') return 1;
    var A = getApertureAspect(state);
    var m = clamp(f.margin, 0, 0.2);
    var t = getTopRatio(f);
    return t + m + f.bottom + (1 - 2 * m) / A;
  }

  /* ---------------- 模糊背景（相纸外一圈模糊照片衬底） ---------------- */

  var BLUR_PAD = 0.085; // 外扩边距，以相纸宽度 Wf 为单位

  function blurActive(state) {
    var f = state && state.frame;
    return !!(f && f.blurBg && frameShape(f) !== 'square');
  }

  /** 成片整体（含模糊背景外扩）的高宽比；未开启模糊背景时就是相纸比例 */
  function getSceneRatio(state) {
    var hr = getHeightRatio(state);
    if (!blurActive(state)) return hr;
    return (hr + BLUR_PAD * 2) / (1 + BLUR_PAD * 2);
  }

  function getGeometry(state, Wf) {
    var f = state.frame;
    var shape = frameShape(f);
    if (shape === 'circle') {
      var mc = clamp(f.margin, 0.035, 0.16);
      var diam = (1 - 2 * mc) * Wf;
      var inset = (Wf - diam) / 2;
      return {
        Wf: Wf, Hf: Wf, A: 1, m: mc, t: mc, b: mc,
        x: inset, y: inset, aw: diam, ah: diam,
        bottomTop: inset + diam, bottomH: 0,
        frameRadius: Wf / 2, photoRadius: diam / 2,
        circle: true, shape: shape
      };
    }
    var A = getApertureAspect(state);
    var m = f.margin;
    var t = getTopRatio(f);
    var b = f.bottom;
    var aw = (1 - 2 * m) * Wf;
    var ah = aw / A;
    var Hf = (t + m + b) * Wf + ah;
    var radius = shape === 'square' ? 0 : Math.max(0, f.radius) * Wf;
    var photoRadius = shape === 'square' ? 0 : Math.min(radius * 0.75, 0.024 * Wf);
    return {
      Wf: Wf, Hf: Hf, A: A, m: m, t: t, b: b,
      x: m * Wf, y: t * Wf, aw: aw, ah: ah,
      bottomTop: t * Wf + ah, bottomH: b * Wf,
      frameRadius: radius, photoRadius: photoRadius,
      circle: false, shape: shape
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

  /* ---------------- 特殊材质（磨砂 / 玻璃 / 镭射 / 画布） ---------------- */

  function seededRand(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  /** 斜向高光带：用于玻璃 / 镭射材质 */
  function drawDiagonalBand(ctx, W, H, x, w, alpha, color) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + w, 0);
    ctx.lineTo(x + w - H * 0.42, H);
    ctx.lineTo(x - H * 0.42, H);
    ctx.closePath();
    ctx.fillStyle = color || ('rgba(255,255,255,' + alpha + ')');
    ctx.fill();
    ctx.restore();
  }

  function drawHoloSheen(ctx, g) {
    var W = g.Wf, H = g.Hf;
    ctx.save();
    drawDiagonalBand(ctx, W, H, W * 0.02, W * 0.12, 0.5, 'rgba(255,255,255,0.45)');
    drawDiagonalBand(ctx, W, H, W * 0.2, W * 0.07, 0.4, 'rgba(255,209,240,0.34)');
    drawDiagonalBand(ctx, W, H, W * 0.33, W * 0.045, 0.4, 'rgba(255,255,255,0.40)');
    drawDiagonalBand(ctx, W, H, W * 0.58, W * 0.1, 0.3, 'rgba(196,238,255,0.34)');
    drawDiagonalBand(ctx, W, H, W * 0.76, W * 0.06, 0.3, 'rgba(255,244,196,0.36)');
    drawDiagonalBand(ctx, W, H, W * 0.9, W * 0.05, 0.35, 'rgba(255,255,255,0.38)');
    ctx.restore();
  }

  function drawGlassSheen(ctx, g, dark) {
    var W = g.Wf, H = g.Hf;
    ctx.save();
    // 斜向反光
    drawDiagonalBand(ctx, W, H, W * 0.06, W * 0.15, dark ? 0.12 : 0.24);
    drawDiagonalBand(ctx, W, H, W * 0.27, W * 0.05, dark ? 0.09 : 0.18);
    drawDiagonalBand(ctx, W, H, W * 0.72, W * 0.035, dark ? 0.07 : 0.14);
    // 顶部与左侧高光
    var top = ctx.createLinearGradient(0, 0, 0, 0.02 * W);
    top.addColorStop(0, 'rgba(255,255,255,' + (dark ? 0.42 : 0.62) + ')');
    top.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = top;
    ctx.fillRect(0, 0, W, 0.02 * W);
    var left = ctx.createLinearGradient(0, 0, 0.014 * W, 0);
    left.addColorStop(0, 'rgba(255,255,255,' + (dark ? 0.3 : 0.45) + ')');
    left.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = left;
    ctx.fillRect(0, 0, 0.014 * W, H);
    // 底部与右侧压暗，形成玻璃厚度
    var bottom = ctx.createLinearGradient(0, H, 0, H - 0.022 * W);
    bottom.addColorStop(0, dark ? 'rgba(0,0,0,0.34)' : 'rgba(30,50,70,0.16)');
    bottom.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = bottom;
    ctx.fillRect(0, H - 0.022 * W, W, 0.022 * W);
    ctx.restore();
  }

  function drawFrostTexture(ctx, g, dark) {
    var W = g.Wf, H = g.Hf;
    var rnd = seededRand(20261226);
    ctx.save();
    // 磨砂雾面的漫反射光斑
    var blobs = 30;
    for (var i = 0; i < blobs; i++) {
      var cx = rnd() * W;
      var cy = rnd() * H;
      var r = (0.035 + rnd() * 0.11) * W;
      var a = (dark ? 0.05 : 0.105) + rnd() * (dark ? 0.04 : 0.07);
      var grd = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      grd.addColorStop(0, 'rgba(255,255,255,' + a.toFixed(3) + ')');
      grd.addColorStop(0.65, 'rgba(255,255,255,' + (a * 0.4).toFixed(3) + ')');
      grd.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grd;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
    // 细密冰晶颗粒
    var dots = 180;
    ctx.fillStyle = dark ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.5)';
    for (var k = 0; k < dots; k++) {
      var dx = rnd() * W;
      var dy = rnd() * H;
      var dr = (0.0008 + rnd() * 0.0022) * W;
      ctx.beginPath();
      ctx.arc(dx, dy, dr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawWeave(ctx, g) {
    var step = Math.max(3, 0.0075 * g.Wf);
    var lw = Math.max(0.6, 0.0011 * g.Wf);
    ctx.save();
    ctx.lineWidth = lw;
    var i, n, y, x;
    for (i = 0, n = 0; i <= g.Wf; i += step, n++) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, g.Hf);
      ctx.strokeStyle = (n % 2 === 0) ? 'rgba(255,255,255,0.14)' : 'rgba(90,62,30,0.10)';
      ctx.stroke();
    }
    for (i = 0, n = 0; i <= g.Hf; i += step, n++) {
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(g.Wf, i);
      ctx.strokeStyle = (n % 2 === 0) ? 'rgba(90,62,30,0.10)' : 'rgba(255,255,255,0.14)';
      ctx.stroke();
    }
    ctx.restore();
  }

  /** 照片窗口周围的柔光，让照片像嵌进磨砂玻璃里 */
  function drawPhotoGlow(ctx, state, g, dark, d) {
    var Wf = g.Wf;
    ctx.save();
    var pad = 0.006 * Wf;
    ctx.shadowColor = d.glowColor || (dark ? 'rgba(255,255,255,0.32)' : 'rgba(255,255,255,0.85)');
    ctx.shadowBlur = 0.032 * Wf;
    ctx.fillStyle = dark ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.60)';
    roundRectPath(ctx, g.x - pad, g.y - pad, g.aw + pad * 2, g.ah + pad * 2, g.photoRadius + pad);
    ctx.fill();
    ctx.restore();
  }

  /** 胶片模拟印章（正片 / 瑞拉 / 维尔维亚 / 阿科罗斯） */
  function drawBadgeDecor(ctx, state, g, dark) {
    var d = frameDeco(state);
    var b = d && d.badge;
    if (!b || !b.text) return;
    var Wf = g.Wf;
    var label = String(b.text).toUpperCase();
    var sub = b.sub ? String(b.sub).toUpperCase() : '';
    var avail = Wf - 2 * g.x;

    var h = clamp(b.height || 0.038, 0.026, 0.052) * Wf;
    var padX, tw, subFs, subW, gap, total;
    function measure() {
      padX = h * 0.56;
      ctx.font = fontStr(800, h * 0.46, FONTS.sans, false);
      tw = ctx.measureText(label).width;
      subFs = h * 0.24;
      subW = 0;
      if (sub) {
        ctx.font = fontStr(700, subFs, FONTS.mono, false);
        subW = ctx.measureText(sub).width;
      }
      gap = sub ? h * 0.42 : 0;
      total = padX + tw + padX + (sub ? gap + subW : 0);
    }
    measure();
    var guard = 0;
    while (total > avail && h > 0.024 * Wf && guard < 24) {
      h *= 0.94;
      measure();
      guard++;
    }
    var x0 = g.x;
    var y0 = Math.max(0.006 * Wf, g.y * 0.5 - h / 2);
    ctx.save();
    roundRectPath(ctx, x0, y0, padX + tw + padX, h, h * 0.5);
    ctx.fillStyle = b.bg || '#22201d';
    ctx.fill();
    ctx.fillStyle = b.color || '#f6f1e4';
    ctx.font = fontStr(800, h * 0.46, FONTS.sans, false);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x0 + padX, y0 + h * 0.53);
    if (sub) {
      ctx.font = fontStr(700, subFs, FONTS.mono, false);
      ctx.fillStyle = b.subColor || (dark ? 'rgba(244,239,228,0.6)' : 'rgba(30,27,24,0.55)');
      ctx.fillText(sub, x0 + padX + tw + gap, y0 + h * 0.55);
    }
    ctx.restore();
  }

  /** 接触印样边缘的片号与刻度 */
  function drawEdgeCodes(ctx, state, g, dark) {
    var d = frameDeco(state);
    if (!d || !d.edgeCodes) return;
    var Wf = g.Wf;
    var codes = d.codes || ['12', '12A', '13', '13A', '14'];
    var fs = clamp(0.017 * Wf, 7, 0.02 * Wf);
    var color = d.edgeColor || 'rgba(240,178,62,0.9)';
    ctx.save();
    ctx.font = fontStr(700, fs, FONTS.mono, false);
    ctx.fillStyle = color;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    for (var i = 0; i < codes.length; i++) {
      var cy = g.y + g.ah * (0.1 + (i / (codes.length - 1)) * 0.8);
      ctx.fillText(codes[i], Wf - g.m * Wf * 0.74, cy);
      // 对应的小刻度
      ctx.fillRect(Wf - g.m * Wf * 0.96, cy - Math.max(0.6, fs * 0.06), g.m * Wf * 0.16, Math.max(1, fs * 0.12));
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = dark ? 'rgba(240,226,200,0.5)' : 'rgba(30,27,24,0.5)';
    ctx.font = fontStr(700, fs * 0.82, FONTS.mono, false);
    ctx.fillText(d.bottomLabel || 'LINKS · 400 · SAFETY FILM', g.x, g.Hf - Math.max(fs * 1.4, g.b * Wf * 0.2));
    ctx.restore();
  }

  /** 邮票齿孔：沿四边打孔（透明镂空） */
  function drawPerforation(ctx, g, d) {
    var r = clamp(d.perforateRadius || 0.014, 0.009, 0.02) * g.Wf;
    var gap = clamp(d.perforateGap || 0.048, 0.03, 0.08) * g.Wf;
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = '#000';
    var nx = Math.max(1, Math.round(g.Wf / gap));
    var ny = Math.max(1, Math.round(g.Hf / gap));
    var ix = g.Wf / nx;
    var iy = g.Hf / ny;
    var i;
    for (i = 0; i <= nx; i++) {
      var x = i * ix;
      ctx.beginPath(); ctx.arc(x, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x, g.Hf, r, 0, Math.PI * 2); ctx.fill();
    }
    for (i = 0; i <= ny; i++) {
      var y = i * iy;
      ctx.beginPath(); ctx.arc(0, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(g.Wf, y, r, 0, Math.PI * 2); ctx.fill();
    }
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
    var order = ['focal', 'equiv', 'aperture', 'shutter', 'iso', 'ev', 'lens'];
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

  function drawWatermarkClassic(ctx, state, g, dark) {
    var wm = state.wm || {};
    var styleId = WM_STYLES[wm.style] ? wm.style : 'editorial';
    var cfg = WM_STYLES[styleId];
    var Wf = g.Wf;
    var ts = (state.frame && state.frame.typeScale) || 1;
    var scale = clamp(wm.size || 1, 0.5, 2) * ts;
    var styleFamily = cfg.family || 'sans';
    var titleFamily = pickFont(wm.titleFont, cfg.titleFamily || styleFamily);
    var specFamily = pickFont(wm.specFont, cfg.specFamily || styleFamily);
    var title = slotHas(state, 'title') ? String(wm.title || '').trim() : '';
    var specs = slotHas(state, 'specs') ? composeSpecs(state, cfg.sep, cfg.upper) : '';
    var dateStr = slotHas(state, 'date') ? String((wm.params && wm.params.date && wm.params.date.value) || '') : '';
    if (dateStr) {
      var dateText = cfg.upper ? dateStr.toUpperCase() : dateStr;
      specs = specs ? specs + cfg.sep + dateText : dateText;
    }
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
        if (state.content && state.content.divider && hasTitle) {
          drawDividerLine(ctx, g.x, blockEnd + (specTop - blockEnd) * 0.48, g.aw, ink, 0.26, 0.0011 * Wf);
        }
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

  /* ---------------- 布局水印（照片外 / 照片内 · 标志组合 · 文字排版） ---------------- */

  function slotHas(state, kind) {
    var c = state.content && state.content.slots;
    if (!c) return true;
    return c.tl === kind || c.bl === kind || c.tr === kind || c.br === kind;
  }

  function brandWord(state) {
    var wm = state.wm || {};
    if (wm.brand && String(wm.brand).trim()) return String(wm.brand).trim().slice(0, 14).toUpperCase();
    var t = String(wm.title || '').trim();
    if (!t) return '';
    var tok = (t.split(/[\s\/|·]+/)[0] || '').replace(/[^0-9A-Za-z\u4e00-\u9fa5]/g, '');
    return tok.toUpperCase().slice(0, 10);
  }

  // 标志里已经印了品牌名时，把主标题开头重复的品牌词去掉（FUJIFILM + FUJIFILM X100VI → FUJIFILM X100VI）
  function stripBrandFromTitle(title, mark) {
    var t = String(title || '').trim();
    var m = String(mark || '').trim().toUpperCase();
    if (!t || !m) return t;
    var guard = 0;
    while (guard < 3) {
      var up = t.toUpperCase();
      if (up === m) { t = ''; break; }
      if (up.indexOf(m) !== 0) break;
      var rest = t.slice(m.length);
      if (rest && !/^[\s\-\/·|:：]/.test(rest)) break;
      t = rest.replace(/^[\s\-\/·|:：]+/, '').trim();
      guard++;
    }
    return t;
  }

  var MARK_OUTSIDE_IDS = ['left', 'right-spec', 'right', 'axis', 'row'];
  var MARK_INSIDE_IDS = ['left-corner', 'right-spec', 'right-corner', 'row', 'single', 'echo', 'axis'];

  function normalizeMark(lay, inside) {
    var id = (lay && lay.mark) || 'none';
    if (id === 'none') return 'none';
    if (inside) {
      if (MARK_INSIDE_IDS.indexOf(id) >= 0) return id;
      if (id === 'left') return 'left-corner';
      if (id === 'right') return 'right-corner';
      return 'none';
    }
    if (MARK_OUTSIDE_IDS.indexOf(id) >= 0) return id;
    if (id === 'left-corner') return 'left';
    if (id === 'right-corner') return 'right';
    if (id === 'single' || id === 'echo') return 'right';
    return 'none';
  }

  function drawBrandMark(ctx, text, x, y, size, color, align) {
    ctx.save();
    ctx.font = fontStr(800, size, FONTS.geometric, false);
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = color;
    var ls = Math.round(size * 0.14);
    try { ctx.letterSpacing = ls + 'px'; } catch (e) { /* ignore */ }
    ctx.fillText(text, x, y);
    try { ctx.letterSpacing = '0px'; } catch (e) { /* ignore */ }
    ctx.restore();
  }

  function drawDividerLine(ctx, x, y, w, ink, alpha, lw) {
    if (!(w > 4)) return;
    ctx.save();
    ctx.beginPath();
    ctx.strokeStyle = rgba(ink, alpha == null ? 0.26 : alpha);
    ctx.lineWidth = Math.max(1, lw || 1);
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y);
    ctx.stroke();
    ctx.restore();
  }

  function drawWatermarkLayout(ctx, state, g, dark, inside) {
    var wm = state.wm || {};
    var lay = state.layout || {};
    var cfg = WM_STYLES[WM_STYLES[wm.style] ? wm.style : 'editorial'];
    var Wf = g.Wf;
    var ts = (state.frame && state.frame.typeScale) || 1;
    var scale = clamp((wm.size || 1) * ts, 0.45, 2.4);
    var styleFamily = cfg.family || 'sans';
    var titleFamily = pickFont(wm.titleFont, cfg.titleFamily || styleFamily);
    var specFamily = pickFont(wm.specFont, cfg.specFamily || styleFamily);
    var title = slotHas(state, 'title') ? String(wm.title || '').trim() : '';
    var specs = slotHas(state, 'specs') ? composeSpecs(state, cfg.sep || ' · ', false) : '';
    var dateStr = slotHas(state, 'date') ? String((wm.params && wm.params.date && wm.params.date.value) || '') : '';
    var mark = brandWord(state);
    if (g.circle) inside = true;

    var hWidth = typeof lay.hWidth === 'number' ? clamp(lay.hWidth, 50, 100) : 100;
    var widthFactor = 0.70 + ((hWidth - 50) / 50) * 0.30;
    if (inside) scale = Math.min(2.4, scale * (0.84 + 0.16 * ((hWidth - 50) / 50)));
    var textLayout = inside ? (lay.textIn || 'simple-left') : (lay.text || 'classic');
    if (inside) {
      if (['simple-left', 'single-center', 'split', 'three-col'].indexOf(textLayout) < 0) textLayout = 'simple-left';
    } else if (textLayout === 'classic') {
      textLayout = 'simple-left';
    }
    var markRaw = inside ? (lay.markIn || 'none') : (lay.mark || 'none');
    var markId = normalizeMark({ mark: markRaw }, inside);
    if (markId === 'none' || !mark) markId = 'none';
    if (markId !== 'none' && title) title = stripBrandFromTitle(title, mark);
    if (!title && !specs && !mark && !dateStr) return;

    var protect = wm.protect || 'none';
    if (protect === 'auto') protect = 'none';
    var opacity = typeof wm.opacity === 'number' ? clamp(wm.opacity, 0.2, 1) : 1;
    var ink = inside ? (wm.ink === 'ink' ? '#161616' : '#ffffff') : resolveInk(state, dark);
    var dividerOn = !!(state.content && state.content.divider);

    var pad = 0.04 * Wf;
    var bx, by, bw, bh;
    if (inside) {
      bx = g.x + pad; bw = Math.max(10, g.aw - pad * 2);
      by = g.y + pad; bh = Math.max(10, g.ah - pad * 2);
    } else {
      var topPad = Math.max(0.026 * Wf, g.bottomH * 0.2);
      bx = g.x; bw = g.aw;
      by = g.bottomTop + topPad;
      bh = Math.max(0.02 * Wf, g.bottomH - topPad - 0.02 * Wf);
    }

    var tSize = (textLayout === 'exhibit' ? 0.041 : textLayout === 'title-sign' ? 0.037 : 0.032) * Wf * scale;
    var sSize = 0.0205 * Wf * scale;
    var mSize = 0.0185 * Wf * scale;
    var gapBase = Math.max(0.3 * tSize, 0.007 * Wf);
    var singleRow = (textLayout === 'split' || textLayout === 'three-col');

    var mW = 0;
    if (mark && markId !== 'none') {
      ctx.save();
      ctx.font = fontStr(800, mSize, FONTS.geometric, false);
      try { ctx.letterSpacing = Math.round(mSize * 0.14) + 'px'; } catch (e) { /* ignore */ }
      mW = ctx.measureText(mark).width;
      try { ctx.letterSpacing = '0px'; } catch (e) { /* ignore */ }
      ctx.restore();
    }
    var mGap = mW ? Math.max(0.012 * Wf, mSize * 0.5) : 0;

    var markLeft = !!mW && (markId === 'left' || markId === 'left-corner' || markId === 'row');
    var markRight = !!mW && (markId === 'right' || markId === 'right-corner' || markId === 'right-spec');
    var markSingle = !!mW && markId === 'single';
    var markEcho = !!mW && markId === 'echo';
    var markAxis = !!mW && markId === 'axis';

    var hasTitle = !!title;
    var hasSub = !!(specs || dateStr);
    var stackedSub = !!(specs && dateStr) && textLayout !== 'three-col';
    var dividerGap = (dividerOn && hasTitle && hasSub && !singleRow && !markSingle) ? sSize * 0.34 : 0;
    var gap = gapBase + dividerGap;
    var blockH;
    if (markSingle) blockH = mSize * 1.1;
    else if (singleRow) blockH = Math.max(tSize * 1.05, sSize * 1.2) + (stackedSub ? sSize * 0.95 : 0);
    else {
      blockH = (hasTitle ? tSize * 1.05 : 0) + (hasTitle && hasSub ? gap + sSize * 1.1 : hasSub ? sSize * 1.1 : 0) + (stackedSub ? sSize * 0.95 : 0);
    }
    if (markAxis) blockH += mSize * 1.25;

    var top;
    if (inside) {
      var vp = typeof lay.vPos === 'number' ? clamp(lay.vPos, 0, 100) : 100;
      top = by + Math.max(0, bh - blockH) * (vp / 100);
    } else {
      top = by;
    }
    top = Math.max(by - 0.01 * Wf, top);

    var insetX = (markLeft || markEcho) ? mW + mGap : 0;
    var rightReserve = (markRight || markEcho) ? mW + mGap : 0;
    var twBase = Math.max(20, bw - insetX - (markEcho ? mW + mGap : 0));
    if (markRight && !markSingle && !singleRow) twBase = Math.max(20, twBase - mW - mGap);
    if (inside && markRight && singleRow) twBase = Math.max(20, twBase - rightReserve);
    var tw = Math.max(20, twBase * widthFactor);

    // 照片内：按「水平位置」移动整块内容（含标志）；0 = 铺满靠左，100 = 收窄靠右
    var baseX = bx, tx = bx + insetX, edgeRight = bx + bw, centerX = bx + bw / 2, innerW = bw;
    if (inside) {
      var hp = typeof lay.hPos === 'number' ? clamp(lay.hPos, 0, 100) : (textLayout === 'single-center' ? 50 : 0);
      var rowW = bw;
      if (!markSingle) {
        var naturalW = Math.min(bw, insetX + tw + rightReserve);
        rowW = bw * (1 - 0.36 * (hp / 100));
        if (rowW > naturalW) rowW = naturalW;
      }
      baseX = bx + Math.max(0, bw - rowW) * (hp / 100);
      innerW = rowW;
      tx = baseX + insetX;
      edgeRight = baseX + rowW;
      centerX = baseX + rowW / 2;
      tw = Math.max(20, rowW - insetX - rightReserve);
    }

    if (protect === 'soft' || protect === 'glass') {
      var p = Math.max(0.012 * Wf, 0.012 * Wf * scale);
      var plateH = blockH + p * 1.5;
      var plateX = inside ? baseX : bx;
      var plateW = inside ? innerW : bw;
      roundRectPath(ctx, plateX - p, top - p * 0.75, plateW + p * 2, plateH, Math.min(plateH / 2, 0.02 * Wf));
      if (protect === 'soft') {
        ctx.fillStyle = inside ? 'rgba(10, 12, 16, 0.42)' : (dark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(28, 24, 18, 0.13)');
        ctx.fill();
      } else {
        ctx.fillStyle = inside ? 'rgba(255, 255, 255, 0.20)' : (dark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.40)');
        ctx.fill();
        ctx.save();
        ctx.lineWidth = Math.max(1, 0.0011 * Wf);
        ctx.strokeStyle = inside ? 'rgba(255, 255, 255, 0.5)' : 'rgba(255, 255, 255, 0.75)';
        ctx.stroke();
        ctx.restore();
      }
    }

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.textBaseline = 'alphabetic';

    var shadowOn = protect === 'shadow' || (inside && protect === 'none');
    function setShadow(size) {
      if (shadowOn) {
        ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
        ctx.shadowBlur = size * 0.36;
        ctx.shadowOffsetY = size * 0.04;
      } else if (protect === 'soft' || protect === 'glass') {
        ctx.shadowColor = inside ? 'rgba(0, 0, 0, 0.32)' : 'rgba(0, 0, 0, 0.14)';
        ctx.shadowBlur = size * 0.2;
        ctx.shadowOffsetY = 0;
      } else {
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;
      }
    }

    var titleBase = top + tSize * 0.82;
    var subBase = hasTitle ? titleBase + gap + sSize * 0.9 : top + sSize * 0.88;
    if (markAxis) { titleBase += mSize * 1.25; subBase += mSize * 1.25; }

    // 分隔线：机身与参数之间的一条细线
    if (dividerOn && hasTitle && hasSub && !markSingle && !singleRow) {
      drawDividerLine(ctx, tx, titleBase + gapBase * 0.48, tw, ink, 0.26, 0.0011 * Wf * scale);
    }

    function put(text, x, y, maxW, size, weight, family, alpha, align, italic) {
      if (!text) return 0;
      var fit = fitText(ctx, text, { size: size, weight: weight, family: family, italic: !!italic, maxWidth: maxW, minRatio: 0.5 });
      ctx.font = fit.font;
      ctx.textAlign = align || 'left';
      setShadow(fit.size);
      ctx.fillStyle = rgba(ink, alpha == null ? 1 : alpha);
      ctx.fillText(fit.text, x, y);
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      return fit.width;
    }

    if (!markSingle) {
      if (textLayout === 'single-center') {
        var cx = centerX;
        put(title, cx, titleBase, tw, tSize, cfg.titleWeight || 800, titleFamily, 1, 'center');
        if (specs) put(specs, cx, subBase, tw, sSize, cfg.specWeight || 500, specFamily, 0.78, 'center', !!cfg.specItalic);
        if (dateStr) put(dateStr, cx, subBase + (specs ? sSize * 0.95 : 0), tw, sSize * 0.92, 600, specFamily, 0.72, 'center');
      } else if (textLayout === 'split') {
        var sw = put(specs, tx + tw, titleBase, tw * 0.58, sSize, cfg.specWeight || 500, specFamily, 0.78, 'right', !!cfg.specItalic);
        put(title, tx, titleBase, Math.max(30, tw - (sw || 0) - 0.014 * Wf), tSize, cfg.titleWeight || 800, titleFamily, 1, 'left');
        if (dateStr) put(dateStr, tx + tw, subBase + (specs ? sSize * 0.95 : 0), tw * 0.58, sSize * 0.92, 600, specFamily, 0.72, 'right');
        if (dividerOn && hasTitle && hasSub) drawDividerLine(ctx, tx, titleBase + gapBase * 0.5, tw, ink, 0.22, 0.0011 * Wf * scale);
      } else if (textLayout === 'three-col') {
        put(title, tx, titleBase, tw * 0.44, tSize * 0.94, cfg.titleWeight || 800, titleFamily, 1, 'left');
        if (specs && dateStr) {
          put(specs, tx + tw * 0.7, titleBase, tw * 0.4, sSize, cfg.specWeight || 500, specFamily, 0.76, 'center', !!cfg.specItalic);
          put(dateStr, tx + tw, titleBase, tw * 0.3, sSize * 0.94, 600, specFamily, 0.72, 'right');
        } else {
          put(specs || dateStr, tx + tw, titleBase, tw * 0.56, sSize, cfg.specWeight || 500, specFamily, 0.78, 'right', !!cfg.specItalic);
        }
      } else if (textLayout === 'exhibit') {
        var cxx = centerX;
        put(title, cxx, titleBase, tw, tSize, cfg.titleWeight || 800, titleFamily, 1, 'center');
        if (specs) put(specs, cxx, subBase, tw, sSize, cfg.specWeight || 500, specFamily, 0.78, 'center', !!cfg.specItalic);
        if (dateStr) put(dateStr, cxx, subBase + (specs ? sSize * 0.95 : 0), tw, sSize * 0.92, 600, specFamily, 0.72, 'center');
      } else if (textLayout === 'title-sign') {
        put(title, tx, titleBase, tw, tSize, cfg.titleWeight || 800, titleFamily, 1, 'left');
        if (specs) put(specs, tx + tw, subBase, tw, sSize, cfg.specWeight || 500, specFamily, 0.78, 'right', !!cfg.specItalic);
        if (dateStr) put(dateStr, tx + tw, subBase + (specs ? sSize * 0.95 : 0), tw, sSize * 0.92, 600, specFamily, 0.72, 'right');
      } else {
        put(title, tx, titleBase, tw, tSize, cfg.titleWeight || 800, titleFamily, 1, 'left');
        var specAlign = (markId === 'right-spec') ? 'right' : 'left';
        var specX = specAlign === 'right' ? tx + tw : tx;
        if (specs) put(specs, specX, subBase, tw, sSize, cfg.specWeight || 500, specFamily, 0.78, specAlign, !!cfg.specItalic);
        if (dateStr) put(dateStr, specX, subBase + (specs ? sSize * 0.95 : 0), tw, sSize * 0.92, 600, specFamily, 0.72, specAlign);
      }
    }

    // 标志印记（照片内随「水平位置」整体移动）
    if (mW && markId !== 'none') {
      var markX = inside ? baseX : bx;
      var markR = inside ? edgeRight : bx + bw;
      var markC = inside ? centerX : bx + bw / 2;
      var markBaseline = Math.max(top + mSize * 0.88, markAxis ? top + mSize * 0.86 : titleBase);
      if (markSingle) {
        drawBrandMark(ctx, mark, markC, top + blockH / 2, mSize, rgba(ink, 0.96), 'center');
      } else if (markAxis) {
        drawBrandMark(ctx, mark, markC, top + mSize * 0.86, mSize, rgba(ink, 0.96), 'center');
      } else if (markLeft) {
        drawBrandMark(ctx, mark, markX, markBaseline, mSize, rgba(ink, 0.96), 'left');
        if (markEcho) drawBrandMark(ctx, mark, markR, markBaseline, mSize, rgba(ink, 0.96), 'right');
      } else if (markRight) {
        drawBrandMark(ctx, mark, markR, singleRow ? titleBase : top + mSize * 0.88, mSize, rgba(ink, 0.96), 'right');
      }
    }

    // 附加题字
    var caption = String(wm.caption || '').trim();
    if (wm.captionOn && caption && !markSingle) {
      var capSize = 0.028 * Wf * clamp(wm.size || 1, 0.5, 2);
      var capY = Math.min(top + blockH + capSize * 1.55, (inside ? g.y + g.ah : g.Hf) - 0.02 * Wf);
      var cFit = fitText(ctx, caption, { size: capSize, weight: 500, family: FONTS.serif, italic: true, maxWidth: inside ? innerW : bw, minRatio: 0.6 });
      ctx.font = cFit.font;
      ctx.textAlign = inside ? 'center' : 'left';
      setShadow(cFit.size);
      ctx.fillStyle = rgba(ink, 0.72);
      ctx.fillText(cFit.text, inside ? centerX : bx, capY);
    }
    ctx.restore();
  }

  function drawWatermark(ctx, state, g, dark) {
    var lay = state.layout || {};
    var inside = !!g.circle || lay.zone === 'inside';
    if (!inside && (lay.text || 'classic') === 'classic' && (!lay.mark || lay.mark === 'none')) {
      drawWatermarkClassic(ctx, state, g, dark);
      return;
    }
    drawWatermarkLayout(ctx, state, g, dark, inside);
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

  /* ---------------- 画框：新形状 / 模糊背景 / 纸质纹路 ---------------- */

  /** 把照片居中裁切铺满矩形并做模糊（先缩到很小再放大，得到柔和虚化） */
  function drawBlurCover(ctx, img, x, y, w, h, scrim, sw) {
    if (!img || w <= 1 || h <= 1) return;
    sw = sw || 20;
    var sh = Math.max(6, Math.round(sw * h / w));
    var c = document.createElement('canvas');
    c.width = sw; c.height = sh;
    var bx = c.getContext('2d');
    if (!bx) return;
    var ir = img.width / img.height, cr = sw / sh;
    var dw = ir > cr ? sh * ir : sw, dh = ir > cr ? sh : sw / ir;
    bx.imageSmoothingEnabled = true;
    try { bx.imageSmoothingQuality = 'high'; } catch (e) { /* ignore */ }
    bx.drawImage(img, (sw - dw) / 2, (sh - dh) / 2, dw, dh);
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    try { ctx.imageSmoothingQuality = 'high'; } catch (e) { /* ignore */ }
    ctx.drawImage(c, x, y, w, h);
    if (scrim > 0) {
      ctx.fillStyle = 'rgba(10, 13, 20, ' + scrim + ')';
      ctx.fillRect(x, y, w, h);
    }
    ctx.restore();
  }

  function drawBlurBackdrop(ctx, state, g) {
    var img = state.photo && state.photo.img;
    if (!img) return;
    drawBlurCover(ctx, img, 0, 0, g.Wf, g.Hf, 0, 20);
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(0, 0, g.Wf, g.Hf);
    ctx.restore();
  }

  function drawPaperTexture(ctx, state, g, dark, kind, strength) {
    if (!kind || kind === 'auto' || kind === 'none' || strength <= 0) return;
    var W = g.Wf, H = g.Hf;
    ctx.save();
    roundRectPath(ctx, 0, 0, W, H, g.frameRadius);
    ctx.clip();
    if (kind === 'paper') {
      var pat = ctx.createPattern(getGrainTile(), 'repeat');
      if (pat) {
        ctx.globalAlpha = 0.26 * strength;
        ctx.fillStyle = pat;
        ctx.fillRect(0, 0, W, H);
      }
    } else if (kind === 'weave') {
      ctx.globalAlpha = 0.45 + 0.55 * strength;
      drawWeave(ctx, g);
    } else if (kind === 'grid') {
      var step = Math.max(6, 0.021 * W);
      ctx.strokeStyle = dark ? 'rgba(255,255,255,' + (0.09 * strength) + ')' : 'rgba(30,26,20,' + (0.07 * strength) + ')';
      ctx.lineWidth = Math.max(0.6, 0.0009 * W);
      ctx.beginPath();
      var gx, gy;
      for (gx = step; gx < W; gx += step) { ctx.moveTo(gx, 0); ctx.lineTo(gx, H); }
      for (gy = step; gy < H; gy += step) { ctx.moveTo(0, gy); ctx.lineTo(W, gy); }
      ctx.stroke();
    } else if (kind === 'sand' || kind === 'speckle') {
      var rnd = seededRand(kind === 'sand' ? 91 : 173);
      var n = kind === 'sand' ? 900 : 280;
      var col = dark ? '255,255,255' : '44,34,22';
      var base = kind === 'sand' ? 0.11 : 0.16;
      for (var i = 0; i < n; i++) {
        var px = rnd() * W, py = rnd() * H;
        var r = (kind === 'sand' ? 0.35 + rnd() * 0.65 : 0.5 + rnd() * 1.4) * (W / 1000) * (0.7 + strength * 0.6);
        ctx.fillStyle = 'rgba(' + col + ',' + (base * strength * (0.35 + rnd())) + ')';
        ctx.beginPath();
        ctx.arc(px, py, Math.max(0.35, r), 0, Math.PI * 2);
        ctx.fill();
      }
    }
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

  /* ---------------- 相框质感（平坦 / 内嵌 / 拍立得压痕） ---------------- */

  function drawFrameQuality(ctx, state, g, dark) {
    var q = state.frame && state.frame.quality;
    if (!q || q === 'flat') return;
    var Wf = g.Wf, r = g.photoRadius;
    var d = Math.max(2, 0.006 * Wf);
    ctx.save();
    roundRectPath(ctx, 0, 0, Wf, g.Hf, g.frameRadius);
    ctx.clip();

    if (q === 'inset') {
      // 照片沉入相纸：窗口内侧左上压暗、右下反光
      ctx.save();
      roundRectPath(ctx, g.x, g.y, g.aw, g.ah, r);
      ctx.clip();
      var ig = ctx.createLinearGradient(0, g.y, 0, g.y + d * 1.6);
      ig.addColorStop(0, 'rgba(0,0,0,0.38)');
      ig.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = ig;
      ctx.fillRect(g.x, g.y, g.aw, d * 1.6);
      var lg = ctx.createLinearGradient(g.x, 0, g.x + d * 1.3, 0);
      lg.addColorStop(0, 'rgba(0,0,0,0.28)');
      lg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = lg;
      ctx.fillRect(g.x, g.y, d * 1.3, g.ah);
      var rg = ctx.createLinearGradient(g.x + g.aw, 0, g.x + g.aw - d, 0);
      rg.addColorStop(0, 'rgba(255,255,255,0.18)');
      rg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(g.x + g.aw - d, g.y, d, g.ah);
      ctx.restore();
      ctx.save();
      roundRectPath(ctx, g.x - 1, g.y - 1, g.aw + 2, g.ah + 2, r + 1);
      ctx.lineWidth = Math.max(1, 0.0014 * Wf);
      ctx.strokeStyle = dark ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.72)';
      ctx.stroke();
      ctx.restore();
    } else if (q === 'emboss') {
      // 拍立得压痕：相纸压边环（双线浮雕）+ 窗口内阴影
      var rw = Math.max(1.2, 0.0024 * Wf);
      ctx.save();
      roundRectPath(ctx, g.x - rw * 1.6, g.y - rw * 1.6, g.aw + rw * 3.2, g.ah + rw * 3.2, r + rw * 1.6);
      ctx.lineWidth = rw;
      ctx.strokeStyle = dark ? 'rgba(255,255,255,0.30)' : 'rgba(255,255,255,0.86)';
      ctx.stroke();
      roundRectPath(ctx, g.x - rw * 0.2, g.y - rw * 0.2, g.aw + rw * 0.4, g.ah + rw * 0.4, r + rw * 0.2);
      ctx.lineWidth = rw;
      ctx.strokeStyle = dark ? 'rgba(0,0,0,0.55)' : 'rgba(70,52,32,0.28)';
      ctx.stroke();
      roundRectPath(ctx, g.x, g.y, g.aw, g.ah, r);
      ctx.clip();
      var eg = ctx.createLinearGradient(0, g.y, 0, g.y + d * 1.2);
      eg.addColorStop(0, 'rgba(0,0,0,0.20)');
      eg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = eg;
      ctx.fillRect(g.x, g.y, g.aw, d * 1.2);
      var eb = ctx.createLinearGradient(0, g.y + g.ah, 0, g.y + g.ah - d * 0.8);
      eb.addColorStop(0, 'rgba(255,255,255,0.16)');
      eb.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = eb;
      ctx.fillRect(g.x, g.y + g.ah - d * 0.8, g.aw, d * 0.8);
      ctx.restore();
    }
    ctx.restore();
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

    // 胶片模拟印章（顶部留白里的胶囊标签）
    drawBadgeDecor(ctx, state, g, dark);

    // 接触印样片号与刻度
    drawEdgeCodes(ctx, state, g, dark);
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
    var deco = frameDeco(state) || {};
    var paperAlpha = (typeof f.alpha === 'number' && isFinite(f.alpha)) ? clamp(f.alpha, 0.15, 1) : 1;
    var translucent = paperAlpha < 0.985;
    var dark = f.inkDark === true || luminance(paper) < 0.42;

    if (f.blurBg && g.shape !== 'square') drawBlurBackdrop(ctx, state, g);

    ctx.save();
    roundRectPath(ctx, 0, 0, g.Wf, g.Hf, g.frameRadius);
    ctx.save();
    ctx.clip();

    // 相纸底色（磨砂 / 透明材质使用半透明相纸）
    ctx.save();
    ctx.globalAlpha = paperAlpha;
    if (deco.holo) {
      var holo = ctx.createLinearGradient(0, 0, g.Wf, g.Hf);
      holo.addColorStop(0, '#f9e6f2');
      holo.addColorStop(0.2, '#e4ecff');
      holo.addColorStop(0.4, '#dcf7f0');
      holo.addColorStop(0.6, '#fff3d2');
      holo.addColorStop(0.8, '#ffe2e8');
      holo.addColorStop(1, '#e9e0ff');
      ctx.fillStyle = holo;
    } else {
      ctx.fillStyle = paper;
    }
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
    ctx.restore();

    // 材质效果：玻璃反光 / 镭射幻彩 / 磨砂雾面 / 画布织纹
    if (deco.glass) drawGlassSheen(ctx, g, dark);
    if (deco.holo) drawHoloSheen(ctx, g);
    if (deco.frostTexture) drawFrostTexture(ctx, g, dark);
    if (deco.weave) drawWeave(ctx, g);

    // 相纸颗粒
    drawPaperGrain(ctx, g, f.grain * (translucent ? 0.8 : 1));

    // 纸质纹路（纸纹与色）
    if (typeof f.textureStrength === 'number') {
      drawPaperTexture(ctx, state, g, dark, f.texture, clamp(f.textureStrength, 0, 1));
    }

    // 相纸装饰（色带 / 齿孔 / 细线 / 顶部微缩字 / 印章 / 片号）
    drawPaperDecor(ctx, state, g, dark);

    // 磨砂材质：照片窗口周围的一圈柔光
    if (deco.frostGlow) drawPhotoGlow(ctx, state, g, dark, deco);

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
    if (g.photoRadius > 0.003 * g.Wf || translucent) {
      ctx.save();
      roundRectPath(ctx, g.x, g.y, g.aw, g.ah, g.photoRadius);
      ctx.lineWidth = Math.max(1, 0.0012 * g.Wf);
      ctx.strokeStyle = dark ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.10)';
      ctx.stroke();
      ctx.restore();
    }

    // 品牌撞色圈（如红圈镜头意象）
    drawPhotoRing(ctx, state, g);

    // 相框质感（内嵌 / 拍立得压痕）
    drawFrameQuality(ctx, state, g, dark);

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
    ctx.globalAlpha = Math.max(paperAlpha, 0.55);
    roundRectPath(ctx, 0.5, 0.5, g.Wf - 1, g.Hf - 1, g.frameRadius);
    ctx.lineWidth = Math.max(1, 0.0015 * g.Wf);
    ctx.strokeStyle = dark ? 'rgba(255,255,255,0.22)' : 'rgba(60,40,15,0.12)';
    ctx.stroke();
    ctx.restore();

    // 邮票齿孔：真正把边缘打穿（PNG 透明，JPG 露出衬底）
    if (deco.perforate) drawPerforation(ctx, g, deco);

    ctx.restore();
    return g;
  }

  /**
   * 整幅构图：开启「模糊背景」时，相纸居中浮在一整幅模糊照片衬底上。
   * 预览与导出共用，因此导出的成片自带这圈模糊背景边框。
   */
  function drawBlurScene(ctx, state, W) {
    var Wf = W / (1 + BLUR_PAD * 2);
    var g0 = getGeometry(state, Wf);
    var pad = BLUR_PAD * Wf;
    var outerW = Wf + pad * 2;
    var outerH = g0.Hf + pad * 2;
    var outerR = Math.min(outerW, outerH) * 0.05;
    var img = state.photo && state.photo.img;

    ctx.save();
    roundRectPath(ctx, 0, 0, outerW, outerH, outerR);
    ctx.clip();
    if (img) {
      drawBlurCover(ctx, img, 0, 0, outerW, outerH, 0.30, 16);
      var vg = ctx.createRadialGradient(outerW / 2, outerH / 2, Math.min(outerW, outerH) * 0.34, outerW / 2, outerH / 2, Math.max(outerW, outerH) * 0.74);
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(1, 'rgba(0,0,0,0.30)');
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, outerW, outerH);
    } else {
      ctx.fillStyle = '#1a1d22';
      ctx.fillRect(0, 0, outerW, outerH);
    }
    ctx.restore();

    // 相纸在模糊衬底上的柔和投影
    ctx.save();
    ctx.translate(pad, pad);
    ctx.shadowColor = 'rgba(4, 7, 12, 0.55)';
    ctx.shadowBlur = 0.055 * Wf;
    ctx.shadowOffsetY = 0.018 * Wf;
    ctx.fillStyle = 'rgba(18, 20, 24, 0.94)';
    roundRectPath(ctx, 0, 0, Wf, g0.Hf, g0.frameRadius);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(pad, pad);
    drawFrame(ctx, state, Wf);
    ctx.restore();

    return { width: outerW, height: outerH };
  }

  function drawScene(ctx, state, W) {
    if (!blurActive(state)) return drawFrame(ctx, state, W);
    return drawBlurScene(ctx, state, W);
  }

  /* ---------------- 导出 ---------------- */

  /**
   * 成片只保留「相框本体」：画布尺寸 = 相纸尺寸，不再外扩背景衬底与投影。
   * 长边即所选输出清晰度；PNG 的圆角外侧保持透明，JPG 用相纸底色填平圆角。
   */
  function computeDims(state, longEdge, format, bg) {
    var hr = getSceneRatio(state);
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
    var canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('无法创建导出画布');

    if (!d.transparent) {
      // JPG 没有透明通道：不透明相纸用相纸底色填平圆角；
      // 磨砂/透明/齿孔/镭射材质用浅色衬底垫在下面，让透出来的效果依然成立。
      var f = state.frame || {};
      var deco = frameDeco(state) || {};
      var a = (typeof f.alpha === 'number' && isFinite(f.alpha)) ? f.alpha : 1;
      var mat = (f.paper || '#f7f2e8');
      if (blurActive(state)) mat = '#15181d';
      else if (deco.perforate || deco.holo || a < 0.985) mat = '#e9e3d7';
      ctx.fillStyle = mat;
      ctx.fillRect(0, 0, W, H);
    }

    drawScene(ctx, state, W);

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
  global.JY.getSceneRatio = getSceneRatio;
  global.JY.blurActive = blurActive;
  global.JY.BLUR_PAD = BLUR_PAD;
  global.JY.getGeometry = getGeometry;
  global.JY.computePlacement = computePlacement;
  global.JY.drawFrame = drawFrame;
  global.JY.drawScene = drawScene;
  global.JY.estimateDims = estimateDims;
  global.JY.renderExport = renderExport;
  global.JY.exportFrame = exportFrame;
  global.JY.helpers = { clamp: clamp, hexToRgb: hexToRgb, luminance: luminance, rgba: rgba, mixHex: mixHex };
})(typeof window !== 'undefined' ? window : this);
