package kr.devslab.dds.compose.policy

import java.io.IOException
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class PolicyLinksTest {
    private val admin = "https://admin.devslab.kr"
    private val endpoint = "$admin/api/public/policies/v4/services/demo-1/links"
    private val documents = "$admin/policies/v4/services/demo-1"

    private fun link(
        slug: String = "privacy",
        locale: String = "en",
        label: String = "Privacy",
        href: String = "$documents/$slug/ja",
    ): String = """{"slug":"$slug","label":"$label","locale":"$locale","href":"$href"}"""

    private fun manifest(vararg entries: String): ByteArray =
        """{"schemaVersion":1,"serviceId":"demo-1","links":[${entries.joinToString(",")}]}""".encodeToByteArray()

    @Test
    fun canonicalRequestAndPublishedTitleWithFallbackLanguage() {
        val repository = PolicyLinkRepository { url ->
            assertEquals("$endpoint/ja", url)
            manifest(link(), link(), link("terms", "ko", "이용약관"), link("refund", "ja", "返金"))
        }
        val links = repository.load("demo-1", "JA")
        assertEquals(listOf("privacy", "terms", "refund"), links.map { it.slug })
        assertEquals(listOf("Privacy", "이용약관", "返金"), links.map { it.label })
        assertEquals(listOf("en", "ko", "ja"), links.map { it.locale })
        assertEquals("$documents/privacy/ja", links.first().href)
        assertTrue(links.first().emphasis)
        assertFalse(links.last().emphasis)
    }

    @Test
    fun invalidServiceNeverStartsDownload() {
        val repository = PolicyLinkRepository { error("Unexpected network request") }
        for (id in listOf(null, "", " ", "Demo", "a--b", "demo-1/", "../", "a".repeat(65))) {
            assertTrue(repository.load(id, "en").isEmpty())
        }
    }

    @Test
    fun omittedOrMalformedLocaleUsesServiceDefault() {
        val repository = PolicyLinkRepository { url ->
            assertEquals(endpoint, url)
            manifest(link("service", "pt-BR", "Serviço", "$documents/service/pt-BR"))
        }
        for (locale in listOf(null, "", "en_US", "../x", "en-x", "a".repeat(36))) {
            assertEquals("pt-BR", repository.load("demo-1", locale).single().locale)
        }
    }

    @Test
    fun onlyExactAdminDocumentForRequestedServiceSlugAndLanguageIsAllowed() {
        val valid = "$documents/privacy/ja"
        val invalid = listOf(
            valid.replace("https:", "http:"),
            valid.replace(".kr", ".kr.other.example"),
            valid.replace(".kr", ".kr@other.example"),
            valid.replace("demo-1", "demo-2"),
            valid.replace("privacy", "terms"),
            "$documents/privacy/",
            "$documents/privacy/en",
            "$documents/privacy/JA",
            "$valid?next=other",
            "$valid#anchor",
            "$valid/../en",
            "$valid%2Fother",
        )
        for (href in invalid) {
            val repository = PolicyLinkRepository { manifest(link(href = href)) }
            assertTrue(href, repository.load("demo-1", "ja").isEmpty())
        }
    }

    @Test
    fun invalidItemsDoNotHideSubsequentValidLinks() {
        val repository = PolicyLinkRepository {
            manifest(link(locale = "fr"), link(label = " "), link("unknown"), link())
        }
        assertEquals("privacy", repository.load("demo-1", "ja").single().slug)
        val overlong = PolicyLinkRepository { manifest(link(label = "a".repeat(201))) }
        assertTrue(overlong.load("demo-1", "ja").isEmpty())
    }

    @Test
    fun invalidManifestOrTransportFailureCannotReuseLastSuccessfulResult() {
        val valid = manifest(link()).decodeToString()
        val invalid = listOf(
            null,
            byteArrayOf(0x80.toByte()),
            ByteArray(16_385),
            "{".encodeToByteArray(),
            valid.replace("demo-1", "other").encodeToByteArray(),
            valid.replace("Version\":1", "Version\":\"1\"").encodeToByteArray(),
            manifest(link(), link(), link(), link(), link()),
        )
        var response: ByteArray? = manifest(link())
        val repository = PolicyLinkRepository { response }
        assertEquals(1, repository.load("demo-1", "ja").size)
        for (data in invalid) {
            response = data
            assertTrue(repository.load("demo-1", "ja").isEmpty())
        }
        for (failure in listOf(IOException(), SecurityException())) {
            assertTrue(PolicyLinkRepository { throw failure }.load("demo-1", "ja").isEmpty())
        }
    }
}
