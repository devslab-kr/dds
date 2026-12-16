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
