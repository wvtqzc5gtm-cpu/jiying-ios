# LINKS · 拍立得工坊 — iOS App（Capacitor 封装）

把网页版「LINKS · 拍立得工坊」原样装进原生 iOS App：离线可用、照片仍在本机处理，导出后由原生插件直接写入系统相册（不弹系统分享面板），并自动把正在编辑的照片（原图 + 设置）存进本机。

功能要点：导入照片后自动读取 EXIF 识别品牌与机型（佳能 / 索尼 / 尼康 / 徕卡 / 松下 / 哈苏 / 理光 / 奥之心 / 宾得 / 富士及手机品牌等 30+ 品牌），也可手动编辑；**37 款相框**（拍立得 5 / 胶片 10 / 画册 5 / 材质 6 / 品牌 11，含磨砂、烟熏磨砂、冰透玻璃、镭射幻彩、邮票齿孔、油画布、胶片模拟印章、接触印样片号等）；机型与拍摄参数可分别切换 9 种字体；移动端底部面板可上滑到顶只看预览细条、也可下滑收起，四个标签页支持左右滑动切换；相框按五个品类折叠，收起时每类是一条可左右滑动的缩略图横条、点标题再展开 5 列网格；「存档」标签页自动把正在编辑的照片保存在本机，下次打开自动恢复。

| 项目 | 值 |
| --- | --- |
| 应用显示名 | LINKS（Bundle ID 仍为 `com.jiying.instantphoto`，覆盖安装不会变成第二个 App） |
| Bundle ID | `com.jiying.instantphoto`（可改，见下文） |
| 最低系统 | iOS 15.0 |
| 壳技术 | Capacitor 8.7.2（Swift Package Manager，无需 CocoaPods） |
| 原生插件 | `@capacitor/filesystem` 8.1.7、`@capacitor/share` 8.0.4、自研 `LinksPhoto`（`SceneDelegate.swift` 内 `LinksPhotoPlugin`，用 `PHPhotoLibrary` 直接写入相册） |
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

### 1. 导出成片 → 直接写入系统相册（无需跳转系统保存面板）

iOS 的 WKWebView 不支持网页的 `<a download>` 保存 blob，所以原生环境下导出流程会自动切换：

```
点击导出 → 成片生成完成（弹窗显示「照片冲洗完成」）
     → app.js: autoSaveExportToAlbum()（无需用户再点保存）
     → blobToBase64() → window.JYNative.saveToAlbum({ filename, base64 })
     → native-bridge.js: registerPlugin('LinksPhoto').saveToAlbum(...)
     → ios/App/App/SceneDelegate.swift: LinksPhotoPlugin
     → PHPhotoLibrary.requestAuthorization(for: .addOnly)
     → PHAssetCreationRequest.forAsset().addResource(with: .photo, data: …)
     → 写入「照片 → 最近项目」，弹窗标题变为「已保存到相册」，按钮变「再保存一次」
```

- 原生插件源码位于 `ios/App/App/SceneDelegate.swift` 的 `LinksPhotoPlugin`（`CAPBridgedPlugin`，`jsName = "LinksPhoto"`，方法 `saveToAlbum` 返回 Promise）；在 `JiyingBridgeViewController.capacitorDidLoad()` 网页加载前调用 `bridge?.registerPluginInstance(LinksPhotoPlugin())` 注册。
- 原生桥源码 `src/native-bridge.js` 新增 `window.JYNative.saveToAlbum(opts)`；由 `npm run build:bridge` 打成普通脚本 `www/native-bridge.js`（约 19 KB），因此**没有引入任何前端构建工具**，网页版仍可双击 `index.html` 打开。
- `Info.plist` 已有 `NSPhotoLibraryAddUsageDescription`（仅申请「添加照片」权限，不读取相册）。
- 兜底：若运行在旧版原生壳（插件未注册，Capacitor 抛 `… is not implemented`），弹窗会自动改回「点保存到相册 → 系统面板选存储图像」的旧流程；权限被拒绝时提示去 设置 → LINKS → 照片 开启「添加照片」；其他失败给出重试提示并恢复按钮。
- 普通浏览器中 `JYNative.isNative()` 返回 `false`，仍走原来的下载 / `navigator.share` 逻辑，不会调用任何原生插件。
- 用户手动点「再保存一次」/「保存到相册」时优先复用 `saveToAlbum`；旧版壳（只有 `saveAndShare`）继续走 Filesystem 写缓存 + Share 系统面板，关闭面板视为取消。

### 2. 移动端交互：底部面板三档 + 标签页左右滑动

- 底部面板三档吸附（`sheetMode = 'split' | 'full' | 'peek'`）：
  - `split` 默认（预览约 48%–55%，取决于竖/横构图）；
  - 按住把手 / 标签栏向上拖到顶 → `is-sheet-full`：预览收成顶部约 50px 细条（只保留品牌栏与「更换照片」），设置区接近整屏，上方预览随拖动实时缩放并淡出；
  - 向下拖到底 → `is-sheet-peek`：预览几乎占满，面板只露 54px 把手与「上滑展开编辑」；
  - 单击把手在 `split ↔ peek` 间切换；拖动时面板与预览的重叠量随预览收起一起衰减，到顶不会盖住顶部栏。
- 四个标签页（相框 / 水印 / 导出 / 存档）支持在内容区左右滑动切换（`onTabSwipeDown/Move/Up`）：横向位移 ≥ 12px 且明显大于纵向才判定，面板跟手位移 24% 并轻微淡出，松手超过 `min(72, max(46, 宽 × 0.14))` 切页，首尾页越界只做回弹；切页带 `from-left / from-right` 滑入动画；滑动松手后 70ms 内吞掉 click 防止误触卡片。表单控件（滑块、输入框、开关）上的手势仍交给原生控件。
- 相框品类折叠（`buildPresetGrid` / `setCatOpen`）：
  - 五个品类（拍立得 / 胶片 / 画册 / 材质 / 品牌）各自是一张折叠卡片，默认全部收起；标题栏显示品类中英文名、款式数、当前操作提示与展开箭头（`aria-expanded`）。
  - 收起态：品类内款式排成单行横向滑动的缩略图条（`overflow-x: auto` + `scroll-snap`），左右滑动挑款式、点卡片即选；两侧边缘用 `mask-image` 淡出提示还能滑动（`has-more-left / has-more-right`），滑到头的方向自动取消淡出；副标题显示「N 款 · 左右滑动选择」。
  - 展开态：点击标题展开为 5 列网格展示该品类全部款式（手风琴，同时只展开一个），副标题变为「N 款 · 点标题收起」；展开后标题自动滚到面板顶部附近。
  - 选中某款时其所属品类标题出现橙色圆点（`has-active`）；若选中款在收起的横条外，会自动滚入可见范围（`revealActivePreset`），从展开网格收起后也会重新定位。
  - 横条上横向触摸滑动交给原生滚动，`onTabSwipeDown` 会跳过收起态横条（`.preset-cat:not(.is-open) .preset-grid`），不会误触发标签页切换；桌面端支持横向滚轮 / Shift+滚轮，并在精细指针设备上显示细滚动条。
- 四个标签更紧凑，320px 窄屏也不溢出。

### 3. 自动存档（「存档」标签页）

- 本机 IndexedDB：数据库 `links-drafts`，`meta` 存标题 / 更新时间 / 机型 / 相框 id / 缩略图（JPEG data URL）/ 完整状态快照，`files` 存原图 Blob（超过 30 MB 会自动缩到长边 3600 px 再存）；最多保留 12 张，超出自动清理最旧存档；全部只在本机，不上传。
- 触发时机：换图、切换相框、调边距 / 颗粒、改水印 / 字体 / 构图、切比例等任何会触发重绘的操作后 900ms 防抖自动保存；同一张照片持续更新同一条存档，不会重复堆积；正在编辑的照片存过原图后，后续只更新元数据与快照。
- 启动时若开启自动保存且有存档，自动恢复最近一张并提示「已恢复上次编辑的存档」；「存档」面板列出全部存档（缩略图 / 名称 / 机型 / 时间），可点卡片切换恢复、点「删除」移除，也可以「立即保存」手动落盘、用开关关闭自动保存（已有存档保留）。

### 4. 外观与系统适配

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
- **点保存后相册里找不到**：新版导出完成后会直接写入「照片 → 最近项目」，弹窗标题会变成「已保存到相册」；若仍看到「照片冲洗完成」且提示系统面板，说明是旧版壳的回退流程，需要点「保存到相册」再在系统面板里选「存储图像」。首次使用请允许 LINKS「添加照片」。
- **自动存档存在哪里**：只存在这台设备的 App 本机（IndexedDB），不会上传，也不会出现在系统相册；卸载 App 或清除站点数据会一并清除。
- **相机 / 相册权限被拒**：设置 → LINKS → 照片，改为「所有照片」或「添加照片」。
- **想改包名 / 应用名**：改 `capacitor.config.json` 的 `appId` / `appName` 后执行 `npm run sync`，并在 Xcode 的 Signing 里确认 Bundle Identifier 与 Team。

## 当前验证情况

- 网页版回归：`tests/functional.js` 87 项全过；`tests/mobile.js` 无异常；`tests/offline-file.js` 离线重载与 `file://` 直开正常（缓存版本 `links-v1.1.0`）。
- 原生桥模拟（Edge + mock `JYNative`，加载 `ios-app/www`）：`tests/native-bridge.js` 29 项全过 —— 原生模式下按钮切换为「保存到相册」、分享按钮隐藏、传给原生的文件名 / PNG / JPEG 数据与界面导出一致、失败提示与按钮恢复；同一份打包后的 `native-bridge.js` 在普通浏览器里加载正常、`isNative()` 为 false，仍显示「保存图片」，不产生任何异常。
- iOS 工程：Capacitor 8.7.2 CLI 以 SPM 生成；`Package.swift` 已包含 Filesystem / Share；`Info.plist`、共享 Scheme、图标（1024 RGB）、启动屏（2732）已校验。
- 工程完整性校验 34 项全过（配置 / SPM 清单 / pbxproj / Scheme / Info.plist / 图标启动屏 / 内置网页包逐字节比对 / 两份工作流）。
- LINKS 1.1 改版（无头 Chrome 实测 25 项全过）：页面与原生壳显示名均为 LINKS；示例图自动识别 `FUJIFILM X100VI`、导入 `cafe.jpg` 自动识别 `Canon EOS R6 Mark II`；机型可手动改写；22 款相框逐一选中并导出 PNG（长边 3072 px）全部成功；机型 / 参数字体切换生效；移动端 390×844 无横向溢出、分组筛选正常。
- 未在本机执行：`xcodebuild` 编译与真机安装（Windows 环境无 Xcode）。若云端首次构建遇到 Xcode 版本或签名相关报错，优先看 Actions 日志里 `xcodebuild` 的最后 40 行。

### LINKS 1.2 改版验证（无头 Chrome 实测 73 项全过）

- **相框扩充到 37 款**：拍立得 5 / 胶片 10（新增正片、瑞拉、维尔维亚、阿科罗斯印章与接触印样）/ 画册 5（新增加油画布）/ 材质 6（磨砂白、烟熏磨砂、冰透玻璃、镭射幻彩、邮票齿孔、奶霜磨砂）/ 品牌 11（新增松下、奥之心、宾得）。37 款逐一走预览绘制 + PNG + JPG 导出（长边 900）全部无异常、尺寸一致、圆角外透明；磨砂 / 冰透 / 烟熏 / 奶霜 PNG 采样验证为半透明相纸（如 frosted alpha≈0.6、ice alpha≈0.36），经典 / 镭射 / 邮票为不透明。
- **面板上滑到顶**：390×844 模拟拖动把手，`is-sheet-full` 生效后预览收成 50px 细条、面板顶部紧贴预览下沿、设置区高度由约 405px 提升到 612px；继续下拖进入 `is-sheet-peek`（面板只露 54px）、上滑回 `split`（预览恢复约 48%、提示文案「上滑看更多设置」）；单击把手在 split/peek 间切换。
- **标签页左右滑动**：在内容区模拟横向拖动，依次完成 相框 → 水印 → 导出 → 存档 与反向切换，首尾页越界不误切；切页分别带 `from-right` / `from-left` 动画，滑动结束 transform / opacity 复位。
- **自动存档**：改相框后 1.7s 内 IndexedDB 出现 1 条存档（含 JPEG 缩略图、半透明 alpha 快照）；继续改邮票 + 边距 9% 仍更新同一条 id；刷新页面后自动恢复照片、边距 9% 与自定义状态并提示「已恢复上次编辑的存档」；「立即保存」、关闭自动保存不再写档、重新开启后补存、删除存档同步清空 meta 与 files、换图新建第二条并点击旧存档切回，全部通过。
- **原生直接保存相册**（mock `window.JYNative`）：导出完成自动调用 `saveToAlbum`（未调用 `saveAndShare`）、弹窗直接显示「已保存到相册 / 已存入相册」、分享按钮隐藏、按钮变「再保存一次」并可再次写入；权限拒绝、插件未实现（自动回退系统面板提示）、其他失败三条异常路径的文案与按钮恢复均符合预期。`src/native-bridge.js` 已重新打包并同步到 `www/` 与 `ios/App/App/public/`，`node --check` 全部通过。
- **回归**：桌面 1280×860 双栏布局、移动端 390 与 320 窄屏均无横向溢出；桌面端不启用移动端抽屉类；桌面端存档标签可查看 2 条存档。
- **未在本机验证**：`LinksPhotoPlugin` 的 Xcode 编译与真机相册写入需由 GitHub Actions 的 macOS 构建确认（Swift 代码与 Capacitor 8 `CAPBridgedPlugin` 签名已按官方 Share 插件写法核对）。

### LINKS 1.3 改版验证（无头 Chrome 实测 30 项全过）

- **折叠结构**：5 个品类按 拍立得 / 胶片 / 画册 / 材质 / 品牌 顺序渲染，款式数 5 / 10 / 5 / 6 / 11 共 37 款，计数徽标一致；初始全部收起（无 `is-open`、`aria-expanded=false`、副标题「N 款 · 左右滑动选择」）；旧分组 chip 与旧 `#presetGrid` 已移除。
- **收起态横向滑动**：横条为 `display:flex / nowrap / overflow-x:auto`，所有卡片保持同一行、宽约 104px（3.0 风格改版后的尺寸），品牌条内容宽 900+ 超过可视宽 348 可滑动；`touch-action: pan-x pan-y` 允许横向手势；初始右侧淡出开启、滑到末尾后左侧淡出出现且右侧消失。
- **折叠条内选择**：点选末尾的「宾得红条」后 `#presetState` 更新、卡片高亮 `aria-pressed=true`、品牌标题出现 `has-active` 圆点、偏好写入 `links.prefs.v1`，横条自动滚动把选中款带入可见区且仍保持收起；从展开态收起后也会重新定位到选中款。
- **手风琴展开 / 收起**：点「胶片」标题后单开为 3 列网格（10 款，3.0 风格改版后的列数）且副标题改为「10 款 · 点标题收起」；再点「材质」时「胶片」自动收起，「材质」以 3 列网格展开 6 款；再次点击全部收起并恢复横条与提示。
- **手势不冲突**：在折叠条上合成横向 pointer 拖动不会切标签（面板无 transform / opacity / `is-swiping`）；CDP 真实触摸事件在品牌横条上左滑可让 `scrollLeft` 增大且当前标签仍为「相框」；在标题等非横条区域左滑仍可切到「水印」；桌面横向滚轮可翻看横条。
- **未在真机验证**：iOS 真机上的横条滑动手感与惯性（依赖 WKWebView 原生滚动，样式与 Chrome 基本一致），需安装新包后确认。

### LINKS 3.0 改版验证（留白印风格，无头 Chrome 实测 29 项全过）

- **整体配色改为留白印式黑白极简**：浅灰蓝留白底（舞台 `#e7ebf0`、面板 `#f5f7fa→#eef1f5`）、纯白圆角卡片、唯一强调色改为黑白（`#1f2329` / `#17191d`），水印、字体、画幅、格式、分辨率、存档卡片等选中态统一为白底 + 深色描边 + 黑底白勾；预览默认底色更名「雾白」（清透留白）。
- **顶部悬浮胶囊**：左上为当前相框胶囊（单色 logo + 相框名，自选相框时显示小圆点）与「+ 存模板」按钮；右上为相册换图 / 导出 / 更多三个圆形按钮。更多菜单 5 项：导入照片、立即保存、查看存档、重置构图、移除当前照片（移除后回到空态、导出置灰并删除该照片存档），菜单按按钮位置定位、点击外部 / Esc / 滚动 / 缩放自动关闭，全屏设置态下仍完整落在视口内。
- **底部悬浮栏**：旧标签栏与底部导出按钮替换为黑色毛玻璃胶囊导航（模板 / 水印 / 导出 / 存档 四个竖排图标文字，激活项黑底白字胶囊）+ 右侧 62px 白色圆形导出按钮（无照片时置灰 `is-idle`，有照片后激活并打开导出弹窗）；移动端 320–900px 均无横向溢出，桌面 1280 双栏时悬浮栏收在面板内。
- **面板与舞台**：移动端隐藏照片条，面板上沿悬浮圆角 30px，三档上滑 / 下拖与紧凑态 `pointer-events` 逻辑保留；设置分区标题、色板、滑块、开关、分段、背景卡、格式卡、存档卡统一为白卡 + 细灰边 + 大圆角；提示、弹窗、Toast 位置随悬浮栏上移避开遮挡。
- **回归**：1.3 折叠品类 30 项在新风格下全部通过（折叠条卡片宽约 104px、展开为 3 列网格）；3.0 新 UI 29 项全过（含移动端 390 / 320、桌面 1280、空态、全屏态、弹窗生成成片、全程无 console.error）；`sw.js` 缓存版本升至 `links-v1.3.0`，`www/` 已同步到 `ios/App/App/public/` 并逐字节比对一致。
- **截图核对**：移动端相框 / 水印 / 导出 / 存档 / 更多菜单 / 导出完成弹窗 / 空态 / 全屏态，以及桌面端双栏与展开菜单均已逐张目检，符合留白印清爽留白风格。
- **未在真机验证**：iOS WKWebView 下的毛玻璃（`backdrop-filter`）效果与悬浮胶囊安全区，需安装新包后确认。

### LINKS 3.1 改版验证（液态玻璃悬浮层，无头 Chrome 实测通过）

- **顶部胶囊合并为液态玻璃**：左上「当前相框 + 存模板」合为一枚玻璃胶囊（中间发丝分隔线，悬停/按压变为小玻璃泡），右上三按钮胶囊与「更多」菜单同材质；所有悬浮层叠加半透明渐变、`backdrop-filter: blur(22px) saturate(1.9) brightness(1.06)`、渐变亮边（`mask-composite: exclude` 的 1px 折射环）、左上弧光与右下回光两层高光、底部内折射阴影与柔和外投影；不支持毛玻璃的环境自动退化为乳白半透明。
- **底部悬浮栏**：导航胶囊与圆形导出按钮改为玻璃材质，导出按钮带玻璃球高光；全屏上滑时卡片内容可从玻璃后透出模糊；面板底色改为浅冷灰渐变让玻璃更有层次；激活标签仍为黑底白字胶囊。
- **尺寸与边界实测**（390×844 / 320×640 / 1280×860，含打开更多菜单）：均无横向溢出（`scrollWidth == innerWidth`），顶部左右胶囊不重叠且都在屏内，底部导航 + 导出按钮不越界，更多菜单宽 248px 且完整落在视口内（320 屏 `x=54..302`，390 屏 `x=124..372`）；全程无 console 报错。
- **截图目检**：空态、示例图相框页、导出页、全屏设置态、更多菜单、320 窄屏、桌面双栏均逐一核对，玻璃质感、文字对比度与图标清晰度正常；`sw.js` 缓存版本升至 `links-v1.3.1`，`www/` 已同步到 `ios/App/App/public/`。
- **未在真机验证**：iOS WKWebView 的 `-webkit-backdrop-filter` 模糊强度、滚动时玻璃层重绘性能与刘海屏安全区位置，需安装新包后确认。

### LINKS 4.0 改版验证（内容矩阵：模板/布局/内容/样式 + 底部弹层，无头 Chrome 实测通过）

- **底栏改为 5 标签**：模板 / 布局 / 内容 / 样式 / 存档 + 圆形导出；320px 窄屏五个标签均在胶囊内（约 44px/个）且无横向溢出。
- **布局面板**：照片外 / 照片内分段切换；照片外「标志组合」5 款（左侧标志、右标配参、右侧标志、中轴对称、标志同排）+「文字排版」7 款（跟随水印风格、简洁左排、单列居中、对开双栏、居中展签、标题落款、三列页脚）；照片内提供 顶部/正中/底部 位置卡、水平（铺满）与垂直滑杆，以及「标志印记」7 款（左标角标、右标配参、右标角标、标志同排、单枚印记、左右呼应、中轴对称）+「文字排版」4 款。选择后实时重绘预览：照片内水印绘制在照片之上，支持 4 档可读性保护（无 / 轻阴影 / 柔和底色 / 液态玻璃）与不透明度。
- **内容面板**：内容排布 2×2 槽位（左上、右侧、左下、右下），点开槽位弹层可将每个位置设为 机型 / 拍摄参数 / 拍摄日期 / 品牌标志 / 不显示；「拍摄参数」摘要卡点击打开底部「拍摄参数」弹层（机型/主标题、焦距 mm、35mm 等效焦距、光圈 f/、快门 + 8 个快捷芯片、ISO、曝光补偿、镜头、拍摄日期，逐项开关与「填入今天」）；「胶片日期印」行内可填日期并切换开关；水印风格、附加题字、对齐、颜色、字号保留。
- **样式面板**：字体（机型/参数字体各 9 款 + 可读性保护 + 不透明度）、纸纹与色（7 种纸色 + 自定义、7 种纸质纹路 跟随模板/无/拍立得相纸/细砂/织纹/网格/纸屑、纹理强度、相纸颗粒）、画框比例（6 种照片外框 跟随模板/无框/细框/底栏/四周留白/宽底留白、6 种画框比例、直角/圆角/圆形 + 模糊背景、边距/顶部/底部/圆角滑杆）。圆形为 1:1 画布圆形相纸；模糊背景把原图模糊铺在圆角/圆形之外。
- **其他**：右上胶囊新增撤销按钮（记录最近 40 步，兼容相框/水印/布局/内容/样式/导出设置，恢复到上一步并提示「已撤销上一步」）；缺参数时舞台左上出现「未读取到参数，点此手填」玻璃提示胶囊，点击直达拍摄参数弹层；更多菜单新增「导出设置」，原有导出设置（底色/格式/清晰度/摘要）移入底部弹层，点「开始冲洗」直接生成成片（实测 PNG 1817×3073 约 9.2MB 生成成功并显示尺寸信息）。
- **回归**：旧相框折叠、经典水印风格（默认布局=跟随水印风格 + 无标志）保持不变；`sw.js` 缓存版本升至 `links-v1.4.0`，`www/` 已同步到 `ios/App/App/public/` 并逐字节比对一致；全程无 console 报错。
- **未在真机验证**：iOS WKWebView 下底部弹层滚动惯性、canvas 文字阴影/玻璃底板效果与圆形相框的导出锐度，需安装新包后确认。

### LINKS 4.1 改版验证（机型去重 + 功能整合，无头 Chrome 实测通过）

- **修复机型重复显示**：品牌标志（如 `FUJIFILM`）与主标题（`FUJIFILM X100VI`）同时出现时，渲染前自动把标题开头已由标志显示的品牌词剥离（`FUJIFILM + FUJIFILM X100VI → FUJIFILM X100VI`，连续重复也只保留一个；Canon / SONY / NIKON / Leica / OM SYSTEM / PHASE ONE 等同样生效）；标题只剩品牌时只画标志；标题被手动改写后品牌改从新机型重新提取，EXIF 识别时记录真实品牌名（含多词品牌），`wm.brand` 随偏好/快照/存档保存。
- **水印外观合并到「样式 → 水印」**：原「内容 → 水印风格」移入样式页，与机型字体、参数字体、水印颜色、水印字号、可读性保护、不透明度放在同一页；切换水印风格会把单独替换过的机型/参数字体复位为「跟随风格」，字体卡片改为「风格基础上单独替换」。
- **其余重复功能整合**：删除「内容」页与布局「文字排版」重复的对齐方式（左/中/右）；「内容排布」槽位移除「标志」（仅保留 机型 / 拍摄参数 / 拍摄日期 / 不显示），标志统一由「布局 → 标志组合 / 标志印记」控制并新增「不显示」卡片（照片外 6 款、照片内 8 款）；拍摄日期不再混进参数串重复出现，只由「内容 → 拍摄日期」槽位（独立成行）与胶片日期印控制，拍摄参数弹层移除重复的日期行；顺带清理导出设置弹层重复的「导出设置」标题与重复 `exportDims` id。
- **回归**：载入示例图（FUJIFILM X100VI）→ 布局选「左侧标志」画布显示 `FUJIFILM X100VI`（单次）、参数行不含日期；选择「拍摄日期」槽位后日期只出现一次；切换风格后字体复位为 auto；320×640 样式页无横向溢出；全程无 console 报错。`sw.js` 缓存版本升至 `links-v1.4.1`，`www/` 已同步到 `ios/App/App/public/` 并逐字节比对一致。
- **未在真机验证**：iOS WKWebView 下品牌标志字距（`letterSpacing`）与长品牌名的剥离效果，需安装新包后确认。

### LINKS 4.2 改版验证（非拍立得相框矩阵 + 照片内定位 / 分隔线 / 质感 / 我的模板，无头 Chrome 实测全过）

- **模板库扩充到 54 款（新增 17 款）**：照片外 12 款（本色、经典白栏、留白、素描、夜幕、展签、旅记、银盐、余白、相机展签、拍立得、拟真拍立得），照片内 5 款（液态玻璃、随拍署名、一枚印记、摄影页脚、片尾）；模板面板改为「分类筛选 chips（全部/照片外/照片内/拍立得/胶片/画册/材质/品牌/我的）+ 3 列平铺网格」，照片内模板卡片带「照片内」角标。
- **模板套用联动**：照片内模板自动切到「布局 → 照片内」并套用对应标志印记 / 文字排版 / 水印风格 / 保护；选择照片外模板自动切回照片外；保留用户已选相框形状与模糊背景；「存模板」/ 更多菜单「存为我的模板」把当前相框（含质感/纸纹）、布局（含 hPos/vPos）、内容槽位与分隔线、水印（风格/字体/颜色/保护/不透明度）存进本机 localStorage，自动跳到「我的」分类，卡片右上 × 可删除，刷新后仍在。
- **布局「照片内」**改为 3×3 九宫格（左上 … 右下）+ 水平（0–100%）/ 垂直（0–100%）双滑块，两者双向同步；渲染端重写照片内整块定位：水平 0 = 铺满靠左，100 = 收窄靠右（整块随 hPos 平移，split / three-col 整行也会收窄移动），标志、印记、附加题字同步随动；顺带修复 split / three-col 行内右侧标志与参数重叠（为右侧标志预留位置）。
- **内容页新增「内容分隔线」开关**：经典多行水印在机型与参数之间绘制一条细线并增加行距，照片内多行排版与 split 同样生效；实测切换预览像素变化、再关恢复一致。
- **样式「画框比例」新增「相框质感」分段**：平坦 / 内嵌（照片窗口内阴影与高光）/ 拍立得压痕（窗口外两圈浮雕描边 + 上下渐变，拟真拍立得模板默认启用），可随模板套用与存入我的模板；画幅比例新增 4:5（原 4:3 改为 4:5），共 原始 / 1:1 / 4:5 / 3:4 / 3:2 / 16:9。
- **偏好 / 撤销 / 存档 / 自动草稿**全部覆盖新字段（quality、shape、blurBg、texture、textureStrength、hPos、divider、title/caption/params、dateStamp）；修复「刷新后自动恢复的旧草稿快照覆盖较新偏好」：偏好记录 savedAt，启动自动恢复时若偏好比草稿新则保留偏好（手动打开旧存档仍按存档状态恢复）。
- **无头 Chrome 实测（390×844，全程 0 console error / 异常）**：分类筛选计数 12 / 5 / 5 / 10 / 5 / 6 / 11 与总数 54 一致；54 款模板逐个点选，`topPresetName` / 高亮卡片 / 分区显隐正确，17 款新模板截图目检；九宫格 9 个位置渲染结果两两不同且滑块数值 0 / 50 / 100 对应；分隔线外/内开 → 关像素恢复；质感三档、6 种比例、3 种形状、模糊背景切换均实时生效；我的模板存（localStorage 1 条、含新字段）→ 切别的模板 → 点回还原 → 删除后回到空态、总数回到 54；刷新后恢复「一枚印记」与照片内分区；导出弹窗生成 1845×3072 PNG 8.1MB 并正常显示；320 / 390 / 430 三档宽度均无横向溢出（docOver=0、tabScrollOver=0）；`sw.js` 缓存版本升至 `links-v1.5.0`，`www/` 已同步到 `ios/App/App/public/` 并逐字节比对一致。
- **未在真机验证**：iOS WKWebView 下新模板（夜幕 / 银盐 / 拟真拍立得压痕）在真机屏幕的对比度与浮雕质感，以及原生相册直存流程，需安装新构建后确认。

### LINKS 4.3 改版验证（初始简洁界面 + 模糊背景边框 + 底栏/无框参数模板 + 字体合并，无头 Chrome 实测全过）

- **初始界面简洁化（留白印式空态）**：移动端（≤900px 且高>540px）底部面板默认收起，画面只保留整屏预览 + 顶部玻璃胶囊 + 底部悬浮菜单栏（模板 / 布局 / 内容 / 样式 / 存档 + 圆形导出）。点任一底部标签展开面板；再点当前标签、或按住手柄下滑超过 42% 收起；仍支持上滑到顶看更多设置。未选照片时顶部只显示品牌胶囊（隐藏存模板与撤销），空态改为一张可点击的白色相纸卡「选一张照片，开始装裱」+ LINKS 品牌字 + 示例参数行，下面仅保留两个示例入口；选好照片后仍保持收起状态，直接看大图。
- **模糊背景真正实现**：开启「样式 → 画框比例 → 模糊背景」后，相纸居中浮在一整幅模糊照片衬底上（16px 缩略放大虚化 + 压暗 30% + 暗角 + 相纸投影），预览与导出共用 `drawScene`，导出的成片自带这圈模糊背景边框（3K PNG 导出 3072×2978，13.7MB）；直角（方形）自动关闭模糊背景，关闭后渲染与开启前像素一致。
- **新增 2 款相框模板（共 56 款，照片外 13 / 照片内 6）**：`底栏参数`（四面细白边 + 底部白栏只印机型与拍摄参数）、`无框参数`（无相纸边框，照片铺满并在左下角直接叠加机型与拍摄参数，字重与字号按留白印/小红书风格放大）；同步加入分类筛选、缩略图、我的模板与偏好存档。
- **水印风格与字体合并**：样式 →「水印」页把「机型字体 / 参数字体」两栏合并为一栏「字体」（同时作用于机型与参数），需要时可展开「分别设置机型与参数字体」；「字号 + 不透明度」合入「颜色与大小」；「水印风格」只负责整体文字气质，切换风格时字体复位为「跟随风格」；偏严保存/恢复、我的模板与撤销快照均兼容 `titleFont/specFont` 分别设置状态。
- **无头 Chrome 实测（390×844，全程 0 console error）**：初始收起（面板内容高度 0，舞台满屏 844px，无横向溢出，空白相纸卡可点）；选示例后仍收起、顶栏显示经典 + 存模板；点标签展开（舞台 381px / 面板 463px），再点当前标签收起；分类筛选计数 13 / 6 / 5 / 10 / 5 / 6 / 11 = 56 与总数一致；56 款模板逐一点选顶部名称/高亮/分区正确，像素两两区分 ≥40；模糊开→渲染与导出尺寸变化，直角自动关闭，重新开启恢复一致；导出模糊背景 PNG 3072×2978 成功渲染；我的模板存（含 blurBg/shape/layout）→ 切走 → 套用还原 → 删除回空态且总数回到 56；字体统一选衬线 → 展开分别设置 → 参数改等宽 → 切风格后全部复位；照片内九宫格 3 档像素两两不同，滑块 50/50 同步高亮正中；分隔线开/关像素变化并复原；刷新后恢复「无框参数 + 模糊背景」且保持收起；鼠标模拟拖手柄下滑 336px 收起、上滑 416px 到顶；320 / 390 / 430 三档宽度初始、载入、展开面板均无横向溢出；1280×800 桌面端左栏（380px）保持可见；`www/` 同步到 `ios/App/App/public/` 并逐字节一致，`sw.js` 缓存版本升至 `links-v1.6.0`。
- **未在真机验证**：iOS WKWebView 下模糊背景（多次降采样虚化 + 投影）在中低端机上的实时渲染流畅度、模糊衬底的屏幕观感，以及 App 内相册直存流程，需安装新构建后确认。
