# LINKS · 拍立得工坊 — iOS App（Capacitor 封装）

把网页版「LINKS · 拍立得工坊」原样装进原生 iOS App：离线可用、照片仍在本机处理，导出成片后通过系统面板保存到相册或分享。

功能要点：导入照片后自动读取 EXIF 识别品牌与机型（富士 / 佳能 / 索尼 / 尼康 / 徕卡 / 松下 / 哈苏 / 理光 / 哈苏以外的手机品牌等 30+ 品牌），也可手动编辑；22 款相框（拍立得 / 胶片 / 画册 / 品牌四组）；机型与拍摄参数可分别切换 9 种字体。

| 项目 | 值 |
| --- | --- |
| 应用显示名 | LINKS（Bundle ID 仍为 `com.jiying.instantphoto`，覆盖安装不会变成第二个 App） |
| Bundle ID | `com.jiying.instantphoto`（可改，见下文） |
| 最低系统 | iOS 15.0 |
| 壳技术 | Capacitor 8.7.2（Swift Package Manager，无需 CocoaPods） |
| 原生插件 | `@capacitor/filesystem` 8.1.7、`@capacitor/share` 8.0.4 |
| 支持设备 | iPhone / iPad，竖屏与横屏 |

> 说明：本工程在 Windows 上通过 Capacitor CLI 生成完毕，并做了资源同步、配置校验与原生桥的浏览器模拟测试；**Xcode 编译与真机运行需要在 Mac 或 GitHub Actions 的 macOS 机器上完成**（见下文两种方式）。

---

## 目录结构

```
ios-app/
├── capacitor.config.json        # appId / appName / 主题底色 / WebView 配置
├── package.json                 # npm 脚本与依赖
├── scripts/
│   ├── build-native-bridge.mjs  # esbuild 打包原生桥 → bridge-dist/native-bridge.js
│   ├── sync-web.mjs             # 网页源码 → www/（注入 native-bridge.js）
│   └── make-ios-assets.py       # 生成 1024 图标与 2732 启动屏（已生成好，可重跑）
├── src/native-bridge.js         # 原生桥源码（Filesystem 写缓存 + Share 调起系统面板）
├── www/                         # 同步后的离线网页包（自动生成）
├── ios/                         # Capacitor 生成的 Xcode 工程（SPM）
│   └── App/App.xcodeproj
└── .github/workflows/ios-unsigned.yml   # 仅推送 ios-app/ 时使用的云构建
```

仓库根目录还有一份 `.github/workflows/ios-unsigned.yml`，用于**推送整个工作区**的云构建。

---

## 方式一：Mac + Xcode 直接装到自己的 iPhone（最直接）

准备：macOS、Xcode 15 及以上、Node.js 22、数据线、一个 Apple ID（免费个人团队即可）。

```bash
cd ios-app
npm install          # 国内网络慢可加：--registry=https://registry.npmmirror.com
npm run prepare:ios  # 打包原生桥 + 同步 www + cap sync
npx cap open ios     # 自动打开 ios/App/App.xcodeproj
```

在 Xcode 里：

1. 左侧选择 **App** 工程 → TARGETS 里的 **App** → **Signing & Capabilities**。
2. 勾选 **Automatically manage signing**，**Team** 选你的个人团队（Personal Team）。
3. 若提示 Bundle ID 已被占用，把 **Bundle Identifier** 改成 `com.你的名字.jiying`（只改 Xcode 这里即可；或改 `capacitor.config.json` 的 `appId` 后重新 `npm run sync`）。
4. 顶部设备选择你的 iPhone，点 ▶ 运行。
5. 首次安装后，在 iPhone 上：**设置 → 通用 → VPN 与设备管理** 信任你的开发者证书；iOS 16 及以上还需在 **设置 → 隐私与安全性 → 开发者模式** 打开开关并重启一次。

> 免费 Apple ID 签名的 App 有效期为 7 天，到期后在 Xcode 里重新运行即可；付费开发者账号（$99/年）为 1 年，并且可以发 TestFlight / 上架 App Store。

---

## 方式二：没有 Mac —— GitHub Actions 云构建免签名 IPA

仓库里已准备好工作流，会在 GitHub 的 macOS 机器上自动编译并产出 `Links-unsigned.ipa`。

**做法 A（推荐）：推送整个工作区**

```bash
git init -b main
git add .
git commit -m "feat: LINKS iOS 封装"
git remote add origin https://github.com/<你的账号>/<仓库名>.git
git push -u origin main
```

打开 GitHub 仓库 → **Actions** → 左侧 **生成 iOS 免签名 IPA** → 右侧 **Run workflow**。构建约 3–8 分钟，完成后在该次运行的 **Artifacts** 里下载 `Links-unsigned-ipa`，解压得到 `Links-unsigned.ipa`。

**做法 B：只推送 `ios-app/` 文件夹**

```bash
cd ios-app
git init -b main
git add .
git commit -m "feat: LINKS iOS"
git remote add origin https://github.com/<你的账号>/<仓库名>.git
git push -u origin main
```

`ios-app/` 里已经有同名工作流与已同步好的 `www/`，可以直接云构建。

**把未签名 IPA 装到 iPhone 上**

云构建产物是**未签名**的，不能直接安装，需要用电脑上的自签名工具用你的 Apple ID 重签并安装：

1. 在 Windows / macOS 安装 [Sideloadly](https://sideloadly.io/)（或 AltStore / 爱思助手等）。
2. 用数据线连接 iPhone，把 `Links-unsigned.ipa` 拖进 Sideloadly，输入你的 Apple ID，开始签名安装。
3. 首次安装后在 iPhone 上信任开发者证书（同上）。
4. 免费 Apple ID：7 天后过期需重签；AltStore 可在同一 Wi-Fi 下自动续签。付费开发者账号：有效期 1 年。

> 想上架 App Store 或 TestFlight，还是需要付费 Apple Developer Program，在 Xcode 中用正式证书 Archive，或接入 fastlane 等工具；未签名 IPA 只适合自己安装体验。

---

## 原生适配说明

### 1. 导出成片 → 保存到相册

iOS 的 WKWebView 不支持网页的 `<a download>` 保存 blob，所以原生环境下导出流程会自动切换：

```
导出完成 → 主按钮显示「保存到相册」并隐藏网页分享按钮
点击 → app.js: blobToBase64() → window.JYNative.saveAndShare()
     → Filesystem.writeFile(Cache/exports/<文件名>, base64)
     → Share.share({ files: [file://…] }) 调起 iOS 系统分享面板
     → 用户点「存储图像」→ 写入系统相册；也可 AirDrop / 发给 App
```

- 原生桥源码：`src/native-bridge.js`，由 `npm run build:bridge` 打成普通脚本 `www/native-bridge.js`（约 19 KB），因此**没有引入任何前端构建工具**，网页版仍可双击 `index.html` 打开。
- `sync-web.mjs` 只在原生包 `www/index.html` 里注入 `<script src="native-bridge.js" defer>`；根目录网页版完全不受影响。
- 普通浏览器中 `JYNative.isNative()` 返回 `false`，仍走原来的下载 / `navigator.share` 逻辑。
- 保存失败会提示重试并恢复按钮；用户关闭系统分享面板视为取消（官方 Share 插件会返回 `Share canceled`，原生桥已转为 `cancelled: true`），只轻提示「已取消，成片还在」，不会报保存失败。
- 弹窗关闭后重新打开会重置为「保存图片 / 保存到相册」的对应状态。

### 2. 外观与系统适配

- **图标与启动屏**：`ios/App/App/Assets.xcassets/` 已替换为 LINKS 的橙色拍立得图标（1024×1024 RGB，无透明通道）和米白启动屏（2732×2732，中央图标 +「LINKS / INSTANT PHOTO STUDIO」）。重新生成：`python scripts/make-ios-assets.py`（需要 Pillow）。
- **权限文案**：`Info.plist` 已添加 `NSPhotoLibraryUsageDescription`、`NSPhotoLibraryAddUsageDescription`、`NSCameraUsageDescription` 与 `ITSAppUsesNonExemptEncryption = false`。
- **安全区**：`viewport-fit=cover` + `styles.css` 中 `html.is-native` 补丁，按 `env(safe-area-inset-*)` 适配灵动岛 / 刘海、横屏圆角与底部 Home 指示条。
- **WebView 行为**：`contentInset: never`、关闭整体滚动回弹与链接预览、禁止缩放；编辑面板内部滚动与画布拖动不受影响。
- **离线**：所有资源打包进 App 的 `public/`；Service Worker 在 `capacitor://` 协议下自动跳过，PWA 安装按钮在原生环境隐藏。
- **选照片**：沿用系统文件选择器（相册 / 拍照 / 文件），可正常读取 EXIF；iOS 可能把 HEIC 转为兼容格式，个别参数缺失时可在水印面板手动填写。

---

## 改完网页版后如何更新 App

根目录网页文件（`index.html`、`styles.css`、`app.js`、`renderer.js`、`exif.js`、`samples.js`、`sw.js`、`assets/`）是唯一事实来源：

```bash
cd ios-app
npm run sync        # = 重新生成 www + cap sync ios（更新 App 内置网页包）
```

- 若改的是 `src/native-bridge.js`：`npm run prepare:ios`（会先重新打包桥，再同步）。
- 之后在 Xcode 重新 Run，或重新触发 GitHub Actions 即可。
- Xcode 设置改动（签名、Capabilities 等）不会被 `cap sync` 覆盖，但建议改完先提交 git。

## 常用命令

| 命令 | 作用 |
| --- | --- |
| `npm run build:bridge` | 打包 `src/native-bridge.js` → `bridge-dist/` |
| `npm run sync:web` | 根目录网页资源 → `www/` 并注入原生桥 |
| `npm run sync` | `sync:web` + `cap sync ios`（更新 Xcode 工程内的 `public/`） |
| `npm run prepare:ios` | `build:bridge` + `sync`（一条命令全量准备） |
| `npm run open` | 打开 Xcode 工程（仅 macOS） |
| `python scripts/make-ios-assets.py` | 重新生成 App 图标与启动屏 |

## 常见问题

- **npm 安装卡住 / 很慢**：加 `--registry=https://registry.npmmirror.com`。`node_modules` 请勿提交到 git。
- **Xcode 报找不到 Swift Package**：检查网络（需要访问 GitHub 拉取 `capacitor-swift-pm`），然后 File → Packages → Reset Package Caches，再 Build。
- **真机列表里没有 iPhone**：确认数据线支持传输、手机已点「信任此电脑」、iPhone 已开启开发者模式。
- **点保存后相册里找不到**：图片是在系统分享面板里点「存储图像」后才写入的，保存位置在「照片 → 最近项目」。
- **相机 / 相册权限被拒**：设置 → LINKS → 照片，改为「所有照片」或「添加照片」。
- **想改包名 / 应用名**：改 `capacitor.config.json` 的 `appId` / `appName` 后执行 `npm run sync`，并在 Xcode 的 Signing 里确认 Bundle Identifier 与 Team。

## 当前验证情况

- 网页版回归：`tests/functional.js` 87 项全过；`tests/mobile.js` 无异常；`tests/offline-file.js` 离线重载与 `file://` 直开正常（缓存版本 `links-v1.1.0`）。
- 原生桥模拟（Edge + mock `JYNative`，加载 `ios-app/www`）：`tests/native-bridge.js` 29 项全过 —— 原生模式下按钮切换为「保存到相册」、分享按钮隐藏、传给原生的文件名 / PNG / JPEG 数据与界面导出一致、失败提示与按钮恢复；同一份打包后的 `native-bridge.js` 在普通浏览器里加载正常、`isNative()` 为 false，仍显示「保存图片」，不产生任何异常。
- iOS 工程：Capacitor 8.7.2 CLI 以 SPM 生成；`Package.swift` 已包含 Filesystem / Share；`Info.plist`、共享 Scheme、图标（1024 RGB）、启动屏（2732）已校验。
- 工程完整性校验 34 项全过（配置 / SPM 清单 / pbxproj / Scheme / Info.plist / 图标启动屏 / 内置网页包逐字节比对 / 两份工作流）。
- LINKS 1.1 改版（无头 Chrome 实测 25 项全过）：页面与原生壳显示名均为 LINKS；示例图自动识别 `FUJIFILM X100VI`、导入 `cafe.jpg` 自动识别 `Canon EOS R6 Mark II`；机型可手动改写；22 款相框逐一选中并导出 PNG（长边 3072 px）全部成功；机型 / 参数字体切换生效；移动端 390×844 无横向溢出、分组筛选正常。
- 未在本机执行：`xcodebuild` 编译与真机安装（Windows 环境无 Xcode）。若云端首次构建遇到 Xcode 版本或签名相关报错，优先看 Actions 日志里 `xcodebuild` 的最后 40 行。
