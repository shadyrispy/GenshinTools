import * as React from "react"
import * as HoverCardPrimitive from "@radix-ui/react-hover-card"

import { cn } from "@/lib/utils"
import { useIsTouch } from "@/hooks/useMediaQuery"

const HoverCardRoot = HoverCardPrimitive.Root

const HoverCardTrigger = HoverCardPrimitive.Trigger

const HoverCardContent = React.forwardRef<
  React.ElementRef<typeof HoverCardPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof HoverCardPrimitive.Content>
>(({ className, align = "center", sideOffset = 4, ...props }, ref) => (
  <HoverCardPrimitive.Portal>
    <HoverCardPrimitive.Content
      ref={ref}
      align={align}
      sideOffset={sideOffset}
      className={cn(
        "z-50 w-64 rounded-md border bg-popover p-4 text-popover-foreground shadow-md outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 origin-[--radix-hover-card-content-transform-origin]",
        className
      )}
      {...props}
    />
  </HoverCardPrimitive.Portal>
))
HoverCardContent.displayName = HoverCardPrimitive.Content.displayName

/**
 * TouchHoverCard - No hover on touch devices, so the card opens on trigger tap
 * instead. For triggers that have no own click handler we toggle the card on tap.
 * If the trigger (or its asChild child) already owns a click handler (e.g. it
 * opens a drawer or navigates) we leave it untouched and keep the card inert, so
 * the underlying interaction still works exactly as on desktop.
 */
function TouchHoverCard({
  children,
  ...props
}: React.ComponentPropsWithoutRef<typeof HoverCardPrimitive.Root>) {
  const [open, setOpen] = React.useState(false)
  const triggerRef = React.useRef<HTMLElement | null>(null)

  // A tap-opened hover card has no "hover out" to close it. Unlike a tooltip its
  // content is interactive (links, nested controls), so there is no auto-dismiss
  // timer — only an outside tap closes it.
  React.useEffect(() => {
    if (!open) return
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target
      if (!(target instanceof Node)) return
      // Taps on the trigger are handled by its onClick toggle below.
      if (triggerRef.current?.contains(target)) return
      // The content is portalled outside this subtree; keep it open while the
      // user interacts with it.
      if (
        target instanceof Element &&
        target.closest("[data-radix-popper-content-wrapper]")
      )
        return
      setOpen(false)
    }
    document.addEventListener("pointerdown", handlePointerDown, {
      capture: true,
    })
    return () =>
      document.removeEventListener("pointerdown", handlePointerDown, {
        capture: true,
      })
  }, [open])

  const cloned = React.Children.map(children, (child) => {
    if (React.isValidElement(child) && child.type === HoverCardTrigger) {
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
    <HoverCardRoot open={open} onOpenChange={setOpen} {...props}>
      {cloned}
    </HoverCardRoot>
  )
}

function HoverCard({
  children,
  ...props
}: React.ComponentPropsWithoutRef<typeof HoverCardPrimitive.Root>) {
  const isTouch = useIsTouch()
  if (isTouch) {
    return <TouchHoverCard {...props}>{children}</TouchHoverCard>
  }
  return <HoverCardRoot {...props}>{children}</HoverCardRoot>
}

export { HoverCard, HoverCardTrigger, HoverCardContent }
