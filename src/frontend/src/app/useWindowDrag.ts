import { useCallback, useEffect, useRef } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import type { SmartNapCommand } from "../smart-nap";

type SendCommand = (command: SmartNapCommand) => void;

type DragSession = {
  pointerId: number;
  startScreenX: number;
  startScreenY: number;
  moved: boolean;
  captureTarget: HTMLElement;
};

const DRAG_THRESHOLD = 4;

export function useWindowDrag(send: SendCommand) {
  const dragRef = useRef<DragSession | null>(null);

  const stopDrag = useCallback(() => {
    const session = dragRef.current;
    if (!session) return;
    dragRef.current = null;
    try {
      if (session.captureTarget.hasPointerCapture(session.pointerId)) {
        session.captureTarget.releasePointerCapture(session.pointerId);
      }
    } catch {
      // The host may release pointer capture when a native window action begins.
    }
    if (session.moved) send({ action: "dragEnd" });
    document.documentElement.removeAttribute("data-window-dragging");
  }, [send]);

  useEffect(() => {
    const onPointerMove = (event: PointerEvent) => {
      const session = dragRef.current;
      if (!session || event.pointerId !== session.pointerId) return;

      const distance = Math.hypot(
        event.screenX - session.startScreenX,
        event.screenY - session.startScreenY
      );

      if (!session.moved) {
        if (distance < DRAG_THRESHOLD) return;
        session.moved = true;
        document.documentElement.setAttribute("data-window-dragging", "true");
        send({
          action: "dragStart",
          clientX: session.startScreenX,
          clientY: session.startScreenY,
          x: session.startScreenX,
          y: session.startScreenY
        });
      }
      send({
        action: "dragMove",
        clientX: event.screenX,
        clientY: event.screenY,
        x: event.screenX,
        y: event.screenY
      });
      event.preventDefault();
    };

    const onPointerUp = (event: PointerEvent) => {
      if (dragRef.current?.pointerId !== event.pointerId) return;
      stopDrag();
    };

    const onLostFocus = () => stopDrag();
    window.addEventListener("pointermove", onPointerMove, { passive: false });
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    window.addEventListener("blur", onLostFocus);

    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      window.removeEventListener("blur", onLostFocus);
      stopDrag();
    };
  }, [send, stopDrag]);

  const onPointerDown = useCallback((event: ReactPointerEvent<HTMLElement>) => {
    if (event.button !== 0) return;
    const target = event.target as HTMLElement;
    if (target.closest("button, a, input, select, textarea, [data-no-window-drag]")) return;

    dragRef.current = {
      pointerId: event.pointerId,
      startScreenX: event.screenX,
      startScreenY: event.screenY,
      moved: false,
      captureTarget: event.currentTarget
    };
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // The window can still drag through the global pointer listeners.
    }
  }, [send]);

  const onDoubleClick = useCallback((event: React.MouseEvent<HTMLElement>) => {
    const target = event.target as HTMLElement;
    if (target.closest("button, a, input, select, textarea, [data-no-window-drag]")) return;
    send({ action: "maximize" });
  }, [send]);

  return { onPointerDown, onDoubleClick };
}
