import { forwardRef, type HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

/**
 * Attribute that marks a page-level scroll container. The AppBar reads this in
 * the capture phase so hide-on-scroll only reacts to the pane that actually
 * scrolls, never to dialog bodies, dropdown lists, or sidebars.
 *
 * Single source of truth: layouts opt in through `PageScrollPane` (or spread
 * `[PAGE_SCROLL_ATTR]` on a non-div element), the AppBar reads
 * `PAGE_SCROLL_ATTR`, so a typo in the attribute name is a compile error
 * instead of a silently broken hide-on-scroll (ADR-6, plan 3.5-2).
 */
export const PAGE_SCROLL_ATTR = "data-page-scroll";

export interface PageScrollPaneProps extends HTMLAttributes<HTMLDivElement> {}

/**
 * Scroll container that participates in AppBar hide-on-scroll. Layouts that
 * render their own overflow-y-auto pane (ScrollLayout, SidebarLayout,
 * WideLayout, SidebarDetailLayout, Home) wrap that pane here. Defaults to the
 * standard `flex-1 min-h-0 overflow-y-auto` shell; override with `className`.
 */
export const PageScrollPane = forwardRef<HTMLDivElement, PageScrollPaneProps>(
  function PageScrollPane({ className, children, ...rest }, ref) {
    return (
      <div
        ref={ref}
        {...{ [PAGE_SCROLL_ATTR]: true }}
        className={cn("flex-1 min-h-0 overflow-y-auto", className)}
        {...rest}
      >
        {children}
      </div>
    );
  }
);
