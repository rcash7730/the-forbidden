package com.cyberdeck.app

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.time.Instant

data class Article(
    val slug: String,
    val category: String,
    val title: String,
    val summary: String,
    val body: String
)

data class Achievement(val key: String, val name: String, val unlockedAt: String)

data class UserProgress(
    val totalXp: Int,
    val level: Int,
    val completedScenarios: List<String>,
    val achievements: List<Achievement>
)

data class AppSettings(val landscape: Boolean)

data class AiHistoryItem(
    val id: String,
    val content: String,
    val model: String,
    val contentType: String,
    val prompt: String,
    val createdAt: String
)

class LocalRepository(context: Context) {
    private val appContext = context.applicationContext
    private val preferences = context.getSharedPreferences("cyberdeck_local_state", Context.MODE_PRIVATE)
    private var cachedArticles: List<Article>? = null

    @Synchronized
    fun articles(): List<Article> {
        cachedArticles?.let { return it }
        val json = appContext.assets.open("articles.json").bufferedReader().use { it.readText() }
        val array = JSONArray(json)
        val result = (0 until array.length()).map { index ->
            val item = array.getJSONObject(index)
            Article(
                slug = item.getString("slug"),
                category = item.getString("category"),
                title = item.getString("title"),
                summary = item.getString("summary"),
                body = item.getString("body")
            )
        }
        cachedArticles = result
        return result
    }

    fun article(slug: String): Article? = articles().firstOrNull { it.slug == slug }

    @Synchronized
    fun progress(): UserProgress = parseState().getJSONObject("progress").toProgress()

    @Synchronized
    fun settings(): AppSettings = parseState().getJSONObject("settings").toSettings()

    @Synchronized
    fun history(): List<AiHistoryItem> = parseHistory(parseState().getJSONArray("ai_history"))

    @Synchronized
    fun awardXp(earned: Int): UserProgress {
        require(earned >= 0) { "XP award cannot be negative." }
        val state = parseState()
        val old = state.getJSONObject("progress").toProgress()
        val total = old.totalXp + earned
        val achievements = old.achievements.toMutableList()
        val thresholds = listOf(
            Triple("first_blood", "First Blood", 1),
            Triple("script_kiddie", "Script Kiddie", 3),
            Triple("l33t_hax0r", "l33t hax0r", 6)
        )
        thresholds.forEach { (key, name, count) ->
            if (old.completedScenarios.size >= count && achievements.none { it.key == key }) {
                achievements.add(Achievement(key, name, Instant.now().toString()))
            }
        }
        val updated = UserProgress(total, 1 + total / 500, old.completedScenarios, achievements)
        state.put("progress", updated.toJson())
        saveState(state)
        return updated
    }

    @Synchronized
    fun resetProgress(): UserProgress {
        val state = parseState()
        val progress = UserProgress(0, 1, emptyList(), emptyList())
        state.put("progress", progress.toJson())
        saveState(state)
        return progress
    }

    @Synchronized
    fun saveLandscape(value: Boolean): AppSettings {
        val state = parseState()
        state.put("settings", JSONObject().put("landscape", value))
        saveState(state)
        return AppSettings(value)
    }

    @Synchronized
    fun saveGenerated(item: AiHistoryItem) {
        val state = parseState()
        val history = state.getJSONArray("ai_history")
        val updated = JSONArray().put(item.toJson())
        for (index in 0 until minOf(history.length(), HISTORY_LIMIT - 1)) updated.put(history.getJSONObject(index))
        state.put("ai_history", updated)
        saveState(state)
    }

    @Synchronized
    fun deleteHistory(id: String) {
        val state = parseState()
        val old = state.getJSONArray("ai_history")
        val updated = JSONArray()
        for (index in 0 until old.length()) {
            val item = old.getJSONObject(index)
            if (item.optString("id") != id) updated.put(item)
        }
        state.put("ai_history", updated)
        saveState(state)
    }

    @Synchronized
    fun backup(): JSONObject {
        val state = parseState()
        return JSONObject()
            .put("version", 2)
            .put("exported_at", Instant.now().toString())
            .put("progress", state.getJSONObject("progress"))
            .put("settings", state.getJSONObject("settings"))
            .put("ai_history", state.getJSONArray("ai_history"))
    }

    @Synchronized
    fun restore(payload: JSONObject): String {
        val version = payload.optInt("version", -1)
        require(version == 1 || version == 2) { "Unsupported backup file." }
        val progressObject = payload.optJSONObject("progress")
            ?: throw IllegalArgumentException("Backup progress data is invalid.")
        val progress = progressObject.toProgress()
        val state = parseState().put("progress", progress.toJson())
        var restoredHistory = 0
        if (version == 2) {
            val settings = payload.optJSONObject("settings")
                ?: throw IllegalArgumentException("Backup settings data is invalid.")
            require(settings.has("landscape")) { "Backup settings data is invalid." }
            state.put("settings", JSONObject().put("landscape", settings.getBoolean("landscape")))
            val history = payload.optJSONArray("ai_history")
                ?: throw IllegalArgumentException("Backup AI history is invalid.")
            val validItems = parseHistory(history)
            state.put("ai_history", JSONArray().apply { validItems.forEach { put(it.toJson()) } })
            restoredHistory = validItems.size
        }
        saveState(state)
        return "Progress restored; settings ${if (version == 2) "restored" else "left unchanged"}; $restoredHistory AI history items."
    }

    private fun parseState(): JSONObject {
        val saved = preferences.getString(STATE_KEY, null)
        if (saved == null) return defaultState()
        val state = try {
            JSONObject(saved)
        } catch (error: Exception) {
            throw IllegalStateException("Local app data is invalid. Restore a valid backup from Settings.", error)
        }
        if (
            state.optInt("version") != 1 ||
            state.optJSONObject("progress") == null ||
            state.optJSONObject("settings") == null ||
            state.optJSONArray("ai_history") == null
        ) {
            throw IllegalStateException("Local app data is invalid. Restore a valid backup from Settings.")
        }
        return state
    }

    private fun saveState(state: JSONObject) {
        check(preferences.edit().putString(STATE_KEY, state.toString()).commit()) { "Local app data could not be saved." }
    }

    private fun defaultState() = JSONObject()
        .put("version", 1)
        .put("progress", UserProgress(0, 1, emptyList(), emptyList()).toJson())
        .put("settings", JSONObject().put("landscape", false))
        .put("ai_history", JSONArray())

    private fun JSONObject.toProgress(): UserProgress {
        val xp = optInt("total_xp", -1)
        require(xp >= 0 && has("completed_scenarios") && has("achievements")) { "Backup progress data is invalid." }
        val completedJson = optJSONArray("completed_scenarios")
            ?: throw IllegalArgumentException("Backup progress data is invalid.")
        val completed = (0 until completedJson.length()).map { index ->
            completedJson.get(index) as? String ?: throw IllegalArgumentException("Backup progress data is invalid.")
        }
        val achievementJson = optJSONArray("achievements")
            ?: throw IllegalArgumentException("Backup progress data is invalid.")
        val achievements = (0 until achievementJson.length()).map { index ->
            val item = achievementJson.optJSONObject(index)
                ?: throw IllegalArgumentException("Backup progress data is invalid.")
            Achievement(item.getString("key"), item.getString("name"), item.getString("unlocked_at"))
        }
        return UserProgress(xp, 1 + xp / 500, completed, achievements)
    }

    private fun JSONObject.toSettings() = AppSettings(getBoolean("landscape"))

    private fun parseHistory(array: JSONArray): List<AiHistoryItem> {
        val allowedPrompts = GeminiClient.topics.values.toSet()
        require(array.length() <= HISTORY_LIMIT) { "Backup AI history exceeds the supported limit." }
        return (0 until array.length()).map { index ->
            val item = array.optJSONObject(index) ?: throw IllegalArgumentException("Backup AI history contains an invalid entry.")
            val historyItem = AiHistoryItem(
                item.getString("id"),
                item.getString("content"),
                item.getString("model"),
                item.getString("content_type"),
                item.getString("prompt"),
                item.getString("created_at")
            )
            require(
                historyItem.content.length <= 100_000 &&
                    historyItem.contentType in setOf("lesson", "quiz") &&
                    historyItem.prompt in allowedPrompts
            ) { "Backup AI history contains an invalid entry." }
            historyItem
        }
    }

    private fun UserProgress.toJson() = JSONObject()
        .put("user_id", "default")
        .put("total_xp", totalXp)
        .put("level", level)
        .put("completed_scenarios", JSONArray(completedScenarios))
        .put("achievements", JSONArray().apply {
            achievements.forEach { put(JSONObject().put("key", it.key).put("name", it.name).put("unlocked_at", it.unlockedAt)) }
        })
        .put("updated_at", Instant.now().toString())

    private fun AiHistoryItem.toJson() = JSONObject()
        .put("id", id)
        .put("content", content)
        .put("model", model)
        .put("content_type", contentType)
        .put("prompt", prompt)
        .put("created_at", createdAt)

    companion object {
        private const val STATE_KEY = "cyberdeck_local_state_v1"
        private const val HISTORY_LIMIT = 100
    }
}
