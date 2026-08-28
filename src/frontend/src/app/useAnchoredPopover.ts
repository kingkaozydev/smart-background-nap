import { useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties, RefObject } from "react";

type PopoverAlignment = "start" | "end";

type AnchoredPopover = {
  anchorRef: RefObject<HTMLDivElement | null>;
  popoverRef: RefObject<HTMLDivElement | null>;
  popoverStyle: CSSProperties;
};

const VIEWPORT_GUTTER = 8;
const ANCHOR_GAP = 8;

export function useAnchoredPopover(open: boolean, alignment: PopoverAlignment): AnchoredPopover {
  const anchorRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<{ left: number; top: number } | null>(null);

  useLayoutEffect(() => {
    if (!open) {
      setPosition(null);
      return;
    }

    const updatePosition = () => {
      const anchor = anchorRef.current;
      const popover = popoverRef.current;
      if (!anchor || !popover) return;

      const anchorRect = anchor.getBoundingClientRect();
      const popoverRect = popover.getBoundingClientRect();
      const desiredLeft = alignment === "end"
        ? anchorRect.right - popoverRect.width
        : anchorRect.left;
      const maxLeft = Math.max(VIEWPORT_GUTTER, window.innerWidth - popoverRect.width - VIEWPORT_GUTTER);
      const left = Math.min(Math.max(VIEWPORT_GUTTER, desiredLeft), maxLeft);
      const below = anchorRect.bottom + ANCHOR_GAP;
      const above = anchorRect.top - popoverRect.height - ANCHOR_GAP;
      const top = below + popoverRect.height <= window.innerHeight - VIEWPORT_GUTTER || above < VIEWPORT_GUTTER
        ? below
        : above;

      setPosition(current => current?.left === left && current.top === top ? current : { left, top });
    };

    updatePosition();
    window.addEventListener("resize", updatePosition);
    document.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      document.removeEventListener("scroll", updatePosition, true);
    };
  }, [alignment, open]);

  return {
    anchorRef,
    popoverRef,
    popoverStyle: position
      ? { left: `${position.left}px`, top: `${position.top}px` }
      : { left: "0px", top: "0px", visibility: "hidden" }
  };
}
