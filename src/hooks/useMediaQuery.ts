import { useEffect, useState } from "react";

/**
 * useMediaQuery - React hook for responsive design using CSS media queries.
 *
 * @param query - CSS media query string (e.g., "(min-width: 768px)")
 * @returns boolean indicating if the media query matches
 *
 * @example
 * ```tsx
 * const isDesktop = useMediaQuery("(min-width: 768px)");
 * const prefersReducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
 * ```
 */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => {
    // Check if window is defined (SSR safety)
    if (typeof window === "undefined") return false;
    return window.matchMedia(query).matches;
  });

  useEffect(() => {
    if (typeof window === "undefined") return;

    const mediaQuery = window.matchMedia(query);

    // Set initial value
    setMatches(mediaQuery.matches);

    // Create listener function
    const handler = (event: MediaQueryListEvent) => {
      setMatches(event.matches);
    };

    // Add listener (modern API)
    mediaQuery.addEventListener("change", handler);

    // Cleanup
    return () => {
      mediaQuery.removeEventListener("change", handler);
    };
  }, [query]);

  return matches;
}

/**
 * useIsTouch - Returns true on devices without a precise hover-capable pointer
 * (phones/tablets). Used to degrade hover-only UI (Tooltip/HoverCard) to tap.
 *
 * @example
 * const isTouch = useIsTouch();
 */
export function useIsTouch(): boolean {
  return useMediaQuery("(hover: none)");
}

/**
 * Tailwind `sm` breakpoint in pixels. Anything narrower is treated as "mobile"
 * so that JS-side layout decisions stay in sync with `max-sm:` CSS variants.
 */
export const MOBILE_BREAKPOINT = 640;

/**
 * useIsMobile - Returns true on viewports narrower than the Tailwind `sm`
 * breakpoint. Prefer CSS (`max-sm:`) when possible; use this only when the
 * layout decision cannot be expressed in CSS (e.g. rendering a card list
 * instead of a table, or swapping a Dialog for a Drawer).
 *
 * @example
 * const isMobile = useIsMobile();
 */
export function useIsMobile(): boolean {
  return useMediaQuery(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`);
}
