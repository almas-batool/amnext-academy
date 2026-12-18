// Client-side settings preferences (notification + theme defaults)

export type NotificationPrefs = {
  productUpdates: boolean;
  courseReminders: boolean;
  communityReplies: boolean;
  billingEmails: boolean;
};

export type ThemeDefault = "system" | "light" | "dark";

export type SettingsPrefs = {
  notifications: NotificationPrefs;
  themeDefault: ThemeDefault;
};

const STORAGE_KEY = "amnext:settings-prefs";

export const DEFAULT_PREFS: SettingsPrefs = {
  notifications: {
    productUpdates: true,
    courseReminders: true,
    communityReplies: true,
    billingEmails: true,
  },
  themeDefault: "system",
};

export function loadSettingsPrefs(): SettingsPrefs {
  if (typeof window === "undefined") return DEFAULT_PREFS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<SettingsPrefs>;
    return {
      notifications: {
        ...DEFAULT_PREFS.notifications,
        ...(parsed.notifications ?? {}),
      },
      themeDefault: parsed.themeDefault ?? DEFAULT_PREFS.themeDefault,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function saveSettingsPrefs(prefs: SettingsPrefs) {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
}
