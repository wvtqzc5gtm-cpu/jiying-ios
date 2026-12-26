// 把仓库根目录的网页版资源同步到 ios-app/www，并注入原生桥脚本。
// 根目录始终是唯一事实来源，改完网页版后重新执行 npm run sync 即可。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const iosRoot = path.resolve(here, '..');
const webRoot = path.resolve(iosRoot, '..');
const dest = path.join(iosRoot, 'www');
const bridge = path.join(iosRoot, 'bridge-dist', 'native-bridge.js');

const FILES = ['index.html', 'styles.css', 'exif.js', 'renderer.js', 'samples.js', 'app.js', 'sw.js', 'manifest.webmanifest'];
const DIRS = ['assets'];
const BRIDGE_TAG = '  <script src="native-bridge.js" defer></script>\n  <script src="app.js" defer></script>';

// 独立仓库模式：如果只把 ios-app/ 作为仓库推送，上级没有网页源码，则沿用已提交的 www/。
const hasUpstream = fs.existsSync(path.join(webRoot, 'index.html')) && fs.existsSync(path.join(webRoot, 'app.js'));
if (!hasUpstream) {
  if (fs.existsSync(path.join(dest, 'index.html')) && fs.existsSync(path.join(dest, 'native-bridge.js'))) {
    console.log('[sync-web] 未找到上级网页源码，沿用已提交的 ios-app/www');
    process.exit(0);
  }
  console.error('[sync-web] 既没有上级网页源码（../index.html），也没有已生成的 ios-app/www，无法同步');
  process.exit(1);
}

if (!fs.existsSync(bridge)) {
  console.error('[sync-web] 缺少 bridge-dist/native-bridge.js，请先执行 npm run build:bridge');
  process.exit(1);
}

fs.rmSync(dest, { recursive: true, force: true });
fs.mkdirSync(dest, { recursive: true });

let bytes = 0;
for (const name of FILES) {
  const from = path.join(webRoot, name);
  if (!fs.existsSync(from)) {
    console.error(`[sync-web] 找不到 ${name}`);
    process.exit(1);
  }
  fs.copyFileSync(from, path.join(dest, name));
  bytes += fs.statSync(from).size;
}
for (const dir of DIRS) {
  const from = path.join(webRoot, dir);
  fs.cpSync(from, path.join(dest, dir), {
    recursive: true,
    filter: (src) => !src.endsWith('_preview.png')
  });
}

// 原生包不需要 PWA manifest 与安装按钮带来的歧义，但保留文件不影响运行；
// 只做一件事：在 app.js 之前注入原生桥。
const htmlPath = path.join(dest, 'index.html');
let html = fs.readFileSync(htmlPath, 'utf8');
const plain = '  <script src="app.js" defer></script>';
if (!html.includes(plain)) {
  console.error('[sync-web] index.html 中未找到 app.js 的 script 标签，无法注入原生桥');
  process.exit(1);
}
html = html.replace(plain, BRIDGE_TAG);
fs.writeFileSync(htmlPath, html, 'utf8');

fs.copyFileSync(bridge, path.join(dest, 'native-bridge.js'));

const count = (function walk(p) {
  return fs.readdirSync(p, { withFileTypes: true }).reduce((n, d) => {
    const fp = path.join(p, d.name);
    return n + (d.isDirectory() ? walk(fp) : 1);
  }, 0);
})(dest);
console.log(`[sync-web] 已同步 ${FILES.length} 个文件 + assets/ 到 ios-app/www（${count} 个文件，源码约 ${(bytes / 1024).toFixed(0)} KB，另含原生桥）`);
