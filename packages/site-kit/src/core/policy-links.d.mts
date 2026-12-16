export interface PolicyLink {
  slug: "privacy" | "terms" | "refund" | "service";
  href: string;
  label: string;
  locale: string;
  emphasis?: boolean;
}
export function loadPolicyLinks(serviceId?: string, locale?: string): Promise<readonly PolicyLink[]>;
export function mergePolicyLinks<T extends { href: string }>(
  links: readonly T[],
  policies: readonly PolicyLink[],
): readonly (T | PolicyLink)[];

export function observePolicyLinks(
  serviceId: string | undefined, locale: string | undefined,
  onChange: (links: readonly PolicyLink[]) => void,
): () => void;
export function mountPolicyLinks(
  list: HTMLUListElement | HTMLOListElement, policyServiceId: string, locale?: string,
): () => void;
