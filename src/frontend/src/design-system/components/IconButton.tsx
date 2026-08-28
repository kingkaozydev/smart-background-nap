import clsx from "clsx";
import type { ButtonHTMLAttributes } from "react";
import type { LucideIcon } from "lucide-react";
import styles from "./IconButton.module.css";

type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  icon: LucideIcon;
  label: string;
  size?: number;
};

export function IconButton({ icon: Icon, label, size = 18, className, ...props }: IconButtonProps) {
  return (
    <button {...props} className={clsx(styles.iconButton, className)} aria-label={label} title={label}>
      <Icon size={size} strokeWidth={2.1} aria-hidden="true" />
    </button>
  );
}