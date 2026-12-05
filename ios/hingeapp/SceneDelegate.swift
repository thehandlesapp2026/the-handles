import React
import React_RCTAppDelegate
import ReactAppDependencyProvider
import UIKit

class SceneDelegate: RCTDefaultReactNativeFactoryDelegate, UIWindowSceneDelegate {
  var window: UIWindow?
  var reactNativeFactory: RCTReactNativeFactory?
  private var privacyWindow: UIWindow?

  func scene(
    _ scene: UIScene,
    willConnectTo session: UISceneSession,
    options connectionOptions: UIScene.ConnectionOptions
  ) {
    guard let windowScene = scene as? UIWindowScene else {
      return
    }

    dependencyProvider = RCTAppDependencyProvider()
    reactNativeFactory = RCTReactNativeFactory(delegate: self)
    window = UIWindow(windowScene: windowScene)
    
    #if DEBUG
    let devMenuConfiguration = RCTDevMenuConfiguration(
      devMenuEnabled: true,
      shakeGestureEnabled: true,
      keyboardShortcutsEnabled: true
    )
    reactNativeFactory?.devMenuConfiguration = devMenuConfiguration
    #endif
    
    reactNativeFactory?.startReactNative(
      withModuleName: "hingeapp",
      in: window,
      connectionOptions: connectionOptions
    )

   
  }

  func sceneDidBecomeActive(_ scene: UIScene) {
    hidePrivacyScreen()
  }

  func sceneWillResignActive(_ scene: UIScene) {
    showPrivacyScreen()
  }

  func sceneDidEnterBackground(_ scene: UIScene) {
    showPrivacyScreen()
  }

  func sceneWillEnterForeground(_ scene: UIScene) {
    hidePrivacyScreen()
  }

  private func showPrivacyScreen() {
    guard let windowScene = window?.windowScene else { return }
    if privacyWindow == nil {
      let privacy = UIWindow(windowScene: windowScene)
      privacy.windowLevel = .alert + 1
      privacy.rootViewController = UIViewController()
      privacy.rootViewController?.view.backgroundColor = .white
      privacyWindow = privacy
    }
    privacyWindow?.isHidden = false
    privacyWindow?.makeKeyAndVisible()
  }

  private func hidePrivacyScreen() {
    privacyWindow?.isHidden = true
    window?.makeKeyAndVisible()
  }

  func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
    RCTLinkingManager.scene(scene, openURLContexts: URLContexts)
  }

  func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
    RCTLinkingManager.scene(scene, continue: userActivity)
  }

  override func bundleURL() -> URL? {
    #if DEBUG
    RCTBundleURLProvider.sharedSettings().jsBundleURL(forBundleRoot: "index")
    #else
    Bundle.main.url(forResource: "main", withExtension: "jsbundle")
    #endif
  }
}
