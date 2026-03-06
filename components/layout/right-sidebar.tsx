import { WhoToFollow } from "@/components/user/who-to-follow";
import { TrendingSection } from "@/components/search/trending-section";
import { getSuggestedUsers } from "@/actions/follow";
import { getTrending } from "@/actions/trending";
import { SidebarSearch } from "@/components/search/sidebar-search";

export async function RightSidebar() {
  const [suggestedUsers, trending] = await Promise.all([
    getSuggestedUsers(),
    getTrending().catch(() => []),
  ]);

  return (
    <aside className="hidden desktop:flex fixed top-0 right-0 h-screen z-[100]">
      <div className="flex flex-col w-[350px] pl-7 pr-5 py-1 gap-3 overflow-y-auto">
        {/* Search Bar */}
        <div className="sticky top-0 z-10 pt-1 pb-3 bg-bg-primary">
          <SidebarSearch />
        </div>

        {/* Trending Section */}
        <div className="bg-bg-secondary rounded-2xl overflow-hidden">
          <TrendingSection
            hashtags={trending.slice(0, 5)}
            showMore={trending.length > 0}
          />
          {trending.length === 0 && (
            <div className="px-4 py-3">
              <h2 className="text-xl font-bold text-text-primary">Trends for you</h2>
              <p className="text-[13px] text-text-secondary mt-1">
                No trending topics right now.
              </p>
            </div>
          )}
        </div>

        {/* Who to Follow */}
        <WhoToFollow users={suggestedUsers} />

        {/* Footer Links */}
        <div className="px-4 pb-4">
          <p className="text-[13px] text-text-secondary leading-5">
            Terms of Service &middot; Privacy Policy &middot; Cookie Policy &middot; Accessibility &middot; Ads info &middot; More &middot; &copy; 2026 Twitter Clone
          </p>
        </div>
      </div>
    </aside>
  );
}
