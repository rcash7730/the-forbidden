package com.cyberdeck.app

import android.app.Activity
import android.app.AlertDialog
import android.content.Intent
import android.content.pm.ActivityInfo
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.text.InputType
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.RadioButton
import android.widget.RadioGroup
import android.widget.ScrollView
import android.widget.Switch
import android.widget.TextView
import android.widget.Toast
import org.json.JSONArray
import java.io.IOException
import java.time.Instant
import java.util.concurrent.Executors

private data class QuizQuestion(
    val question: String,
    val options: List<String>,
    val correctOption: Int,
    val explanation: String
)

class MainActivity : Activity() {
    private lateinit var repository: LocalRepository
    private lateinit var secureKeyStore: SecureKeyStore
    private lateinit var root: LinearLayout
    private val worker = Executors.newSingleThreadExecutor()
    private val mainHandler = Handler(Looper.getMainLooper())
    private var page = "home"
    private var previousPage = "home"
    private var selectedArticle: Article? = null
    private var statusMessage = ""
    private var quizQuestions = emptyList<QuizQuestion>()
    private var quizIndex = 0
    private var quizCorrect = 0
    private var quizSelected = -1
    private var quizAnswered = false
    private var quizAwarded = false
    private var lastGenerated: AiHistoryItem? = null
    private var selectedTopic = GeminiClient.topics.keys.first()
    private var selectedContentType = "lesson"

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.statusBarColor = color(BG)
        window.navigationBarColor = color(SURFACE)
        window.decorView.systemUiVisibility = 0
        repository = LocalRepository(this)
        secureKeyStore = SecureKeyStore(this)
        showPage("home")
    }

    override fun onDestroy() {
        worker.shutdownNow()
        super.onDestroy()
    }

    override fun onBackPressed() {
        when (page) {
            "article" -> showPage("library")
            "ai" -> showPage(if (previousPage in tabs) previousPage else "home")
            "quiz" -> showPage(if (previousPage in tabs || previousPage == "ai") previousPage else "home")
            else -> if (page != "home") showPage("home") else super.onBackPressed()
        }
    }

    private fun showPage(next: String) {
        page = next
        root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(color(BG))
        }
        setContentView(root)
        addHeader()
        val scroll = ScrollView(this).apply {
            isFillViewport = true
            clipToPadding = false
        }
        val body = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(18), dp(12), dp(18), dp(28))
        }
        scroll.addView(body)
        root.addView(scroll, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f))
        when (page) {
            "home" -> renderHome(body)
            "library" -> renderLibrary(body)
            "tools" -> renderUnavailable(body, "TOOL ENCYCLOPEDIA", "Operational tool references are not included in this safe local edition.")
            "academy" -> renderAcademy(body)
            "settings" -> renderSettings(body)
            "article" -> renderArticle(body)
            "ai" -> renderAi(body)
            "quiz" -> renderQuiz(body)
            else -> renderHome(body)
        }
        if (page in tabs) addBottomNavigation()
    }

    private fun addHeader() {
        val header = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(18), dp(12), dp(18), dp(12))
            setBackgroundColor(color(SURFACE))
        }
        if (page == "article" || page == "ai" || page == "quiz") {
            header.addView(label("‹", 28f, BRAND).apply {
                gravity = Gravity.CENTER
                setOnClickListener { onBackPressed() }
            }, LinearLayout.LayoutParams(dp(42), dp(42)))
        }
        val title = when (page) {
            "home" -> "CYBERDECK"
            "library" -> "KNOWLEDGE LIBRARY"
            "tools" -> "TOOL ENCYCLOPEDIA"
            "academy" -> "SCENARIO ACADEMY"
            "settings" -> "SETTINGS"
            "article" -> selectedArticle?.category ?: "LOCAL LIBRARY"
            "ai" -> "AI EXPANSION"
            "quiz" -> "OFFLINE STUDY"
            else -> "CYBERDECK"
        }
        header.addView(label(title, if (page == "home") 19f else 13f, if (page in setOf("ai", "quiz", "article")) BRAND else TEXT, true).apply {
            letterSpacing = 0.12f
            maxLines = 1
            ellipsize = android.text.TextUtils.TruncateAt.END
        }, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
        if (page == "home") {
            header.addView(label("// local mode", 10f, TEXT_DIM).apply { typeface = Typeface.MONOSPACE })
        }
        root.addView(header)
    }

    private fun addBottomNavigation() {
        val navigation = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            setBackgroundColor(color(SURFACE))
            setPadding(dp(4), dp(6), dp(4), dp(6))
        }
        val names = listOf("HOME", "LIBRARY", "TOOLS", "ACADEMY", "SETTINGS")
        val destinations = listOf("home", "library", "tools", "academy", "settings")
        names.forEachIndexed { index, name ->
            val active = page == destinations[index]
            navigation.addView(label(name, 9f, if (active) BRAND else TEXT_DIM, active).apply {
                gravity = Gravity.CENTER
                setPadding(dp(2), dp(12), dp(2), dp(12))
                setOnClickListener { showPage(destinations[index]) }
            }, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
        }
        root.addView(navigation)
    }

    private fun renderHome(body: LinearLayout) {
        val progress = repository.progress()
        val xpInLevel = progress.totalXp % 500
        val cards = card(body)
        val xpRow = horizontal(cards)
        xpRow.addView(vertical(xpRow).apply {
            addView(label("OPERATOR LEVEL", 10f, TEXT_DIM, true))
            addView(label("LVL ${progress.level}", 30f, BRAND, true))
        }, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
        xpRow.addView(vertical(xpRow).apply {
            gravity = Gravity.END
            addView(label("TOTAL XP", 10f, TEXT_DIM, true))
            addView(label(progress.totalXp.toString(), 30f, TEXT, true))
        })
        addSpacer(cards, 14)
        addProgressBar(cards, xpInLevel / 500f)
        addText(cards, "${500 - xpInLevel} XP to level ${progress.level + 1}", 11f, TEXT_DIM, mono = true)

        section(body, "LOCAL CONTENT")
        val stats = horizontal(body)
        statCard(stats, "ARTICLES", repository.articles().size.toString(), INFO)
        statCard(stats, "TOOLS", "0", BRAND)
        statCard(stats, "COMMANDS", "0", WARNING)
        statCard(stats, "LABS", "0", SUCCESS)

        section(body, "PROGRESS")
        card(body).apply {
            addText(this, "Study quiz XP", 15f, TEXT, bold = true)
            addText(this, "${progress.totalXp} XP earned · ${progress.achievements.size} achievements", 12f, TEXT_DIM)
            addAction(this, "OPEN OFFLINE QUIZ") { startOfflineQuiz() }
        }
        section(body, "ACHIEVEMENTS")
        if (progress.achievements.isEmpty()) {
            card(body).apply {
                addText(this, "// no unlocks yet — complete a study quiz to earn XP", 12f, TEXT_DIM, mono = true)
            }
        } else {
            progress.achievements.forEach { achievement ->
                card(body).apply { addText(this, "★  ${achievement.name}", 13f, WARNING, bold = true) }
            }
        }
        section(body, "QUICK ACCESS")
        listOf(
            "KNOWLEDGE LIBRARY" to "library",
            "TOOL ENCYCLOPEDIA" to "tools",
            "OFFLINE STUDY + GEMINI" to "ai",
            "SETTINGS + BACKUPS" to "settings"
        ).forEach { (title, destination) ->
            card(body).apply {
                addAction(this, "$title     ›") {
                    if (destination == "ai") {
                        previousPage = "home"
                        showPage("ai")
                    } else showPage(destination)
                }
            }
        }
    }

    private fun renderLibrary(body: LinearLayout) {
        section(body, "BUNDLED ARTICLES")
        repository.articles().forEach { article ->
            card(body).apply {
                addText(this, article.category.uppercase(), 10f, BRAND, bold = true)
                addText(this, article.title, 17f, TEXT, bold = true)
                addText(this, article.summary, 12f, TEXT_DIM)
                addAction(this, "READ ARTICLE   ›") {
                    selectedArticle = article
                    showPage("article")
                }
            }
        }
        card(body).apply { addText(this, "Built in and available offline.", 11f, TEXT_DIM, mono = true) }
    }

    private fun renderArticle(body: LinearLayout) {
        val article = selectedArticle
        if (article == null) {
            addText(body, "Article not found.", 14f, ERROR)
            return
        }
        addText(body, article.title, 25f, TEXT, bold = true)
        addText(body, article.summary, 13f, TEXT_DIM)
        divider(body)
        article.body.split("\n").forEach { line ->
            when {
                line.isBlank() -> addSpacer(body, 8)
                line.startsWith("**") && line.endsWith("**") ->
                    addText(body, line.removePrefix("**").removeSuffix("**"), 15f, BRAND, bold = true)
                else -> addText(body, line, 14f, TEXT)
            }
        }
    }

    private fun renderUnavailable(body: LinearLayout, title: String, message: String) {
        section(body, title)
        card(body).apply {
            addText(this, "// NOT INCLUDED IN THIS EDITION", 11f, WARNING, bold = true, mono = true)
            addText(this, message, 14f, TEXT_DIM)
            addText(this, "The rest of the app remains available offline.", 12f, TEXT_DIM)
        }
    }

    private fun renderAcademy(body: LinearLayout) {
        section(body, "// SCENARIO ACADEMY")
        card(body).apply {
            addText(this, "Learn. Review. Reflect.", 23f, TEXT, bold = true)
            addText(this, "Offline study is available; operational labs are not part of this safe local edition.", 13f, TEXT_DIM)
            addAction(this, "START OFFLINE QUIZ") { startOfflineQuiz() }
        }
    }

    private fun renderSettings(body: LinearLayout) {
        section(body, "GEMINI API")
        card(body).apply {
            addText(this, "Optional key · encrypted with Android Keystore · excluded from backups", 12f, TEXT_DIM)
            val keyField = EditText(this@MainActivity).apply {
                inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_PASSWORD
                hint = "Gemini API key"
                setHintTextColor(color(TEXT_DIM))
                setTextColor(color(TEXT))
                setSingleLine(true)
                setPadding(dp(12), dp(8), dp(12), dp(8))
                background = rounded(BG, BORDER, 1, 8)
                try {
                    setText(secureKeyStore.read())
                } catch (error: Exception) {
                    statusMessage = error.message ?: "Saved API key could not be read."
                }
            }
            addView(keyField, matchWrap().apply { topMargin = dp(12) })
            horizontal(this).apply {
                addView(actionButton("SAVE KEY", primary = true) {
                    runCatching { secureKeyStore.save(keyField.text.toString()) }
                        .onSuccess { showStatus("Gemini API key saved securely on this device.") }
                        .onFailure { showStatus(it.message ?: "API key could not be saved.") }
                }, LinearLayout.LayoutParams(0, dp(44), 1f).apply { rightMargin = dp(6) })
                addView(actionButton("CLEAR KEY") {
                    runCatching { secureKeyStore.clear() }
                        .onSuccess {
                            keyField.setText("")
                            showStatus("Gemini API key removed.")
                        }
                        .onFailure { showStatus(it.message ?: "API key could not be removed.") }
                }, LinearLayout.LayoutParams(0, dp(44), 1f).apply { leftMargin = dp(6) })
            }.also { it.topMarginOnLastChild(dp(10)) }
            addAction(this, "OPEN AI GENERATOR") {
                previousPage = "settings"
                showPage("ai")
            }
        }

        section(body, "INTERFACE")
        card(body).apply {
            addText(this, "Dark theme", 14f, TEXT, bold = true)
            addText(this, "Cyberpunk terminal aesthetic", 11f, TEXT_DIM)
            val landscape = Switch(this@MainActivity).apply {
                text = "Landscape mode"
                setTextColor(color(TEXT))
                isChecked = repository.settings().landscape
                setOnCheckedChangeListener { _, checked ->
                    runCatching { repository.saveLandscape(checked) }
                        .onSuccess {
                            requestedOrientation = if (checked) ActivityInfo.SCREEN_ORIENTATION_LANDSCAPE
                            else ActivityInfo.SCREEN_ORIENTATION_PORTRAIT
                            showStatus("Landscape preference saved.")
                        }
                        .onFailure { showStatus(it.message ?: "Interface setting could not be saved.") }
                }
            }
            addView(landscape, matchWrap().apply { topMargin = dp(12) })
        }

        section(body, "LOCAL DATA")
        card(body).apply {
            addText(this, "Backups contain progress, settings, and AI history. They never include your Gemini key.", 12f, TEXT_DIM)
            addAction(this, "EXPORT BACKUP") { createBackup() }
            addAction(this, "RESTORE BACKUP") { chooseBackup() }
            addAction(this, "CHECK BUNDLED CONTENT") {
                showStatus("${repository.articles().size} educational articles are available offline.")
            }
            addAction(this, "RESET PROGRESS", ERROR) {
                AlertDialog.Builder(this@MainActivity)
                    .setTitle("Reset progress?")
                    .setMessage("This will clear XP and achievements on this device.")
                    .setNegativeButton("Cancel", null)
                    .setPositiveButton("Reset") { _, _ ->
                        runCatching { repository.resetProgress() }
                            .onSuccess { showPage("settings") }
                            .onFailure { showStatus(it.message ?: "Progress could not be reset.") }
                    }
                    .show()
            }
        }
        if (statusMessage.isNotBlank()) {
            card(body).apply { addText(this, statusMessage, 12f, BRAND, mono = true) }
        }
        addText(body, "CyberDeck v1.0 · Use authorized systems only.", 11f, TEXT_DIM, center = true, mono = true)
    }

    private fun renderAi(body: LinearLayout) {
        section(body, "OFFLINE STUDY")
        card(body).apply {
            addText(this, "Built-in knowledge check works without a key or network connection.", 12f, TEXT_DIM)
            addAction(this, "START OFFLINE QUIZ") { startOfflineQuiz() }
        }
        section(body, "ONLINE GEMINI GENERATION")
        card(body).apply {
            addText(this, "Generation requires internet and a key saved in Settings. All other content works offline.", 12f, TEXT_DIM)
            addText(this, "CONTENT TYPE", 10f, BRAND, bold = true)
            addView(spinner(listOf("lesson", "quiz"), selectedContentType) { selectedContentType = it }, matchWrap())
            addSpacer(this, 10)
            addText(this, "GENERAL STUDY TOPIC", 10f, BRAND, bold = true)
            val topicLabels = GeminiClient.topics.values.toList()
            addView(spinner(topicLabels, GeminiClient.topics[selectedTopic] ?: topicLabels.first()) { label ->
                selectedTopic = GeminiClient.topics.entries.firstOrNull { it.value == label }?.key ?: selectedTopic
            }, matchWrap())
            addAction(this, "GENERATE WITH GEMINI", primary = true) { generateContent() }
            addAction(this, "EDIT KEY IN SETTINGS") {
                previousPage = "ai"
                showPage("settings")
            }
        }
        lastGenerated?.let { renderGenerated(body, it) }
        val history = runCatching { repository.history() }.getOrElse {
            card(body).apply { addText(this, it.message ?: "AI history could not be loaded.", 12f, ERROR) }
            emptyList()
        }
        if (history.isNotEmpty()) {
            section(body, "HISTORY")
            history.forEach { item ->
                card(body).apply {
                    addText(this, "${item.contentType.uppercase()} · ${item.model}", 10f, BRAND, bold = true)
                    addText(this, item.prompt, 13f, TEXT)
                    addText(this, item.createdAt, 10f, TEXT_DIM, mono = true)
                    addAction(this, "VIEW") { lastGenerated = item; renderAiPage() }
                    addAction(this, "DELETE", ERROR) {
                        runCatching { repository.deleteHistory(item.id) }
                            .onSuccess { renderAiPage() }
                            .onFailure { showStatus(it.message ?: "AI history could not be deleted.") }
                    }
                }
            }
        }
    }

    private fun renderGenerated(body: LinearLayout, item: AiHistoryItem) {
        section(body, "LATEST RESULT · ${item.contentType.uppercase()}")
        card(body).apply {
            addText(this, item.content, 13f, TEXT, mono = item.contentType == "quiz")
            if (item.contentType == "quiz") {
                val questions = parseGeneratedQuiz(item.content)
                if (questions.isNotEmpty()) {
                    addAction(this, "TAKE GENERATED QUIZ") {
                        beginQuiz(questions)
                    }
                }
            }
        }
    }

    private fun renderQuiz(body: LinearLayout) {
        if (quizQuestions.isEmpty()) {
            addText(body, "No quiz questions available.", 14f, ERROR)
            return
        }
        val question = quizQuestions[quizIndex]
        section(body, "QUESTION ${quizIndex + 1} / ${quizQuestions.size}")
        addProgressBar(body, (quizIndex + 1f) / quizQuestions.size)
        card(body).apply {
            addText(this, question.question, 17f, TEXT, bold = true)
            val options = RadioGroup(this@MainActivity).apply {
                orientation = RadioGroup.VERTICAL
                question.options.forEachIndexed { index, option ->
                    val radio = RadioButton(this@MainActivity).apply {
                        id = View.generateViewId()
                        text = option
                        setTextColor(color(TEXT))
                        buttonTintList = android.content.res.ColorStateList.valueOf(color(BRAND))
                        isEnabled = !quizAnswered
                    }
                    addView(radio)
                    if (index == quizSelected) check(radio.id)
                }
                setOnCheckedChangeListener { group, checkedId ->
                    if (!quizAnswered) {
                        quizSelected = group.indexOfChild(group.findViewById(checkedId))
                    }
                }
            }
            addView(options, matchWrap())
            if (quizAnswered) {
                val correct = quizSelected == question.correctOption
                addText(this, if (correct) "Correct." else "Not quite. ${question.explanation}", 12f, if (correct) SUCCESS else WARNING)
            }
            addAction(this, if (quizAnswered) {
                if (quizIndex == quizQuestions.lastIndex) "FINISH QUIZ" else "NEXT QUESTION"
            } else "SUBMIT ANSWER") {
                if (!quizAnswered) {
                    if (quizSelected < 0) {
                        showStatus("Choose an answer first.")
                    } else {
                        if (quizSelected == question.correctOption) quizCorrect++
                        quizAnswered = true
                        renderQuizPage()
                    }
                } else if (quizIndex < quizQuestions.lastIndex) {
                    quizIndex++
                    quizSelected = -1
                    quizAnswered = false
                    renderQuizPage()
                } else {
                    finishQuiz()
                }
            }
        }
        addText(body, "Current score: $quizCorrect", 12f, TEXT_DIM, center = true)
    }

    private fun finishQuiz() {
        if (!quizAwarded) {
            try {
                repository.awardXp(quizCorrect * 20)
                quizAwarded = true
            } catch (error: Exception) {
                showStatus(error.message ?: "Quiz progress could not be saved.")
                return
            }
        }
        AlertDialog.Builder(this)
            .setTitle("Quiz complete")
            .setMessage("$quizCorrect / ${quizQuestions.size} correct · ${quizCorrect * 20} XP earned")
            .setPositiveButton("Done") { _, _ ->
                showPage(if (previousPage in tabs) previousPage else "ai")
            }
            .setNeutralButton("Retake") { _, _ ->
                quizIndex = 0
                quizCorrect = 0
                quizSelected = -1
                quizAnswered = false
                quizAwarded = false
                renderQuizPage()
            }
            .show()
    }

    private fun startOfflineQuiz() {
        beginQuiz(offlineQuestions())
    }

    private fun beginQuiz(questions: List<QuizQuestion>) {
        quizQuestions = questions
        quizIndex = 0
        quizCorrect = 0
        quizSelected = -1
        quizAnswered = false
        quizAwarded = false
        previousPage = page
        showPage("quiz")
    }

    private fun generateContent() {
        val key = runCatching { secureKeyStore.read() }.getOrElse {
            showStatus(it.message ?: "Gemini key could not be read.")
            return
        }
        if (key.isBlank()) {
            showStatus("No Gemini API key. Add one in Settings.")
            return
        }
        val topicId = selectedTopic
        val contentType = selectedContentType
        Toast.makeText(this, "Generating with Gemini…", Toast.LENGTH_SHORT).show()
        worker.execute {
            try {
                val generated = GeminiClient.generate(key, topicId, contentType)
                repository.saveGenerated(generated)
                mainHandler.post {
                    lastGenerated = generated
                    renderAiPage()
                }
            } catch (error: Exception) {
                mainHandler.post { showStatus(error.message ?: "Gemini generation failed.") }
            }
        }
    }

    private fun renderAiPage() = showPage("ai")
    private fun renderQuizPage() = showPage("quiz")

    private fun parseGeneratedQuiz(content: String): List<QuizQuestion> {
        return try {
            val start = content.indexOf('[')
            val end = content.lastIndexOf(']')
            if (start < 0 || end <= start) return emptyList()
            val array = JSONArray(content.substring(start, end + 1))
            (0 until array.length()).mapNotNull { index ->
                val item = array.optJSONObject(index) ?: return@mapNotNull null
                val options = item.optJSONArray("options") ?: return@mapNotNull null
                if (options.length() != 4) return@mapNotNull null
                val correct = item.optInt("correct_option", -1)
                if (correct !in 0..3) return@mapNotNull null
                QuizQuestion(
                    item.optString("question"),
                    (0 until options.length()).map { options.optString(it) },
                    correct,
                    item.optString("explanation")
                )
            }
        } catch (_: Exception) {
            emptyList()
        }
    }

    private fun offlineQuestions() = listOf(
        QuizQuestion("What is the main purpose of using layers to describe network communication?", listOf(
            "To make every device use the same address",
            "To separate communication responsibilities into understandable parts",
            "To remove the need for software updates",
            "To guarantee that every connection is private"
        ), 1, "Layering helps describe how separate parts of communication work together."),
        QuizQuestion("What does DNS primarily help an application do?", listOf(
            "Encrypt every file on a device",
            "Create a backup of browser history",
            "Map a readable domain name to network records",
            "Verify a user's password"
        ), 2, "DNS provides records that help locate services by name."),
        QuizQuestion("Which practice best reduces the impact of a reused password?", listOf(
            "Change the username weekly",
            "Use a unique password for each account",
            "Disable account notifications",
            "Store passwords in an unprotected note"
        ), 1, "Unique passwords prevent one exposed credential from unlocking other accounts."),
        QuizQuestion("Why should important backups be tested?", listOf(
            "To make the original files smaller",
            "To avoid installing security updates",
            "To disable multi-factor authentication",
            "To confirm that files can actually be restored"
        ), 3, "A backup is useful only if it can be restored when needed."),
        QuizQuestion("What is a sensible response to an unexpected request for sensitive information?", listOf(
            "Reply immediately to avoid delay",
            "Forward it to all contacts",
            "Verify it through a separate trusted channel",
            "Turn off device updates"
        ), 2, "A separate trusted channel can help confirm whether the request is legitimate.")
    )

    private fun createBackup() {
        val intent = Intent(Intent.ACTION_CREATE_DOCUMENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            type = "application/json"
            putExtra(Intent.EXTRA_TITLE, "cyberdeck-backup.json")
        }
        startActivityForResult(intent, REQUEST_EXPORT)
    }

    private fun chooseBackup() {
        val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            type = "application/json"
        }
        startActivityForResult(intent, REQUEST_IMPORT)
    }

    @Deprecated("Use the system document picker callback on this platform.")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (resultCode != RESULT_OK) return
        val uri = data?.data ?: return
        when (requestCode) {
            REQUEST_EXPORT -> exportBackup(uri)
            REQUEST_IMPORT -> importBackup(uri)
        }
    }

    private fun exportBackup(uri: Uri) {
        try {
            val json = repository.backup().toString(2)
            contentResolver.openOutputStream(uri)?.bufferedWriter()?.use { it.write(json) }
                ?: throw IOException("Backup file could not be opened.")
            showStatus("Backup exported. The Gemini key is not included.")
        } catch (error: Exception) {
            showStatus("Backup failed: ${error.message ?: "Unable to export local data."}")
        }
    }

    private fun importBackup(uri: Uri) {
        try {
            val raw = contentResolver.openInputStream(uri)?.bufferedReader()?.use { it.readText() }
                ?: throw IOException("Backup file could not be opened.")
            showStatus(repository.restore(org.json.JSONObject(raw)))
        } catch (error: Exception) {
            showStatus("Restore failed: ${error.message ?: "Unable to restore local data."}")
        }
    }

    private fun showStatus(message: String) {
        statusMessage = message
        Toast.makeText(this, message, Toast.LENGTH_LONG).show()
        if (page == "settings") showPage("settings")
    }

    private fun section(parent: LinearLayout, title: String) {
        addText(parent, title, 10f, TEXT_DIM, bold = true, mono = true, top = 18, bottom = 8)
    }

    private fun card(parent: LinearLayout): LinearLayout {
        return LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(14), dp(14), dp(14), dp(14))
            background = rounded(SURFACE, BORDER, 1, 10)
            parent.addView(this, matchWrap().apply { bottomMargin = dp(10) })
        }
    }

    private fun statCard(parent: LinearLayout, title: String, value: String, accent: String) {
        val item = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(10), dp(10), dp(10), dp(10))
            background = rounded(SURFACE, accent, 1, 8)
        }
        item.addView(label(value, 21f, TEXT, true))
        item.addView(label(title, 9f, TEXT_DIM, true).apply { letterSpacing = 0.1f })
        parent.addView(item, LinearLayout.LayoutParams(0, dp(64), 1f).apply {
            leftMargin = dp(3)
            rightMargin = dp(3)
        })
    }

    private fun addProgressBar(parent: LinearLayout, fraction: Float) {
        val ratio = fraction.coerceIn(0f, 1f)
        val frame = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            addView(View(this@MainActivity).apply { background = rounded(BRAND, BRAND, 0, 5) },
                LinearLayout.LayoutParams(0, dp(7), ratio.coerceAtLeast(0.001f)))
            addView(View(this@MainActivity).apply { background = rounded(SURFACE3, SURFACE3, 0, 5) },
                LinearLayout.LayoutParams(0, dp(7), (1f - ratio).coerceAtLeast(0.001f)))
        }
        parent.addView(frame, matchWrap().apply {
            leftMargin = dp(1)
            rightMargin = dp(1)
            topMargin = dp(8)
            bottomMargin = dp(7)
        })
    }

    private fun addAction(
        parent: LinearLayout,
        title: String,
        tint: String = BRAND,
        primary: Boolean = false,
        action: () -> Unit
    ) {
        val button = actionButton(title, tint, primary, action)
        parent.addView(button, matchWrap().apply { topMargin = dp(10) })
    }

    private fun actionButton(
        title: String,
        tint: String = BRAND,
        primary: Boolean = false,
        action: () -> Unit
    ) = label(title, 11f, if (primary) BG else tint, true).apply {
        gravity = Gravity.CENTER
        setPadding(dp(12), dp(13), dp(12), dp(13))
        background = rounded(if (primary) tint else BG, tint, 1, 7)
        setOnClickListener { action() }
    }

    private fun spinner(options: List<String>, current: String, changed: (String) -> Unit): android.widget.Spinner {
        val adapter = android.widget.ArrayAdapter(this, android.R.layout.simple_spinner_item, options).apply {
            setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item)
        }
        return android.widget.Spinner(this).apply {
            this.adapter = adapter
            setSelection(options.indexOf(current).coerceAtLeast(0))
            onItemSelectedListener = object : android.widget.AdapterView.OnItemSelectedListener {
                override fun onItemSelected(parent: android.widget.AdapterView<*>?, view: View?, position: Int, id: Long) {
                    changed(options[position])
                }

                override fun onNothingSelected(parent: android.widget.AdapterView<*>?) = Unit
            }
            setBackgroundColor(color(SURFACE2))
        }
    }

    private fun addText(
        parent: LinearLayout,
        value: String,
        size: Float,
        tint: String,
        bold: Boolean = false,
        mono: Boolean = false,
        center: Boolean = false,
        top: Int = 0,
        bottom: Int = 4
    ): TextView {
        val view = label(value, size, tint, bold).apply {
            if (mono) typeface = Typeface.MONOSPACE
            if (center) gravity = Gravity.CENTER
            setLineSpacing(dp(2).toFloat(), 1f)
        }
        parent.addView(view, matchWrap().apply {
            topMargin = dp(top)
            bottomMargin = dp(bottom)
        })
        return view
    }

    private fun label(value: String, size: Float, tint: String, bold: Boolean = false) =
        TextView(this).apply {
            text = value
            textSize = size
            setTextColor(color(tint))
            if (bold) setTypeface(typeface, Typeface.BOLD)
        }

    private fun horizontal(parent: LinearLayout) = LinearLayout(this).apply {
        orientation = LinearLayout.HORIZONTAL
        gravity = Gravity.CENTER_VERTICAL
        parent.addView(this, matchWrap())
    }

    private fun vertical(parent: LinearLayout) = LinearLayout(this).apply {
        orientation = LinearLayout.VERTICAL
        parent.addView(this)
    }

    private fun divider(parent: LinearLayout) {
        parent.addView(View(this).apply { setBackgroundColor(color(BORDER)) }, matchWrap().apply {
            height = dp(1)
            topMargin = dp(16)
            bottomMargin = dp(16)
        })
    }

    private fun addSpacer(parent: LinearLayout, height: Int) {
        parent.addView(View(this), LinearLayout.LayoutParams(1, dp(height)))
    }

    private fun rounded(fill: String, stroke: String, strokeWidth: Int, radius: Int) =
        GradientDrawable().apply {
            setColor(color(fill))
            setStroke(dp(strokeWidth), color(stroke))
            cornerRadius = dp(radius).toFloat()
        }

    private fun matchWrap() = LinearLayout.LayoutParams(
        ViewGroup.LayoutParams.MATCH_PARENT,
        ViewGroup.LayoutParams.WRAP_CONTENT
    )

    private fun LinearLayout.topMarginOnLastChild(value: Int) {
        (getChildAt(childCount - 1).layoutParams as? LinearLayout.LayoutParams)?.let {
            it.topMargin = value
            getChildAt(childCount - 1).layoutParams = it
        }
    }

    private fun color(value: String) = Color.parseColor(value)
    private fun dp(value: Int) = (value * resources.displayMetrics.density).toInt()

    companion object {
        private val tabs = setOf("home", "library", "tools", "academy", "settings")
        private const val REQUEST_EXPORT = 7201
        private const val REQUEST_IMPORT = 7202
        private const val BG = "#0B0D0F"
        private const val SURFACE = "#121417"
        private const val SURFACE2 = "#1A1D21"
        private const val SURFACE3 = "#25292E"
        private const val TEXT = "#E5E7EB"
        private const val TEXT_DIM = "#9CA3AF"
        private const val BRAND = "#00FF9D"
        private const val INFO = "#00E5FF"
        private const val SUCCESS = "#39FF14"
        private const val WARNING = "#FFB000"
        private const val ERROR = "#FF2A2A"
        private const val BORDER = "#2E3338"
    }
}
