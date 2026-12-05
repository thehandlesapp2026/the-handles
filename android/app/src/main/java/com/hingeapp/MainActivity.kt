package com.hingeapp

import android.graphics.Color
import android.os.Bundle
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.widget.FrameLayout
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate

class MainActivity : ReactActivity() {

  private var privacyView: View? = null

  override fun getMainComponentName(): String = "hingeapp"

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    // Screenshots allowed by default; privacy overlay hides content in recents.
    window.clearFlags(WindowManager.LayoutParams.FLAG_SECURE)
  }

  override fun onPause() {
    showPrivacyOverlay()
    super.onPause()
  }

  override fun onResume() {
    super.onResume()
    hidePrivacyOverlay()
  }

  override fun onWindowFocusChanged(hasFocus: Boolean) {
    super.onWindowFocusChanged(hasFocus)
    if (!hasFocus) {
      showPrivacyOverlay()
    } else {
      hidePrivacyOverlay()
    }
  }

  private fun showPrivacyOverlay() {
    val decor = window?.decorView as? ViewGroup ?: return
    if (privacyView == null) {
      privacyView = FrameLayout(this).apply {
        setBackgroundColor(Color.WHITE)
        layoutParams =
          FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            ViewGroup.LayoutParams.MATCH_PARENT,
          )
        isClickable = true
        elevation = 10000f
      }
    }
    val overlay = privacyView ?: return
    if (overlay.parent == null) {
      decor.addView(overlay)
    }
    overlay.visibility = View.VISIBLE
    overlay.bringToFront()
  }

  private fun hidePrivacyOverlay() {
    privacyView?.visibility = View.GONE
  }

  override fun createReactActivityDelegate(): ReactActivityDelegate =
      DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled)
}
