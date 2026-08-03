import {
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { useMediaQuery } from "@/hooks/useMediaQuery";

/**
 * Shared @dnd-kit sensor configuration (plan 3.2).
 *
 * The pairing matters: `PointerSensor` fires immediately on a small move, so
 * on a touchscreen a vertical page scroll would hijack the drag and vice
 * versa. Here touch input only activates after a 250ms hold (with 8px
 * tolerance) — a quick tap or scroll is never a drag — while the mouse keeps
 * an instant 5px distance trigger. Keyboard sensor keeps sortable reorder
 * reachable for assistive tech.
 *
 * `isTouch` is returned alongside because both consumers use it to gate
 * touch-only affordances (tap-to-place, click-to-expand).
 */
export function useDndSensors() {
  const isTouch = useMediaQuery("(pointer: coarse)");
  const mouseSensor = useSensor(MouseSensor, {
    activationConstraint: { distance: 5 },
  });
  const touchSensor = useSensor(TouchSensor, {
    activationConstraint: { delay: 250, tolerance: 8 },
  });
  const keyboardSensor = useSensor(KeyboardSensor, {
    coordinateGetter: sortableKeyboardCoordinates,
  });
  const sensors = useSensors(
    ...(isTouch ? [] : [mouseSensor]),
    touchSensor,
    keyboardSensor
  );
  return { sensors, isTouch };
}
