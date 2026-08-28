import type { CSSProperties } from "react";
import { useLayoutEffect, useRef } from "react";
import { useI18n } from "../i18n";
import { navigationItems, type NavigationItemId } from "./navigation";
import styles from "./Sidebar.module.css";

type SidebarProps = {
  activeItem: NavigationItemId;
  onNavigate: (item: NavigationItemId) => void;
  version: string;
};

type IndicatorStyle = CSSProperties & { "--active-index": number };

export function Sidebar({ activeItem, onNavigate, version }: SidebarProps) {
  const { t } = useI18n();
  const activeIndex = Math.max(0, navigationItems.findIndex(item => item.id === activeItem));
  const previousIndex = useRef(activeIndex);
  const indicatorRef = useRef<HTMLSpanElement | null>(null);

  useLayoutEffect(() => {
    const previous = previousIndex.current;
    previousIndex.current = activeIndex;
    const indicator = indicatorRef.current;
    if (previous === activeIndex || !indicator || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const horizontal = window.matchMedia("(max-width: 720px)").matches;
    const direction = activeIndex > previous ? 1 : -1;
    const travel = Math.min(1.13, 1.045 + Math.abs(activeIndex - previous) * .018);
    indicator.getAnimations().filter(animation => animation.id === "sn-sidebar-settle").forEach(animation => animation.cancel());
    indicator.style.transformOrigin = horizontal
      ? direction > 0 ? "right center" : "left center"
      : direction > 0 ? "center bottom" : "center top";
    const animation = indicator.animate(
      horizontal
        ? [{ scale: "1 1" }, { scale: `${travel} .98`, offset: .46 }, { scale: ".97 1.01", offset: .78 }, { scale: "1 1" }]
        : [{ scale: "1 1" }, { scale: `.98 ${travel}`, offset: .46 }, { scale: "1.01 .97", offset: .78 }, { scale: "1 1" }],
      { duration: 390, easing: "cubic-bezier(.16, 1, .3, 1)" }
    );
    animation.id = "sn-sidebar-settle";
  }, [activeIndex]);

  return (
    <aside className={styles.sidebar} aria-label={t("mainNavigation", "Navegação principal")}>
      <div className={styles.beta}>BETA</div>
      <nav className={styles.nav} style={{ "--active-index": activeIndex } as IndicatorStyle}>
        <span ref={indicatorRef} className={styles.indicator} aria-hidden="true" />
        {navigationItems.map(item => {
          const Icon = item.icon;
          const active = item.id === activeItem;
          const label = t(item.translationKey, item.label);
          return (
            <button
              key={item.id}
              type="button"
              className={styles.item}
              data-active={active ? "true" : "false"}
              data-attention={item.badgeTone === "attention" ? "true" : "false"}
              aria-label={label}
              aria-current={active ? "page" : undefined}
              title={label}
              onClick={() => onNavigate(item.id)}
            >
              <Icon size={20} strokeWidth={2.1} aria-hidden="true" />
            </button>
          );
        })}
      </nav>
      {version ? <span className={styles.version}>v{version}</span> : null}
    </aside>
  );
}
