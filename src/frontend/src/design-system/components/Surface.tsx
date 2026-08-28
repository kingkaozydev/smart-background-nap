import clsx from "clsx";
import type { HTMLAttributes } from "react";
import styles from "./Surface.module.css";

type SurfaceProps = HTMLAttributes<HTMLElement> & {
  as?: "section" | "article" | "div" | "aside";
  tone?: "primary" | "secondary" | "raised";
  padded?: boolean;
  flat?: boolean;
};

export function Surface({ as: Element = "section", tone = "primary", padded = true, flat = false, className, ...props }: SurfaceProps) {
  return <Element {...props} className={clsx(styles.surface, tone !== "primary" && styles[tone], padded && styles.padded, flat && styles.flat, className)} />;
}
