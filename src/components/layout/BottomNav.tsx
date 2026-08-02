import { startTransition } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useLanguage } from "@/contexts/LanguageContext";
import { haptic } from "@/lib/haptics";
import { cn } from "@/lib/utils";
import { getNavigationConfig } from "./appNavigation";

/**
 * BottomNav — thumb-reachable section switcher for phones.
 *
 * On desktop the five sections live in the AppBar. Below `sm` they collapse
 * into a hamburger, which puts every section change behind two taps in the
 * hardest-to-reach corner of the screen. This bar restores one-tap switching
 * in the thumb zone.
 *
 * Rendered as a flex sibling of `<main>` inside the `h-dvh` shell rather than
 * as a fixed overlay, so content shrinks around it and no page needs bottom
 * padding to avoid being covered.
 */
export function BottomNav() {
  const { t } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();
  const items = getNavigationConfig(t);

  const handleNavigate = (event: React.MouseEvent, href: string) => {
    if (
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    ) {
      return;
    }
    event.preventDefault();
    haptic("select");
    // Section roots are lazy routes; without a transition the tap appears to
    // do nothing until the chunk lands.
    startTransition(() => {
      navigate(href);
    });
  };

  return (
    <nav
      aria-label={t.ui("navigation.sections")}
      className="sm:hidden shrink-0 border-t border-border/60 bg-background/95 backdrop-blur safe-area-bottom"
    >
      <ul className="flex items-stretch">
        {items.map((item) => {
          const isActive = location.pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <li key={item.href} className="flex-1 min-w-0">
              <a
                href={item.href}
                onClick={(event) => handleNavigate(event, item.href)}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  // min-h-14 keeps the target well past 44px even before the
                  // safe-area inset is added by the parent.
                  "flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 py-1.5 transition-colors",
                  isActive
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon
                  className={cn("h-5 w-5 shrink-0", isActive && "scale-110")}
                  aria-hidden="true"
                />
                <span className="w-full truncate text-center text-[10px] leading-tight">
                  {item.shortLabel ?? item.label}
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
