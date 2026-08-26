import { X } from "lucide-react";
import { useEffect } from "react";
import type { ReactNode } from "react";
import { IconButton } from "./IconButton";
import styles from "./Overlay.module.css";

type ModalProps = {
  title: string;
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  size?: "standard" | "wide";
  dismissible?: boolean;
};

export function Modal({ title, open, onClose, children, size = "standard", dismissible = true }: ModalProps) {
  useEffect(() => {
    if (!open || !dismissible) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [dismissible, onClose, open]);

  if (!open) return null;
  return (
    <div className={styles.overlay} role="presentation" onPointerDown={event => { if (dismissible && event.target === event.currentTarget) onClose(); }}>
      <section className={styles.modal} data-size={size} role="dialog" aria-modal="true" aria-label={title}>
        <header className={styles.header}>
          <h2 className={styles.title}>{title}</h2>
          {dismissible ? <IconButton icon={X} label="Fechar" onClick={onClose} /> : null}
        </header>
        <div className={styles.body}>{children}</div>
      </section>
    </div>
  );
}

type PopoverProps = { children: ReactNode };

export function Popover({ children }: PopoverProps) {
  return <div className={styles.popover}>{children}</div>;
}
