export type ThreatEntityType = "EMAIL" | "DOMAIN" | "PHONE" | "TELEGRAM" | "UPI";

export function validateEntityByType(
  entityType: ThreatEntityType,
  rawValue: string
): string | null {
  const val = rawValue.trim();
  if (entityType === "EMAIL") {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val)
      ? null
      : "Enter a valid scammer email address (e.g. hr@fake-company.xyz).";
  }
  if (entityType === "UPI") {
    return /^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9]{2,}$/.test(val)
      ? null
      : "Enter a valid UPI ID (e.g. scammer@okicici or helpdesk@ybl).";
  }
  if (entityType === "DOMAIN") {
    const cleaned = val.replace(/^https?:\/\//i, "").replace(/\/.*$/, "");
    return /^[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/.test(cleaned) && !cleaned.includes("@")
      ? null
      : "Enter a valid domain name without spaces (e.g. tcs-careers.xyz).";
  }
  if (entityType === "PHONE") {
    const digits = val.replace(/\D/g, "");
    return digits.length >= 8 && digits.length <= 15
      ? null
      : "Enter a valid phone number containing 8 to 15 digits.";
  }
  if (entityType === "TELEGRAM") {
    return val.length >= 4 && !/\s/.test(val)
      ? null
      : "Enter a valid Telegram/WhatsApp handle or invite link (no spaces).";
  }
  return null;
}
