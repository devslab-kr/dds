package kr.devslab.dds.compose.policy

import java.io.IOException
import java.util.IllformedLocaleException
import java.util.Locale
import java.util.concurrent.TimeUnit
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.SerializationException
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import okhttp3.CookieJar
import okhttp3.OkHttpClient
import okhttp3.Request

/** A published policy. [locale] is the language actually served, including a fallback. */
public class DdsPolicyLink internal constructor(
    public val slug: String,
    public val label: String,
    public val href: String,
    public val locale: String,
) {
    public val emphasis: Boolean get() = slug == "privacy"
}

/**
 * Read public policy links for a Kotlin or View consumer. Pass the application's
 * BCP 47 locale or omit it for the service default. The call is main-safe and
 * returns an empty list for unconfigured, unavailable or unpublished services.
 * Keep the application's own links in place when the list is empty.
 */
public suspend fun loadPolicyLinks(
    policyServiceId: String?,
    locale: String? = null,
): List<DdsPolicyLink> = withContext(Dispatchers.IO) {
    PolicyLinkRepository().load(policyServiceId, locale)
}

private const val ORIGIN = "https://admin.devslab.kr"
private const val MAX_BYTES = 16 * 1024
private val servicePattern = Regex("[a-z0-9]+(?:-[a-z0-9]+)*")
private val languagePattern = Regex("[a-zA-Z]{2,8}(?:-[a-zA-Z0-9]{1,8})*")
private val slugs = setOf("privacy", "terms", "refund", "service")

private fun language(tag: String?): String? {
    if (tag == null || tag.length > 35 || !languagePattern.matches(tag)) return null
    return try {
        Locale.Builder().setLanguageTag(tag).build().toLanguageTag().takeIf { it.length <= 35 }
    } catch (_: IllformedLocaleException) {
        null
    }
}

private fun JsonObject.string(name: String): String? =
    (this[name] as? JsonPrimitive)?.takeIf { it.isString }?.content

internal class PolicyLinkRepository(private val download: (String) -> ByteArray? = ::downloadManifest) {
    fun load(serviceId: String?, locale: String?): List<DdsPolicyLink> {
        if (serviceId == null || serviceId.length > 64 || !servicePattern.matches(serviceId)) return emptyList()
        val requested = language(locale)
        val endpoint = "$ORIGIN/api/public/policies/v4/services/$serviceId/links" + (requested?.let { "/$it" } ?: "")
        val manifest = try {
            val bytes = download(endpoint) ?: return emptyList()
            if (bytes.size > MAX_BYTES) return emptyList()
            val text = bytes.decodeToString(throwOnInvalidSequence = true)
            Json.parseToJsonElement(text) as? JsonObject ?: return emptyList()
        } catch (_: IOException) {
            return emptyList()
        } catch (_: SecurityException) {
            // The consuming app controls its own network permission.
            return emptyList()
        } catch (_: SerializationException) {
            return emptyList()
        }
        if (manifest["schemaVersion"] != JsonPrimitive(1) || manifest.string("serviceId") != serviceId) return emptyList()
        val entries = manifest["links"] as? JsonArray ?: return emptyList()
        if (entries.size > slugs.size) return emptyList()
        val seen = mutableSetOf<String>()
        return entries.mapNotNull { value ->
            val item = value as? JsonObject ?: return@mapNotNull null
            val slug = item.string("slug")?.takeIf { it in slugs } ?: return@mapNotNull null
            val label = item.string("label")?.takeIf { it.isNotBlank() && it.length <= 200 } ?: return@mapNotNull null
            val actual = item.string("locale") ?: return@mapNotNull null
            val href = item.string("href") ?: return@mapNotNull null
            val prefix = "$ORIGIN/policies/v4/services/$serviceId/$slug/"
            if (!href.startsWith(prefix)) return@mapNotNull null
            val pathLocale = href.substring(prefix.length)
            if (language(pathLocale) != pathLocale || (requested != null && requested != pathLocale)) return@mapNotNull null
            if (actual != pathLocale && actual != "en" && actual != "ko") return@mapNotNull null
            if (!seen.add(slug)) return@mapNotNull null
            DdsPolicyLink(slug, label, href, actual)
        }
    }
}

// Separate from any authenticated API client supplied by the host app.
private val client by lazy {
    OkHttpClient.Builder()
        .cookieJar(CookieJar.NO_COOKIES)
        .followRedirects(false)
        .followSslRedirects(false)
        .retryOnConnectionFailure(false)
        .callTimeout(5, TimeUnit.SECONDS)
        .build()
}

private fun downloadManifest(url: String): ByteArray? {
    val request = Request.Builder().url(url)
        .header("Accept", "application/json")
        .header("Cache-Control", "no-store")
        .build()
    return client.newCall(request).execute().use { response ->
        if (response.code != 200) return null
        val body = response.body
        val type = body.contentType()
        if (type?.type != "application" || type.subtype != "json" || body.contentLength() > MAX_BYTES) return null
        // Limit decoded bytes too, even for compressed or chunked responses.
        if (body.source().request(MAX_BYTES + 1L)) return null
        body.bytes()
    }
}
