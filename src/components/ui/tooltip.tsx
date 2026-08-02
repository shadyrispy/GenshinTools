import * as React from "react"
import * as TooltipPrimitive from "@radix-ui/react-tooltip"

import { cn } from "@/lib/utils"
import { useIsTouch } from "@/hooks/useMediaQuery"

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
 */
function TouchTooltip({
  children,
  ...props
}: React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Root>) {
  const [open, setOpen] = React.useState(false)
  const triggerRef = React.useRef<HTMLElement | null>(null)

  // A tap-opened tooltip has no "hover out" to close it, so without an explicit
  // dismissal it would stay on screen forever. Close it on the next tap
  // elsewhere, or automatically after long enough to read it.
  React.useEffect(() => {
    if (!open) return
    const AUTO_DISMISS_MS = 4000
    const timer = window.setTimeout(() => setOpen(false), AUTO_DISMISS_MS)
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target
      // Taps on the trigger itself are handled by its onClick toggle below —
      // closing here too would make the two updates cancel out.
      if (target instanceof Node && triggerRef.current?.contains(target)) return
      setOpen(false)
    }
    document.addEventListener("pointerdown", handlePointerDown, {
      capture: true,
    })
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener("pointerdown", handlePointerDown, {
        capture: true,
      })
    }
  }, [open])

  const cloned = React.Children.map(children, (child) => {
    if (React.isValidElement(child) && child.type === TooltipTrigger) {
      const trigger = child as React.ReactElement<{
        onClick?: (e: React.MouseEvent) => void
        asChild?: boolean
        children?: React.ReactNode
        ref?: React.Ref<HTMLElement>
      }>
      // A trigger that already handles its own click (incl. an asChild child with
      // its own onClick, e.g. a card that opens a drawer) must not be hijacked.
      const innerChild = trigger.props.asChild
        ? trigger.props.children
        : undefined
      const innerHasClick =
        React.isValidElement(innerChild) &&
        typeof (innerChild.props as { onClick?: unknown }).onClick ===
          "function"
      if (
        typeof trigger.props.onClick === "function" ||
        innerHasClick
      ) {
        return child
      }
      const existingRef = trigger.props.ref
      return React.cloneElement(trigger, {
        ref: (node: HTMLElement | null) => {
          triggerRef.current = node
          if (typeof existingRef === "function") existingRef(node)
          else if (existingRef)
            (existingRef as React.RefObject<HTMLElement | null>).current = node
        },
        onClick: () => setOpen((v) => !v),
      })
    }
    return child
  })
  return (
    <TooltipPrimitive.Root open={open} onOpenChange={setOpen} {...props}>
      {cloned}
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
