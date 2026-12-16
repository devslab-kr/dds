import type { DefineComponent } from "vue";

export interface PolicyLinksProps {
  policyServiceId: string;
  locale?: string;
}

/** Place inside a list. Published policy items appear after mount. */
export declare const PolicyLinks: DefineComponent<PolicyLinksProps>;
