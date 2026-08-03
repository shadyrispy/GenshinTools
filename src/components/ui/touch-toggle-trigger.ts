import * as React from "react";
import { composeRefs } from "@/lib/composeRefs";

interface TouchToggleTriggerOptions {
  /**
   * Match the trigger element inside `children` (e.g. `c => c.type === TooltipTrigger`).
   * The first match gets the tap-to-toggle clone.
   */
  isTrigger: (child: React.ReactElement) => boolean;
  /**
   * Close automatically after N ms. Tooltips are read-only, so a tap-opened
   * one has no "hover out" to dismiss it — a timer is the escape hatch.
   * Interactive content (links, controls) must not auto-close.
   */
  autoDismissMs?: number;
  /**
   * The content is portalled outside the trigger subtree (Radix popper).
   * When true, taps inside that portal stay on screen; when false (tooltips),
   * any outside tap closes.
   */
  keepOpenOnPortal?: boolean;
}

/**
 * The tap-to-toggle trigger that both TouchTooltip and TouchHoverCard implement
 * verbatim: no hover exists on touch, so a trigger without its own click
 * handler gets one that toggles the popover; a trigger that already owns a
 * click handler (or wraps an asChild child that does) is left untouched so the
 * underlying interaction behaves exactly as on desktop. An outside tap (and
 * optionally an auto-dismiss timer) closes the popover, since tap-open has no
 * "hover out".
 */
export function useTouchToggleTrigger({
  isTrigger,
  autoDismissMs,
  keepOpenOnPortal,
}: TouchToggleTriggerOptions) {
  const [open, setOpen] = React.useState(false);
  const triggerRef = React.useRef<HTMLElement | null>(null);

  React.useEffect(() => {
    if (!open) return;
    const timer = autoDismissMs
      ? window.setTimeout(() => setOpen(false), autoDismissMs)
      : undefined;
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      // Taps on the trigger are handled by its onClick toggle below — closing
      // here too would make the two updates cancel out.
      if (triggerRef.current?.contains(target)) return;
      if (
        keepOpenOnPortal &&
        target instanceof Element &&
        target.closest("[data-radix-popper-content-wrapper]")
      )
        return;
      setOpen(false);
    };
    document.addEventListener("pointerdown", handlePointerDown, {
      capture: true,
    });
    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
      document.removeEventListener("pointerdown", handlePointerDown, {
        capture: true,
      });
    };
  }, [open, autoDismissMs, keepOpenOnPortal]);

  const cloneTrigger = (children: React.ReactNode): React.ReactNode =>
    React.Children.map(children, (child) => {
      if (React.isValidElement(child) && isTrigger(child)) {
        const trigger = child as React.ReactElement<{
          onClick?: (e: React.MouseEvent) => void;
          asChild?: boolean;
          children?: React.ReactNode;
          ref?: React.Ref<HTMLElement>;
        }>;
        // A trigger that already handles its own click (incl. an asChild child
        // with its own onClick, e.g. a card that opens a drawer) must not be
        // hijacked.
        const innerChild = trigger.props.asChild
          ? trigger.props.children
          : undefined;
        const innerHasClick =
          React.isValidElement(innerChild) &&
          typeof (innerChild.props as { onClick?: unknown }).onClick ===
            "function";
        if (typeof trigger.props.onClick === "function" || innerHasClick) {
          return child;
        }
        return React.cloneElement(trigger, {
          ref: composeRefs(triggerRef, trigger.props.ref),
          onClick: () => setOpen((v) => !v),
        });
      }
      return child;
    });

  return { open, setOpen, triggerRef, cloneTrigger };
}
