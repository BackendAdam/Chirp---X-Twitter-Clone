import { Header } from "@/components/layout/header";
import { SettingsNav } from "@/components/settings/settings-nav";

export default function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col min-h-screen">
      <Header title="Settings" showBackButton />

      <div className="flex flex-1">
        {/* Settings sidebar nav — visible on tablet+ */}
        <aside className="hidden tablet:block w-full max-w-[280px] border-r border-border-default">
          <SettingsNav />
        </aside>

        {/* Settings content */}
        <div className="flex-1 min-w-0">{children}</div>
      </div>
    </div>
  );
}
