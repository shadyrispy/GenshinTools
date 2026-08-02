import type { MutableRefObject, Ref } from "react";

/**
 * Merge several refs into one callback ref.
 *
 * Needed when a component clones a child to attach its own ref: passing `ref`
 * directly would silently drop whatever ref the caller had already set.
 *
 * `RefObject.current` is typed readonly, so object refs are written through
 * `MutableRefObject` — which is exactly what React itself does when it
 * populates them.
 *
 * Lives in its own module rather than in `lib/utils.ts` on purpose: `utils.ts`
 * is imported by the Cloudflare Worker sync code, which has no React and no
 * DOM. Keeping a React-only helper out of it stops that dependency from
 * leaking across the boundary.
 *
 * @example
 * React.cloneElement(child, { ref: composeRefs(myRef, child.props.ref) })
 */
export function composeRefs<T>(
  ...refs: (Ref<T> | undefined)[]
): (node: T | null) => void {
  return (node: T | null) => {
    for (const ref of refs) {
      if (!ref) continue;
      if (typeof ref === "function") ref(node);
      else (ref as MutableRefObject<T | null>).current = node;
    }
  };
}
