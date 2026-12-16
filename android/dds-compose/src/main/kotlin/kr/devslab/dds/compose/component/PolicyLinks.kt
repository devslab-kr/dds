package kr.devslab.dds.compose.component

import android.content.ActivityNotFoundException
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ripple
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalInspectionMode
import androidx.compose.ui.platform.LocalResources
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.intl.LocaleList
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.repeatOnLifecycle
import kr.devslab.dds.compose.policy.DdsPolicyLink
import kr.devslab.dds.compose.policy.loadPolicyLinks
import kr.devslab.dds.compose.theme.DdsTheme
import kr.devslab.dds.tokens.DdsSpace
import kr.devslab.dds.tokens.DdsTouch

/**
 * Adds published policy links without replacing the app's own links. Omit the service
 * to disable loading. [existingHrefs] excludes URLs already displayed by the app.
 * By default the system URI handler opens the published HTML. [onOpen] can handle
 * navigation instead, for instance to use the app's own Custom Tabs integration.
 */
@Composable
public fun DdsPolicyLinks(
    policyServiceId: String? = null,
    modifier: Modifier = Modifier,
    locale: String? = LocalResources.current.configuration.locales[0]?.toLanguageTag(),
    existingHrefs: Set<String> = emptySet(),
    onOpen: ((DdsPolicyLink) -> Unit)? = null,
) {
    if (policyServiceId.isNullOrBlank() || LocalInspectionMode.current) return
    val lifecycle = LocalLifecycleOwner.current.lifecycle
    // A new identity gets fresh state immediately, including while its request is pending.
    val links by key(policyServiceId, locale, lifecycle) {
        produceState<List<DdsPolicyLink>>(emptyList()) {
            lifecycle.repeatOnLifecycle(Lifecycle.State.STARTED) {
                value = emptyList()
                value = loadPolicyLinks(policyServiceId, locale)
            }
        }
    }
    val visible = links.filterNot { it.href in existingHrefs }
    if (visible.isEmpty()) return
    val uriHandler = LocalUriHandler.current
    Column(modifier) {
        for (link in visible) key(link.href) {
            val interaction = remember { MutableInteractionSource() }
            val height = if (DdsTheme.largeText) DdsTouch.large else DdsTouch.min
            Box(
                Modifier.fillMaxWidth()
                    .heightIn(min = height.dp)
                    .ddsFocusRing(interaction, MaterialTheme.shapes.small)
                    .clickable(interaction, ripple(), role = Role.Button) {
                        if (onOpen != null) {
                            onOpen(link)
                        } else {
                            try {
                                uriHandler.openUri(link.href)
                            } catch (_: ActivityNotFoundException) {
                                // A device without a browser can supply onOpen.
                            } catch (_: IllegalArgumentException) {
                                // Compose wraps a missing URI handler in this exception.
                            }
                        }
                    }
                    .padding(horizontal = DdsSpace.s16.dp, vertical = DdsSpace.s8.dp),
                contentAlignment = Alignment.CenterStart,
            ) {
                val body = DdsTheme.typography.body1
                WordsText(
                    link.label,
                    color = if (link.emphasis) DdsTheme.colors.textPrimary else DdsTheme.colors.textBrand,
                    style = body.copy(
                        fontWeight = if (link.emphasis) FontWeight.Bold else body.fontWeight,
                        textDecoration = TextDecoration.Underline,
                        localeList = LocaleList(link.locale),
                    ),
                )
            }
        }
    }
}
