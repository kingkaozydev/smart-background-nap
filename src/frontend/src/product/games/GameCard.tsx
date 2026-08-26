import { MoreHorizontal, RefreshCw, RotateCcw } from "lucide-react";
import type { CSSProperties } from "react";
import { Button, IconButton, StatusBadge } from "../../design-system/components";
import type { GamePresetView } from "./gameLibraryViewModel";
import styles from "./GameLibrary.module.css";

type GameCardProps = {
  game: GamePresetView;
  busy: boolean;
  onManage: (game: GamePresetView) => void;
  onRefresh: (game: GamePresetView) => void;
  onRestore: (game: GamePresetView) => void;
};

export function GameCard({ game, busy, onManage, onRefresh, onRestore }: GameCardProps) {
  return (
    <article className={styles.card} data-status={game.statusKey} style={{ "--game-accent": game.accent } as CSSProperties}>
      <div className={styles.poster}>
        {game.cover ? <img src={game.cover} alt="" loading="lazy" /> : <span className={styles.fallback}>{game.fallback}</span>}
        <div className={styles.posterShade} aria-hidden="true" />
        <div className={styles.posterBadge}><StatusBadge tone={game.statusTone} dot>{game.statusLabel}</StatusBadge></div>
      </div>

      <div className={styles.body}>
        <div className={styles.copy}>
          <span>{game.tier}</span>
          <h3>{game.name}</h3>
          <small>{game.platform} · {game.pathLabel}</small>
          <strong>{game.applied ? "Preset aplicado" : "Preset disponível"}</strong>
          <em>{game.impact}</em>
          <p>{game.summary}</p>
        </div>

        <div className={styles.actions}>
          <Button variant="primary" loading={busy} onClick={() => onManage(game)}>{game.ready ? (game.applied ? "Gerenciar" : "Configurar") : "Escolher pasta"}</Button>
          <IconButton icon={MoreHorizontal} label="Mais opções" disabled={busy} />
        </div>

        <div className={styles.quickActions}>
          <button type="button" disabled={busy} onClick={() => onRefresh(game)}><RefreshCw size={13} /> Verificar</button>
          {game.applied ? <button type="button" disabled={busy} onClick={() => onRestore(game)}><RotateCcw size={13} /> Restaurar</button> : null}
        </div>
      </div>
    </article>
  );
}
