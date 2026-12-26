// 把 @capacitor/core + Filesystem + Share 打成一个普通 <script> 可加载的 IIFE，
// 暴露 window.JYNative，供无构建步骤的 app.js 调用。
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const outfile = path.join(root, 'bridge-dist', 'native-bridge.js');

fs.mkdirSync(path.dirname(outfile), { recursive: true });

const result = await build({
  entryPoints: [path.join(root, 'src', 'native-bridge.js')],
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: ['es2019'],
  minify: true,
  legalComments: 'none',
  outfile,
  metafile: true
});

const out = fs.statSync(outfile);
console.log(`[bridge] ${path.relative(root, outfile)}  ${(out.size / 1024).toFixed(1)} KB`);
