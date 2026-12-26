import UIKit
import Capacitor
import WebKit
import Photos

/// 直接保存到系统相册：把前端导出的成片字节写入「最近项目」，不弹系统分享面板。
@objc(LinksPhotoPlugin)
public class LinksPhotoPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "LinksPhotoPlugin"
    public let jsName = "LinksPhoto"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "saveToAlbum", returnType: CAPPluginReturnPromise)
    ]

    @objc func saveToAlbum(_ call: CAPPluginCall) {
        guard let base64 = call.getString("base64"), !base64.isEmpty else {
            call.reject("EMPTY_IMAGE: 没有收到可保存的成片数据")
            return
        }
        guard let data = Data(base64Encoded: base64, options: [.ignoreUnknownCharacters]), !data.isEmpty else {
            call.reject("BAD_IMAGE: 成片数据无法解码")
            return
        }

        let rawName = (call.getString("filename") ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
        let fallbackName = "LINKS-" + String(Int(Date().timeIntervalSince1970)) + (isPNG(data) ? ".png" : ".jpg")
        let filename = sanitizeFilename(rawName.isEmpty ? fallbackName : rawName)

        PHPhotoLibrary.requestAuthorization(for: .addOnly) { status in
            guard status == .authorized || status == .limited else {
                call.reject("PERMISSION_DENIED: 没有相册写入权限，请在系统设置中允许 LINKS 添加照片")
                return
            }
            PHPhotoLibrary.shared().performChanges({
                let request = PHAssetCreationRequest.forAsset()
                let options = PHAssetResourceCreationOptions()
                options.originalFilename = filename
                // 以 .photo 类型写入照片资源，系统会按文件头识别 PNG / JPG
                request.addResource(with: .photo, data: data, options: options)
            }, completionHandler: { success, error in
                DispatchQueue.main.async {
                    if success {
                        call.resolve(["saved": true, "filename": filename])
                    } else {
                        let reason = error?.localizedDescription ?? "写入相册失败"
                        call.reject("SAVE_FAILED: " + reason)
                    }
                }
            })
        }
    }

    private func isPNG(_ data: Data) -> Bool {
        guard data.count >= 8 else { return false }
        let sig: [UInt8] = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]
        return Array(data.prefix(8)) == sig
    }

    private func sanitizeFilename(_ name: String) -> String {
        let bad = CharacterSet(charactersIn: "/\\:*?\"<>|\u{0}")
        let cleaned = name.components(separatedBy: bad).joined(separator: "_")
        return cleaned.isEmpty ? "LINKS-photo.jpg" : cleaned
    }
}

/// 固定页面缩放：关闭 WKWebView 的捏合缩放与双击放大手势
final class JiyingBridgeViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        super.capacitorDidLoad()
        // 在网页开始加载前注册自定义相册插件，供前端 JYNative.saveToAlbum 调用
        bridge?.registerPluginInstance(LinksPhotoPlugin())
        lockWebViewZoom()
    }

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        lockWebViewZoom()
    }

    private func lockWebViewZoom() {
        guard let webView = self.webView else { return }
        let scrollView = webView.scrollView
        scrollView.pinchGestureRecognizer?.isEnabled = false
        scrollView.bouncesZoom = false
        disableDoubleTapRecognizers(in: scrollView)
    }

    private func disableDoubleTapRecognizers(in view: UIView) {
        if let recognizers = view.gestureRecognizers {
            for recognizer in recognizers {
                if let tap = recognizer as? UITapGestureRecognizer, tap.numberOfTapsRequired >= 2 {
                    tap.isEnabled = false
                }
            }
        }
        for subview in view.subviews {
            disableDoubleTapRecognizers(in: subview)
        }
    }
}

class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }

        window = UIWindow(windowScene: windowScene)
        window?.rootViewController = JiyingBridgeViewController()
        window?.makeKeyAndVisible()

        SceneDelegateProxy.shared.scene(scene, willConnectTo: session, options: connectionOptions)
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        SceneDelegateProxy.shared.scene(scene, openURLContexts: URLContexts)
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        SceneDelegateProxy.shared.scene(scene, continue: userActivity)
    }
}
