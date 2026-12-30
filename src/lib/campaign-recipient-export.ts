export const RECIPIENT_EXPORT_FILTERS = [
  "delivered",
  "failed",
  "not_delivered",
  "sent_awaiting",
  "clicked",
  "replied",
  "opted_out",
  "all",
] as const;

export type RecipientExportFilter = (typeof RECIPIENT_EXPORT_FILTERS)[number];

/** Keep only campaign recipients whose numbers are in this business's opt-out set. */
export function optedOutRecipientRows<T extends { phone_e164: string }>(
  rows: readonly T[],
  optedOutPhones: ReadonlySet<string>,
): T[] {
  return rows.filter((row) => optedOutPhones.has(row.phone_e164));
}
