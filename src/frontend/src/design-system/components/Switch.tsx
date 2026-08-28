import clsx from "clsx";
import { useLayoutEffect, useRef } from "react";
import type { ButtonHTMLAttributes } from "react";
import styles from "./Switch.module.css";

type SwitchProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "role" | "aria-checked"> & {
  checked: boolean;
  label: string;
};

export function Switch({ checked, label, className, ...props }: SwitchProps) {
  const knobRef = useRef<HTMLSpanElement | null>(null);
  const previousChecked = useRef(checked);

  useLayoutEffect(() => {
    if (previousChecked.current === checked) return;
    previousChecked.current = checked;
    const knob = knobRef.current;
    if (!knob || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    knob.getAnimations().filter(animation => animation.id === "sn-switch-settle").forEach(animation => animation.cancel());
    const animation = knob.animate(
      [
        { scale: "1 1" },
        { scale: "1.22 .98", offset: .42 },
        { scale: ".96 1.02", offset: .76 },
        { scale: "1 1" }
      ],
      { duration: 360, easing: "cubic-bezier(.16, 1, .3, 1)" }
    );
    animation.id = "sn-switch-settle";
  }, [checked]);

  return (
    <button
      {...props}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      title={label}
      className={clsx(styles.switch, className)}
      data-checked={checked ? "true" : "false"}
    >
      <span ref={knobRef} className={styles.knob} aria-hidden="true" />
    </button>
  );
}
