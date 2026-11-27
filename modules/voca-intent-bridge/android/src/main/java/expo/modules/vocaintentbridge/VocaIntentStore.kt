package expo.modules.vocaintentbridge

import android.content.Intent
import android.os.Bundle
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone
import java.util.UUID

/**
 * Thread-safe in-memory intent capture, deduplication, and buffering store.
 * Buffers initial and subsequent Intents until JavaScript attaches an observer
 * or explicitly drains pending intents.
 */
object VocaIntentStore {
  private const val MAX_STRING_LEN = 2048
  private const val MAX_EXTRAS = 40
  private const val DEDUPE_WINDOW_MS = 1500L

  private val lock = Any()
  private val pendingQueue = mutableListOf<Map<String, Any?>>()
  private val recentFingerprints = mutableMapOf<String, Long>()

  @Volatile
  var isActivityForeground: Boolean = false

  @Volatile
  var hasBeenCreatedBefore: Boolean = false

  @Volatile
  var lastIntentSnapshot: Map<String, Any?>? = null

  @Volatile
  var eventObserver: ((Map<String, Any?>) -> Unit)? = null

  private fun isoNow(): String {
    val sdf = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US)
    sdf.timeZone = TimeZone.getTimeZone("UTC")
    return sdf.format(Date())
  }

  private fun truncate(value: String): String {
    return if (value.length > MAX_STRING_LEN) {
      value.substring(0, MAX_STRING_LEN) + "...[truncated]"
    } else {
      value
    }
  }

  private fun sanitizeExtras(bundle: Bundle?): Map<String, Any?> {
    if (bundle == null || bundle.isEmpty) {
      return emptyMap()
    }
    val out = linkedMapOf<String, Any?>()
    val keys = try {
      bundle.keySet().sorted()
    } catch (_: Exception) {
      return emptyMap()
    }

    var count = 0
    for (key in keys) {
      if (count >= MAX_EXTRAS) break
      if (key == null) continue
      // Skip internal Android/system metadata blobs that add noise
      if (key.startsWith("android.intent.extra.REFERRER") || key == "profile") {
        continue
      }
      val rawValue = try {
        @Suppress("DEPRECATION")
        bundle.get(key)
      } catch (_: Exception) {
        "[unreadable_extra]"
      }
      val safeValue: Any? = when (rawValue) {
        null -> null
        is String -> truncate(rawValue)
        is Boolean, is Int, is Long, is Double, is Float -> rawValue
        is CharSequence -> truncate(rawValue.toString())
        is Array<*> -> truncate(rawValue.joinToString(", "))
        is Collection<*> -> truncate(rawValue.joinToString(", "))
        else -> truncate(rawValue.toString())
      }
      out[key] = safeValue
      count++
    }
    return out
  }

  private fun inferSourceHint(action: String?, dataUri: String?, extras: Map<String, Any?>): String {
    if (dataUri != null && dataUri.startsWith("voca://app-action/")) {
      return "app_action"
    }
    if (extras.containsKey("voca_source") && extras["voca_source"] is String) {
      return extras["voca_source"] as String
    }
    if (action == Intent.ACTION_VIEW && dataUri != null && dataUri.startsWith("voca://")) {
      return "deep_link"
    }
    if (action == "com.concergious.voca.EXECUTE_COMMAND" || action == "com.concergious.voca.ACTION_COMMAND") {
      return "direct_intent"
    }
    if (action == Intent.ACTION_SEND) {
      return "direct_intent"
    }
    return "direct_intent"
  }

  private fun isMeaningfulLaunchIntent(intent: Intent?): Boolean {
    if (intent == null) return false
    val action = intent.action
    val dataUri = intent.data?.toString()
    val hasExtras = try {
      intent.extras != null && !intent.extras!!.isEmpty
    } catch (_: Exception) {
      false
    }
    if (action == Intent.ACTION_MAIN && dataUri == null && !hasExtras) {
      return false
    }
    return action != null || dataUri != null || hasExtras
  }

  fun captureIntent(intent: Intent?, launchMode: String) {
    if (!isMeaningfulLaunchIntent(intent) || intent == null) {
      return
    }

    val action = intent.action
    val dataUri = intent.data?.toString()
    val extras = sanitizeExtras(intent.extras)
    val categories = intent.categories?.sorted() ?: emptyList()
    val appState = when {
      launchMode == "initial" -> "cold_start"
      isActivityForeground -> "foreground"
      hasBeenCreatedBefore -> "background"
      else -> "warm_start"
    }

    val fingerprint = "${action ?: ""}|${dataUri ?: ""}|${extras.entries.joinToString("&") { "${it.key}=${it.value}" }}"
    val nowMs = System.currentTimeMillis()

    val isDuplicate: Boolean
    synchronized(lock) {
      // Prune expired fingerprints
      val iterator = recentFingerprints.entries.iterator()
      while (iterator.hasNext()) {
        val entry = iterator.next()
        if (nowMs - entry.value > DEDUPE_WINDOW_MS) {
          iterator.remove()
        }
      }
      val previousTs = recentFingerprints[fingerprint]
      isDuplicate = previousTs != null && (nowMs - previousTs) <= DEDUPE_WINDOW_MS
      recentFingerprints[fingerprint] = nowMs
    }

    val payload = linkedMapOf<String, Any?>(
      "intentId" to UUID.randomUUID().toString(),
      "action" to action,
      "dataUri" to dataUri,
      "extras" to extras,
      "categories" to categories,
      "flags" to intent.flags,
      "receivedAt" to isoNow(),
      "launchMode" to launchMode,
      "appStateAtReceipt" to appState,
      "duplicate" to isDuplicate,
      "sourceHint" to inferSourceHint(action, dataUri, extras)
    )

    lastIntentSnapshot = payload

    val observer = eventObserver
    if (observer != null) {
      observer(payload)
    } else {
      synchronized(lock) {
        pendingQueue.add(payload)
      }
    }
  }

  fun drainPendingIntents(): List<Map<String, Any?>> {
    synchronized(lock) {
      if (pendingQueue.isEmpty()) return emptyList()
      val copy = pendingQueue.toList()
      pendingQueue.clear()
      return copy
    }
  }
}
