import { defineComponent, h, onMounted, shallowRef, watch } from "vue";
import { observePolicyLinks } from "../core/policy-links.mjs";

/** Direct children of the product's existing navigation or footer list. */
export const PolicyLinks = defineComponent({
  name: "PolicyLinks",
  inheritAttrs: false,
  props: {
    policyServiceId: { type: String, required: true },
    locale: String,
  },
  setup(props) {
    const links = shallowRef([]);
    // Render the same empty fragment on the server and before hydration.
    onMounted(() => {
      watch(
        [() => props.policyServiceId, () => props.locale],
        ([id, locale], _, onCleanup) => {
          onCleanup(observePolicyLinks(id, locale, (next) => { links.value = next; }));
        },
        { immediate: true },
      );
    });
    return () => links.value.map((link) =>
      h("li", { key: link.href }, h("a", {
        href: link.href,
        lang: link.locale,
        hreflang: link.locale,
        "data-dds-policy-link": link.slug,
        class: link.emphasis ? "site-link--emphasis" : undefined,
      }, link.label)),
    );
  },
});
