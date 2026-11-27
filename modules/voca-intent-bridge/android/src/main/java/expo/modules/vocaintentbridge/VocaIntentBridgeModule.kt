package expo.modules.vocaintentbridge

import android.content.pm.PackageManager
import android.os.Build
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class VocaIntentBridgeModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("VocaIntentBridge")

    Events("onVocaIntent")

    OnStartObserving("onVocaIntent") {
      VocaIntentStore.eventObserver = { payload ->
        sendEvent("onVocaIntent", payload)
      }
    }

    OnStopObserving("onVocaIntent") {
      VocaIntentStore.eventObserver = null
    }

    Function("consumeBufferedIntents") {
      VocaIntentStore.drainPendingIntents()
    }

    Function("getLastIntent") {
      VocaIntentStore.lastIntentSnapshot
    }

    Function("getEnvironmentInfo") {
      val context = appContext.reactContext
      val pm = context?.packageManager
      val pkgName = context?.packageName ?: "com.concergious.voca"
      var versionName = "1.0.0"
      var versionCode = 1L
      var shortcutsXmlPresent = false
      var googleAppInstalled = false
      var geminiAppInstalled = false

      if (context != null && pm != null) {
        try {
          val pkgInfo = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            pm.getPackageInfo(pkgName, PackageManager.PackageInfoFlags.of(0))
          } else {
            @Suppress("DEPRECATION")
            pm.getPackageInfo(pkgName, 0)
          }
          versionName = pkgInfo.versionName ?: "1.0.0"
          versionCode = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            pkgInfo.longVersionCode
          } else {
            @Suppress("DEPRECATION")
            pkgInfo.versionCode.toLong()
          }
        } catch (_: Exception) {
        }

        shortcutsXmlPresent = try {
          context.resources.getIdentifier("shortcuts", "xml", pkgName) != 0
        } catch (_: Exception) {
          false
        }

        googleAppInstalled = isPackageInstalled(pm, "com.google.android.googlequicksearchbox")
        geminiAppInstalled = isPackageInstalled(pm, "com.google.android.apps.bard")
      }

      mapOf(
        "nativeBridgeAvailable" to true,
        "androidRelease" to Build.VERSION.RELEASE,
        "androidSdkInt" to Build.VERSION.SDK_INT,
        "manufacturer" to Build.MANUFACTURER,
        "model" to Build.MODEL,
        "packageName" to pkgName,
        "versionName" to versionName,
        "versionCode" to versionCode,
        "shortcutsXmlPresent" to shortcutsXmlPresent,
        "googleAppInstalled" to googleAppInstalled,
        "geminiAppInstalled" to geminiAppInstalled,
        "appFunctionsPlatformSupported" to (Build.VERSION.SDK_INT >= 36)
      )
    }
  }

  private fun isPackageInstalled(pm: PackageManager, targetPackage: String): Boolean {
    return try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
        pm.getPackageInfo(targetPackage, PackageManager.PackageInfoFlags.of(0))
      } else {
        @Suppress("DEPRECATION")
        pm.getPackageInfo(targetPackage, 0)
      }
      true
    } catch (_: Exception) {
      false
    }
  }
}
