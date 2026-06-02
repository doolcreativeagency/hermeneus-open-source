"use client";

import { t } from "@/lib/i18n";

type SettingsTab = "config" | "sessions";

export function SettingsTabs({
  activeTab,
  onChange,
}: {
  activeTab: SettingsTab;
  onChange: (tab: SettingsTab) => void;
}) {
  const tabs: { id: SettingsTab; label: string }[] = [
    { id: "config", label: t.admin.settings.tabConfig },
    { id: "sessions", label: t.admin.settings.tabActiveSessions },
  ];

  return (
    <div className="flex flex-wrap gap-2 border-b border-border/60 pb-4">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          onClick={() => onChange(tab.id)}
          className={`rounded-full px-4 py-2 text-sm font-medium transition ${
            activeTab === tab.id
              ? "bg-accent text-background"
              : "bg-surface text-muted hover:text-foreground"
          }`}
        >
          {tab.label}
          {tab.id === "sessions" ? (
            <span className="ml-1.5 text-xs opacity-80">●</span>
          ) : null}
        </button>
      ))}
    </div>
  );
}

export type { SettingsTab };
