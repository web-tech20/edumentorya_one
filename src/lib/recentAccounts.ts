export interface RecentAccount {
  email: string;
  displayName?: string;
  provider?: "email" | "google";
  lastUsedAt: number;
}

const STORAGE_KEY = "edumentorya_recent_accounts";
const MAX_ACCOUNTS = 4;

export function getRecentAccounts(): RecentAccount[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is RecentAccount => Boolean(item && typeof item.email === "string"))
      .sort((a, b) => (b.lastUsedAt || 0) - (a.lastUsedAt || 0))
      .slice(0, MAX_ACCOUNTS);
  } catch {
    return [];
  }
}

export function saveRecentAccount(account: Omit<RecentAccount, "lastUsedAt">) {
  if (typeof window === "undefined") return;
  const email = account.email.trim().toLowerCase();
  if (!email) return;

  try {
    const existing = getRecentAccounts().filter((a) => a.email.toLowerCase() !== email);
    const previous = getRecentAccounts().find((a) => a.email.toLowerCase() === email);
    const next: RecentAccount[] = [
      {
        email,
        displayName: account.displayName?.trim() || previous?.displayName,
        provider: account.provider || previous?.provider || "email",
        lastUsedAt: Date.now(),
      },
      ...existing,
    ].slice(0, MAX_ACCOUNTS);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
}

export function removeRecentAccount(email: string) {
  if (typeof window === "undefined") return;
  try {
    const next = getRecentAccounts().filter(
      (a) => a.email.toLowerCase() !== email.trim().toLowerCase()
    );
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}
