import * as React from "react"
import * as TooltipPrimitive from "@radix-ui/react-tooltip"

import { cn } from "@/lib/utils"
import { createTouchAwareComponent } from "@/components/ui/touch-toggle-trigger"

const TooltipProvider = TooltipPrimitive.Provider

const TooltipTrigger = TooltipPrimitive.Trigger

const TooltipContent = React.forwardRef<
  React.ElementRef<typeof TooltipPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Content>
>(({ className, sideOffset = 4, ...props }, ref) => (
  <TooltipPrimitive.Portal>
    <TooltipPrimitive.Content
      ref={ref}
      sideOffset={sideOffset}
      className={cn(
        "z-50 overflow-hidden rounded-md bg-primary px-3 py-1.5 text-xs text-primary-foreground animate-in fade-in-0 zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 origin-[--radix-tooltip-content-transform-origin]",
        className
      )}
      {...props}
    />
  </TooltipPrimitive.Portal>
))
TooltipContent.displayName = TooltipPrimitive.Content.displayName

/**
 * On touch devices there is no hover, so the tooltip cannot open on hover. The
 * factory gives the trigger a tap-to-toggle handler (unless it already owns a
 * click handler, in which case the tooltip stays inert and the underlying
 * interaction works exactly as on desktop). Read-only content, so a tap-opened
 * tooltip auto-dismisses after a few seconds.
 */
const Tooltip = createTouchAwareComponent({
  Root: TooltipPrimitive.Root,
  Trigger: TooltipPrimitive.Trigger,
  autoDismissMs: 4000,
})

export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider }
