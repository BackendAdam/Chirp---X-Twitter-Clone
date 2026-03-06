import { SettingsNav } from "@/components/settings/settings-nav";

export default function SettingsPage() {
  return (
    <div>
      {/* Mobile: show nav links; Desktop: hidden (sidebar nav visible) */}
      <div className="tablet:hidden">
        <SettingsNav />
      </div>

      {/* Desktop: show placeholder when no sub-page selected */}
      <div className="hidden tablet:flex items-center justify-center h-[calc(100vh-53px)] text-text-secondary">
        <p className="text-[15px]">Select a setting</p>
      </div>
    </div>
  );
}
