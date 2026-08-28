import { useLayoutEffect, useRef, useState } from "react";
import styles from "./SegmentedControl.module.css";

export type SegmentOption<T extends string> = {
  value: T;
  label: string;
};

type SegmentedControlProps<T extends string> = {
  value: T;
  options: Array<SegmentOption<T>>;
  onChange: (value: T) => void;
  label: string;
  disabled?: boolean;
};

export function SegmentedControl<T extends string>({ value, options, onChange, label, disabled = false }: SegmentedControlProps<T>) {
  const groupRef = useRef<HTMLDivElement | null>(null);
  const indicatorRef = useRef<HTMLSpanElement | null>(null);
  const optionRefs = useRef(new Map<T, HTMLButtonElement>());
  const previousIndexRef = useRef(Math.max(0, options.findIndex(option => option.value === value)));
  const [indicator, setIndicator] = useState({ left: 3, width: 0, ready: false, direction: "right" as "left" | "right" });
  const selectedIndex = Math.max(0, options.findIndex(option => option.value === value));

  useLayoutEffect(() => {
    const group = groupRef.current;
    if (!group) return;

    const update = () => {
      const selected = optionRefs.current.get(value);
      if (!selected) return;
      const previousIndex = previousIndexRef.current;
      const direction = selectedIndex >= previousIndex ? "right" : "left";
      previousIndexRef.current = selectedIndex;
      setIndicator({ left: selected.offsetLeft, width: selected.offsetWidth, ready: true, direction });

      const indicatorElement = indicatorRef.current;
      if (indicatorElement && selectedIndex !== previousIndex && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        indicatorElement.getAnimations().filter(animation => animation.id === "sn-segmented-settle").forEach(animation => animation.cancel());
        indicatorElement.style.transformOrigin = direction === "right" ? "right center" : "left center";
        const animation = indicatorElement.animate(
          [
            { scale: "1 1" },
            { scale: "1.09 .98", offset: .42 },
            { scale: ".97 1.01", offset: .78 },
            { scale: "1 1" }
          ],
          { duration: 400, easing: "cubic-bezier(.16, 1, .3, 1)" }
        );
        animation.id = "sn-segmented-settle";
      }
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(group);
    return () => observer.disconnect();
  }, [options, selectedIndex]);

  return (
    <div
      ref={groupRef}
      className={styles.group}
      role="radiogroup"
      aria-label={label}
      aria-disabled={disabled}
      data-ready={indicator.ready ? "true" : "false"}
      data-direction={indicator.direction}
    >
      <span
        ref={indicatorRef}
        className={styles.indicator}
        style={{ width: indicator.width, transform: `translate3d(${indicator.left}px, 0, 0)` }}
        aria-hidden="true"
      />
      {options.map(option => (
        <button
          key={option.value}
          ref={element => {
            if (element) optionRefs.current.set(option.value, element);
            else optionRefs.current.delete(option.value);
          }}
          type="button"
          className={styles.option}
          data-segment
          data-selected={option.value === value ? "true" : "false"}
          aria-checked={option.value === value}
          role="radio"
          disabled={disabled}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
