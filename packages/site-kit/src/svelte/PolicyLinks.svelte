<script lang="ts">
  import { observePolicyLinks, type PolicyLink } from "../core/policy-links.mjs";
  import type { PolicyLinksProps } from "./index.mjs";

  let { policyServiceId, locale }: PolicyLinksProps = $props();
  let links = $state.raw<readonly PolicyLink[]>([]);

  // A browser-only subscription. Dispose it on prop changes and unmount.
  $effect(() => observePolicyLinks(policyServiceId, locale, (next) => { links = next; }));
</script>

{#each links as link (link.href)}
  <li>
    <a
      href={link.href}
      lang={link.locale}
      hreflang={link.locale}
      data-dds-policy-link={link.slug}
      class:site-link--emphasis={link.emphasis}
    >{link.label}</a>
  </li>
{/each}
