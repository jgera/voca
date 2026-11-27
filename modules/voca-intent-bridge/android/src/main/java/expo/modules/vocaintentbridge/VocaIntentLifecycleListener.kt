package expo.modules.vocaintentbridge

import android.app.Activity
import android.content.Intent
import android.os.Bundle
import expo.modules.core.interfaces.ReactActivityLifecycleListener

class VocaIntentLifecycleListener : ReactActivityLifecycleListener {
  override fun onCreate(activity: Activity?, savedInstanceState: Bundle?) {
    VocaIntentStore.hasBeenCreatedBefore = true
    VocaIntentStore.captureIntent(activity?.intent, "initial")
  }

  override fun onResume(activity: Activity?) {
    VocaIntentStore.isActivityForeground = true
  }

  override fun onPause(activity: Activity?) {
    VocaIntentStore.isActivityForeground = false
  }

  override fun onNewIntent(intent: Intent?): Boolean {
    VocaIntentStore.captureIntent(intent, "new_intent")
    // Return false so ExpoLinking and React Native's standard Linking also receive the Intent
    return false
  }
}
