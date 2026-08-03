import type { TabConfig } from "@/components/layout/appNavigation";
import { cn } from "@/lib/utils";

interface MobileTabBarProps {
  tabs: TabConfig[];
  activeTab: string;
  onTabChange: (value: string) => void;
  /** Accessible name for the nav landmark, e.g. "Account Data sections". */
  label: string;
  className?: string;
}

/**
 * Inline tab switcher for viewports below `md`.
 *
 * The AppBar tab bar is `hidden md:block`, so on a phone the section tabs were
 * only reachable through the hamburger menu — two taps in the top corner, with
 * no indication of which section you are in. This restores one-tap switching.
 *
 * Rendered as a flex sibling above the tab content so it stays put while the
 * content pane scrolls beneath it; scroll containment belongs to each panel,
 * not to this wrapper. Horizontally scrollable, because six 80px tabs do not
 * fit in 375px and truncating labels is worse than scrolling.
 *
 * Every tab clears the 44px touch floor (`min-h-11 min-w-20`).
 */
export function MobileTabBar({
  tabs,
  activeTab,
  onTabChange,
  label,
  className,
}: MobileTabBarProps) {
  if (tabs.length === 0) return null;

  return (
    <nav
      aria-label={label}
      className={cn(
        "md:hidden flex-shrink-0 border-b border-border/50 bg-card/20 backdrop-blur-sm z-40",
        className
      )}
    >
      <div className="overflow-x-auto scrollbar-none">
        <div className="flex items-stretch gap-1 px-2 py-1.5 w-max">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                aria-current={isActive ? "page" : undefined}
                onClick={() => onTabChange(tab.value)}
                className={cn(
                  "inline-flex items-center justify-center gap-1.5 min-h-11 min-w-20 px-3 rounded-lg text-sm whitespace-nowrap transition-colors",
                  isActive
                    ? "bg-primary/60 text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {tab.icon && (
                  <tab.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
