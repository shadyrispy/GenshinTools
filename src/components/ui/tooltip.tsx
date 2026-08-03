import * as React from "react"
import * as TooltipPrimitive from "@radix-ui/react-tooltip"

import { cn } from "@/lib/utils"
import { useIsTouch } from "@/hooks/useMediaQuery"
import { useTouchToggleTrigger } from "@/components/ui/touch-toggle-trigger"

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
 * TouchTooltip - On touch devices there is no hover, so the tooltip cannot open
 * on hover. For triggers that have no own click handler we toggle the tooltip on
 * tap. If the trigger (or its asChild child) already owns a click handler (e.g. it
 * opens a drawer or navigates), we leave that handler untouched and keep the
 * tooltip inert, so the underlying interaction still works exactly as on desktop.
 * Read-only content, so a tap-opened tooltip auto-dismisses after a few seconds.
 */
function TouchTooltip({
  children,
  ...props
}: React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Root>) {
  const { open, setOpen, cloneTrigger } = useTouchToggleTrigger({
    isTrigger: (child) => child.type === TooltipTrigger,
    autoDismissMs: 4000,
  })
  return (
    <TooltipPrimitive.Root open={open} onOpenChange={setOpen} {...props}>
      {cloneTrigger(children)}
    </TooltipPrimitive.Root>
  )
}

function Tooltip({
  children,
  ...props
}: React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Root>) {
  const isTouch = useIsTouch()
  if (isTouch) {
    return <TouchTooltip {...props}>{children}</TouchTooltip>
  }
  return (
    <TooltipPrimitive.Root {...props}>{children}</TooltipPrimitive.Root>
  )
}

export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider }
