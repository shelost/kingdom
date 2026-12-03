import SwiftUI
import Capacitor

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        KingdomViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

/// The bridge view controller, with the touches an iOS reader expects.
class KingdomViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        super.capacitorDidLoad()
        // Swipe from the left edge to go back, from the right to go forward.
        webView?.allowsBackForwardNavigationGestures = true

        // The site lifts the launch screen once it has painted (src/lib/nativeApp.ts).
        // If it never does (a slow network, an old deploy), lift it here anyway.
        DispatchQueue.main.asyncAfter(deadline: .now() + 6) { [weak self] in
            self?.webView?.evaluateJavaScript(
                "window.Capacitor && Capacitor.nativePromise('SplashScreen', 'hide', {}).catch(function () {})"
            )
        }
    }
}
