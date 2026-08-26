import clsx from "clsx";
import { useRef, useState } from "react";
import type { ButtonHTMLAttributes, PointerEvent, ReactNode } from "react";
import styles from "./Button.module.css";

export type ButtonVariant = "primary" | "secondary" | "tertiary" | "danger";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  loading?: boolean;
  leadingIcon?: ReactNode;
};

type PressGlow = { id: number; x: number; y: number };

export function Button({
  variant = "secondary",
  loading = false,
  leadingIcon,
  children,
  className,
  disabled,
  onPointerDown,
  onPointerUp,
  onPointerCancel,
  ...props
}: ButtonProps) {
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const [pressGlow, setPressGlow] = useState<PressGlow | null>(null);

  function handlePointerDown(event: PointerEvent<HTMLButtonElement>) {
    onPointerDown?.(event);
    if (event.defaultPrevented || disabled || loading || event.button !== 0) return;
    const rect = event.currentTarget.getBoundingClientRect();
    setPressGlow({ id: performance.now(), x: event.clientX - rect.left, y: event.clientY - rect.top });
  }

  function release(event: PointerEvent<HTMLButtonElement>) {
    onPointerUp?.(event);
    if (disabled || loading) return;
    const button = buttonRef.current;
    if (!button || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    button.getAnimations().filter(animation => animation.id === "sn-button-release").forEach(animation => animation.cancel());
    const animation = button.animate(
      [
        { transform: "scale(.975)" },
        { transform: "scale(1.012)", offset: .44 },
        { transform: "scale(.997)", offset: .72 },
        { transform: "scale(1)" }
      ],
      { duration: 250, easing: "cubic-bezier(.22, 1, .36, 1)" }
    );
    animation.id = "sn-button-release";
  }

  return (
    <button
      {...props}
      ref={buttonRef}
      className={clsx(styles.button, styles[variant], loading && styles.loading, className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      onPointerDown={handlePointerDown}
      onPointerUp={release}
      onPointerCancel={onPointerCancel}
    >
      {pressGlow ? (
        <span
          key={pressGlow.id}
          className={styles.pressGlow}
          style={{ left: pressGlow.x, top: pressGlow.y }}
          aria-hidden="true"
          onAnimationEnd={() => setPressGlow(null)}
        />
      ) : null}
      <span className={styles.content}>
        {loading ? <span className={styles.spinner} aria-hidden="true" /> : leadingIcon}
        <span className={styles.label}>{children}</span>
      </span>
    </button>
  );
}
