// Who may switch on selling for their own business. Client-safe, no secrets.

export type SellerCandidate = {
  onboarding_status: string | null;
  suspended_at: string | null;
  sending_suspended_at: string | null;
} | null;

/** Returns why this business may not start selling, or null when it may. */
export function sellerRefusal(account: SellerCandidate): string | null {
  if (!account) return "Only a business owner can start selling.";
  if (account.suspended_at || account.onboarding_status === "suspended") return "This business is suspended and cannot start selling.";
  if (account.sending_suspended_at) return "This business is under review and cannot start selling yet.";
  if (!account.onboarding_status || account.onboarding_status === "signup") return "Complete your business profile before you start selling.";
  return null;
}
