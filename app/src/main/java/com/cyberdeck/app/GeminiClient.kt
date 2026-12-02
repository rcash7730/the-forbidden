package com.cyberdeck.app

import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.time.Instant
import java.util.UUID

object GeminiClient {
    const val MODEL = "gemini-2.5-flash"
    val topics = linkedMapOf(
        "networking" to "Networking fundamentals",
        "privacy" to "Account and device privacy",
        "secure-development" to "Secure software development",
        "incident-response" to "Incident response principles"
    )

    fun generate(apiKey: String, topicId: String, contentType: String): AiHistoryItem {
        require(apiKey.trim().length >= 10) { "A valid Gemini API key is required. Add it in Settings." }
        val topic = topics[topicId] ?: throw IllegalArgumentException("Choose one of the available study topics.")
        require(contentType == "lesson" || contentType == "quiz") { "Choose lesson or quiz content." }
        val prompt = if (contentType == "quiz") {
            "Create a short conceptual and defensive cybersecurity quiz about $topic. Return only a JSON array of 5 questions. Each item must have question, options (4 strings), correct_option (integer 0-3), and explanation. Do not include attack instructions, commands, payloads, or target-specific guidance."
        } else {
            "Write a beginner-friendly, conceptual lesson about $topic. Focus on prevention, privacy, and safe response practices. Do not include attack instructions, commands, payloads, or target-specific guidance."
        }
        val requestBody = JSONObject()
            .put("systemInstruction", JSONObject().put("parts", JSONArray().put(JSONObject().put(
                "text",
                "You are a cybersecurity educator. Keep answers conceptual, defensive, and suitable for general study. Do not provide attack procedures, commands, payloads, or instructions targeting real systems."
            ))))
            .put("contents", JSONArray().put(JSONObject()
                .put("role", "user")
                .put("parts", JSONArray().put(JSONObject().put("text", prompt)))))
        if (contentType == "quiz") {
            requestBody.put("generationConfig", JSONObject().put("responseMimeType", "application/json"))
        }

        val connection = URL("https://generativelanguage.googleapis.com/v1beta/models/$MODEL:generateContent").openConnection() as HttpURLConnection
        try {
            connection.requestMethod = "POST"
            connection.connectTimeout = 15_000
            connection.readTimeout = 45_000
            connection.doOutput = true
            connection.setRequestProperty("Content-Type", "application/json")
            connection.setRequestProperty("x-goog-api-key", apiKey.trim())
            connection.outputStream.use { it.write(requestBody.toString().toByteArray(Charsets.UTF_8)) }
            val status = connection.responseCode
            val body = (if (status in 200..299) connection.inputStream else connection.errorStream)
                ?.bufferedReader()
                ?.use { it.readText() }
                .orEmpty()
            val response = try {
                JSONObject(body)
            } catch (_: Exception) {
                throw IllegalStateException("Gemini returned an unreadable response (HTTP $status).")
            }
            if (status !in 200..299) {
                if (status == 401 || status == 403) throw IllegalStateException("Gemini rejected the API key. Verify it in Settings.")
                throw IllegalStateException(response.optJSONObject("error")?.optString("message")
                    ?.takeIf { it.isNotBlank() } ?: "Gemini generation failed (HTTP $status).")
            }
            val content = response.optJSONArray("candidates")
                ?.optJSONObject(0)
                ?.optJSONObject("content")
                ?.optJSONArray("parts")
                ?.let { parts ->
                    (0 until parts.length()).joinToString("") { parts.optJSONObject(it)?.optString("text").orEmpty() }
                }
                ?.trim()
                .orEmpty()
            require(content.isNotEmpty()) { "Gemini returned no generated content." }
            return AiHistoryItem(UUID.randomUUID().toString(), content, MODEL, contentType, topic, Instant.now().toString())
        } finally {
            connection.disconnect()
        }
    }
}
