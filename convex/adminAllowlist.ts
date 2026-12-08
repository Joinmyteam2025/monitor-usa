declare const process: { env: Record<string, string | undefined> };

// No admin@ address is referenced anywhere else in this repo.
// When ADMIN_EMAILS is unset, only this default is used.
export const DEFAULT_ADMIN_EMAILS = ["ezachgarner@gmail.com"] as const;

export function adminEmailAllowlist(raw?: string): string[] {
  const source = raw === undefined ? process.env.ADMIN_EMAILS : raw;
  const parsed = (source ?? "")
    .split(",")
    .map((entry: string) => entry.trim().toLowerCase())
    .filter(Boolean);
  if (parsed.length === 0) return [...DEFAULT_ADMIN_EMAILS];
  return parsed;
}

export function isAdminEmail(email: string, raw?: string): boolean {
  return adminEmailAllowlist(raw).includes(email.trim().toLowerCase());
}
