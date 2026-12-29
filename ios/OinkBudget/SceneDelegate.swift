internal import Expo
import UIKit

@objc(SceneDelegate)
class SceneDelegate: ExpoAppSceneDelegate {
  override func scene(
    _ scene: UIScene,
    willConnectTo session: UISceneSession,
    options connectionOptions: UIScene.ConnectionOptions
  ) {
    super.scene(scene, willConnectTo: session, options: connectionOptions)
    // Covers the app until JS calls SplashScreen.hide().
    if let window = window {
      RNSplashScreen.showSplash("SplashScreen", inRootView: window)
    }
  }
}
