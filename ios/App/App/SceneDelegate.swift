import UIKit
import Capacitor

class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }

        window = UIWindow(windowScene: windowScene)
        window?.rootViewController = CAPBridgeViewController()
        window?.makeKeyAndVisible()

        SceneDelegateProxy.shared.scene(scene, willConnectTo: session, options: connectionOptions)

        #if DEBUG && targetEnvironment(simulator)
        // CI checks the rendered web game, not merely whether its process started.
        if ProcessInfo.processInfo.environment["BUNNY_VERIFY"] == "1" {
            DispatchQueue.main.asyncAfter(deadline: .now() + 45) { [weak self] in
                let bridge = self?.window?.rootViewController as? CAPBridgeViewController
                bridge?.webView?.evaluateJavaScript("document.getElementById('play') !== null && document.querySelector('canvas') !== null") { result, error in
                    print("BUNNY_READY \(result ?? false) ERROR \(String(describing: error))")
                    fflush(stdout)
                }
            }
            DispatchQueue.main.asyncAfter(deadline: .now() + 65) { [weak self] in
                let bridge = self?.window?.rootViewController as? CAPBridgeViewController
                bridge?.webView?.evaluateJavaScript("document.getElementById('play')?.click(); document.getElementById('controls')?.className") { result, error in
                    print("BUNNY_PLAY \(String(describing: result)) ERROR \(String(describing: error))")
                    fflush(stdout)
                }
            }
        }
        #endif
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        SceneDelegateProxy.shared.scene(scene, openURLContexts: URLContexts)
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        SceneDelegateProxy.shared.scene(scene, continue: userActivity)
    }
}
