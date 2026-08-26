import { Activity, Check, RefreshCw, ShieldAlert, Zap } from "lucide-react";
import type { CSSProperties } from "react";
import { Button, Metric, SegmentedControl, StatusBadge, Surface } from "../components";
import styles from "./ThemeGallery.module.css";

type Swatch = {
  label: string;
  token: string;
};

const themeOptions = [
  { value: "auto", label: "Auto" },
  { value: "manual", label: "Manual" },
  { value: "safe", label: "Seguro" }
];

const swatches: Swatch[] = [
  { label: "Canvas", token: "--color-canvas" },
  { label: "Surface", token: "--color-surface" },
  { label: "Secondary", token: "--color-surface-secondary" },
  { label: "Raised", token: "--color-surface-raised" },
  { label: "Action", token: "--accent-primary" },
  { label: "Success", token: "--success" },
  { label: "Warning", token: "--warning" },
  { label: "Danger", token: "--danger" },
  { label: "Info", token: "--info" },
  { label: "Indigo", token: "--indigo" }
];

function swatchStyle(token: string): CSSProperties {
  return { "--swatch-color": `var(${token})` } as CSSProperties;
}

export function ThemeGallery() {
  return (
    <Surface className={styles.gallery} aria-labelledby="theme-gallery-title">
      <header className={styles.header}>
        <div>
          <span>Design System QA</span>
          <h3 id="theme-gallery-title">Galeria de tema</h3>
          <p>Superfície interna para revisar contraste, estados e tokens antes de propagar uma mudança visual.</p>
        </div>
        <StatusBadge tone="info" dot>Dev only</StatusBadge>
      </header>

      <div className={styles.grid}>
        <section className={styles.group} aria-labelledby="theme-gallery-type">
          <h4 id="theme-gallery-type">Tipografia</h4>
          <div className={styles.typeStack}>
            <strong className={styles.display}>Apps em segundo plano sob controle</strong>
            <strong className={styles.title}>Sessão otimizada</strong>
            <p>Texto secundário precisa continuar legível nos dois temas, sem parecer desabilitado.</p>
            <span>Metadado de baixa prioridade</span>
          </div>
        </section>

        <section className={styles.group} aria-labelledby="theme-gallery-buttons">
          <h4 id="theme-gallery-buttons">Botões</h4>
          <div className={styles.buttonMatrix}>
            <Button variant="primary" leadingIcon={<Zap size={15} />}>Otimizar agora</Button>
            <Button variant="secondary">Pausar motor</Button>
            <Button variant="tertiary" leadingIcon={<RefreshCw size={15} />}>Verificar</Button>
            <Button variant="danger" leadingIcon={<ShieldAlert size={15} />}>Falha real</Button>
            <Button variant="secondary" disabled>Indisponível</Button>
            <Button variant="primary" loading>Aplicando</Button>
          </div>
        </section>

        <section className={styles.group} aria-labelledby="theme-gallery-badges">
          <h4 id="theme-gallery-badges">Estados</h4>
          <div className={styles.badges}>
            <StatusBadge tone="neutral">Neutro</StatusBadge>
            <StatusBadge tone="info" dot>Protegendo</StatusBadge>
            <StatusBadge tone="success" dot>Ativo</StatusBadge>
            <StatusBadge tone="warning" dot>Atenção</StatusBadge>
            <StatusBadge tone="danger" dot>Erro</StatusBadge>
            <StatusBadge tone="indigo">Shaders</StatusBadge>
          </div>
        </section>

        <section className={styles.group} aria-labelledby="theme-gallery-metrics">
          <h4 id="theme-gallery-metrics">Métricas</h4>
          <div className={styles.metrics}>
            <Metric label="CPU" value="Protegida" hint="Prioridade preservada" />
            <Metric label="RAM" value="1,4 GB" hint="Reserva da sessão" />
            <Metric label="Rede" value="Zero Ping" hint="Pronto" />
          </div>
        </section>

        <section className={styles.group} aria-labelledby="theme-gallery-controls">
          <h4 id="theme-gallery-controls">Controles</h4>
          <SegmentedControl label="Modo de exemplo" value="auto" options={themeOptions} onChange={() => undefined} />
          <div className={styles.settingRow}>
            <span>Retorno rápido</span>
            <StatusBadge tone="success"><Check size={13} /> Ativo</StatusBadge>
          </div>
        </section>

        <section className={styles.group} aria-labelledby="theme-gallery-swatches">
          <h4 id="theme-gallery-swatches">Tokens</h4>
          <div className={styles.swatches}>
            {swatches.map(swatch => (
              <span key={swatch.token} className={styles.swatch} style={swatchStyle(swatch.token)}>
                <i aria-hidden="true" />
                {swatch.label}
              </span>
            ))}
          </div>
        </section>
      </div>

      <footer className={styles.footer}>
        <Activity size={16} aria-hidden="true" />
        <span>Esta galeria não executa comandos do motor. Ela serve para validar tokens, contraste e estados do Design System.</span>
      </footer>
    </Surface>
  );
}
