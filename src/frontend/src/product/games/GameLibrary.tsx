import { ArchiveRestore, CheckCircle2, Grid2X2, List, Search, ShieldCheck } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Button, Modal, SegmentedControl, StatusBadge, Surface } from "../../design-system/components";
import type { SmartNapCommand, SmartNapState } from "../../smart-nap";
import { buildGameLibraryViewModel, type GamePresetView } from "./gameLibraryViewModel";
import { GameCard } from "./GameCard";
import styles from "./GameLibrary.module.css";

type GameLibraryProps = {
  state: SmartNapState;
  send: (command: SmartNapCommand) => void;
};

type GameFilter = "all" | "installed" | "applied" | "running" | "attention";
type ViewMode = "grid" | "list";

const filters: Array<{ value: GameFilter; label: string }> = [
  { value: "all", label: "Todos" },
  { value: "installed", label: "Instalados" },
  { value: "applied", label: "Configurados" },
  { value: "running", label: "Em execução" },
  { value: "attention", label: "Atenção" }
];

const views: Array<{ value: ViewMode; label: string }> = [
  { value: "grid", label: "Grade" },
  { value: "list", label: "Lista" }
];

export function GameLibrary({ state, send }: GameLibraryProps) {
  const view = useMemo(() => buildGameLibraryViewModel(state), [state]);
  const [filter, setFilter] = useState<GameFilter>("all");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("recommended");
  const [selectedGame, setSelectedGame] = useState<GamePresetView | null>(null);
  const [safeSelection, setSafeSelection] = useState<Set<string>>(new Set());
  const [advancedSelection, setAdvancedSelection] = useState<Set<string>>(new Set());
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [backupsOpen, setBackupsOpen] = useState(false);
  const [pendingGameId, setPendingGameId] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState("Processando ajustes");
  const pendingTimerRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (pendingTimerRef.current !== null) window.clearTimeout(pendingTimerRef.current);
  }, []);

  const visibleGames = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("pt-BR");
    const filtered = view.games.filter(game => {
      if (filter === "running" && !game.running) return false;
      if (filter === "installed" && !game.ready) return false;
      if (filter === "applied" && !game.applied) return false;
      if (filter === "attention" && !game.needsAttention) return false;
      if (normalizedQuery && !`${game.name} ${game.platform} ${game.tier}`.toLocaleLowerCase("pt-BR").includes(normalizedQuery)) return false;
      return true;
    });

    return [...filtered].sort((left, right) => {
      if (sort === "name") return left.name.localeCompare(right.name, "pt-BR");
      if (sort === "installed") return Number(right.ready) - Number(left.ready) || left.name.localeCompare(right.name, "pt-BR");
      if (sort === "running") return Number(right.running) - Number(left.running) || left.name.localeCompare(right.name, "pt-BR");
      return Number(right.running) - Number(left.running) || Number(right.applied) - Number(left.applied) || Number(right.ready) - Number(left.ready);
    });
  }, [filter, query, sort, view.games]);
  const appliedGames = useMemo(() => view.games.filter(game => game.applied), [view.games]);

  function runForGame(game: GamePresetView, command: SmartNapCommand, onSettled?: () => void) {
    if (pendingTimerRef.current !== null) window.clearTimeout(pendingTimerRef.current);
    setPendingGameId(game.id);
    setPendingAction(command.action === "applyGamePreset" ? "Aplicando otimizações" : command.action === "restoreGamePreset" ? "Restaurando backup" : "Verificando instalação");
    send(command);
    pendingTimerRef.current = window.setTimeout(() => {
      setPendingGameId(current => current === game.id ? null : current);
      pendingTimerRef.current = null;
      onSettled?.();
    }, 1600);
  }

  function openGame(game: GamePresetView) {
    if (!game.ready) {
      runForGame(game, { action: "selectGameFolder", gameId: game.id });
      return;
    }
    setSafeSelection(new Set(game.safeOptions));
    setAdvancedSelection(new Set());
    setShowAdvanced(false);
    setSelectedGame(game);
  }

  function toggleSelection(setter: React.Dispatch<React.SetStateAction<Set<string>>>, option: string, checked: boolean) {
    setter(current => {
      const next = new Set(current);
      if (checked) next.add(option);
      else next.delete(option);
      return next;
    });
  }

  function applySelectedPreset() {
    if (!selectedGame) return;
    runForGame(selectedGame, {
      action: "applyGamePreset",
      gameId: selectedGame.id,
      safeOptions: [...safeSelection],
      experimentalOptions: [...advancedSelection],
      experimental: advancedSelection.size > 0
    }, () => setSelectedGame(null));
  }

  return (
    <section className={styles.library} aria-labelledby="game-library-title">
      <Surface className={styles.header}>
        <div className={styles.heading}>
          <span>Biblioteca beta</span>
          <h2 id="game-library-title">{view.title}</h2>
          <p>Presets adaptados ao hardware e à instalação, com backup antes de aplicar e revisão clara de cada mudança.</p>
        </div>
        <Button variant="primary" onClick={() => send({ action: "refreshGames" })}>Escanear bibliotecas</Button>
      </Surface>

      <div className={styles.librarySummary}>
        <StatusBadge tone="success" dot>{view.counts.total} jogos</StatusBadge>
        <span>{view.counts.ready} instalados</span>
        <span>{view.counts.applied} configurados</span>
        <span>{view.counts.attention} precisam de atenção</span>
      </div>

      <Surface className={styles.controls} tone="secondary">
        <label className={styles.search}>
          <span>Pesquisar</span>
          <div><Search size={15} aria-hidden="true" /><input value={query} onChange={event => setQuery(event.currentTarget.value)} placeholder="Nome, plataforma ou categoria" /></div>
        </label>
        <SegmentedControl label="Filtrar biblioteca" value={filter} options={filters} onChange={setFilter} />
        <label className={styles.sort}>
          <span>Ordenar</span>
          <select value={sort} onChange={event => setSort(event.currentTarget.value)}>
            <option value="recommended">Recomendados</option>
            <option value="name">Nome</option>
            <option value="installed">Instalados</option>
            <option value="running">Em execução</option>
          </select>
        </label>
        <div className={styles.viewChoice} title={viewMode === "grid" ? "Exibição em grade" : "Exibição em lista"}>
          <Grid2X2 size={15} aria-hidden="true" />
          <SegmentedControl label="Modo de exibição" value={viewMode} options={views} onChange={setViewMode} />
          <List size={15} aria-hidden="true" />
        </div>
      </Surface>

      <div className={styles.sectionTitle}><strong>Seus jogos</strong><span>{visibleGames.length} jogos</span></div>

      {visibleGames.length ? (
        <div className={styles.grid} data-view={viewMode}>
          {visibleGames.map(game => (
            <GameCard
              key={game.id}
              game={game}
              busy={pendingGameId === game.id || Boolean(state.Busy)}
              onManage={openGame}
              onRefresh={game => runForGame(game, { action: "refreshGames", gameId: game.id })}
              onRestore={game => runForGame(game, { action: "restoreGamePreset", gameId: game.id })}
            />
          ))}
        </div>
      ) : (
        <Surface className={styles.empty} tone="secondary">
          <strong>Nenhum jogo encontrado</strong>
          <span>{query || filter !== "all" ? "Ajuste a busca ou remova os filtros para ver os outros jogos." : view.emptySummary}</span>
          {filter !== "all" || query ? <Button variant="tertiary" onClick={() => { setFilter("all"); setQuery(""); }}>Limpar filtros</Button> : null}
        </Surface>
      )}

      <Surface className={styles.betaNotice} tone="secondary">
        <div>
          <span>Biblioteca beta</span>
          <strong>Receitas revisadas, backups preservados</strong>
          <p>Os presets passam por revisão antes da aplicação. Quando um preset é aplicado, o Smart Nap mantém um backup disponível para restauração.</p>
        </div>
        <Button variant="secondary" leadingIcon={<ArchiveRestore size={15} />} onClick={() => setBackupsOpen(true)}>Backups e restauração</Button>
      </Surface>

      <Modal title="Bem-vindo à Biblioteca" open={Boolean(state.GameBetaWelcome)} onClose={() => send({ action: "ackGameBetaWelcome" })}>
        <div className={styles.welcomeDialog}>
          <div className={styles.welcomeMark}>{typeof state.Logo === "string" && state.Logo ? <img src={state.Logo} alt="" /> : <ShieldCheck size={25} aria-hidden="true" />}</div>
          <div className={styles.welcomeCopy}>
            <span>Biblioteca beta</span>
            <h3>Presets claros, revisados e reversíveis</h3>
            <p>Você revisa cada ajuste antes de aplicar. Opções avançadas ficam separadas e os arquivos alterados recebem backup quando a receita oferece suporte.</p>
          </div>
          <ul className={styles.welcomeList}>
            <li><CheckCircle2 size={16} aria-hidden="true" /><span>Nada é aplicado sem confirmação.</span></li>
            <li><CheckCircle2 size={16} aria-hidden="true" /><span>O Smart Nap procura instalações reais nos launchers e processos deste PC.</span></li>
            <li><CheckCircle2 size={16} aria-hidden="true" /><span>Presets seguros e avançados permanecem claramente separados.</span></li>
          </ul>
          <div className={styles.welcomeActions}><Button variant="primary" onClick={() => send({ action: "ackGameBetaWelcome" })}>Entrar na Biblioteca</Button></div>
        </div>
      </Modal>

      <Modal title="Backups e restauração" open={backupsOpen} onClose={() => setBackupsOpen(false)}>
        <div className={styles.backupDialog}>
          <p>Presets aplicados aparecem aqui com restauração individual. O motor valida o backup correspondente antes de desfazer alterações.</p>
          {appliedGames.length ? (
            <ol className={styles.backupList}>
              {appliedGames.map(game => (
                <li key={game.id}>
                  <div><strong>{game.name}</strong><span>{game.platform} · {game.pathLabel}</span></div>
                  <Button variant="secondary" leadingIcon={<ArchiveRestore size={15} />} loading={pendingGameId === game.id} onClick={() => runForGame(game, { action: "restoreGamePreset", gameId: game.id })}>Restaurar</Button>
                </li>
              ))}
            </ol>
          ) : (
            <Surface className={styles.noBackups} tone="secondary"><strong>Nenhum preset aplicado</strong><span>Um backup aparecerá depois que uma receita compatível for aplicada.</span></Surface>
          )}
        </div>
      </Modal>

      <Modal title="Configuração guiada" open={Boolean(selectedGame)} onClose={() => setSelectedGame(null)} size="wide">
        {selectedGame ? (
          <div className={styles.presetDialog} data-ui="preset-dialog" data-busy={pendingGameId === selectedGame.id ? "true" : "false"} aria-busy={pendingGameId === selectedGame.id || undefined}>
            {pendingGameId === selectedGame.id ? (
              <div className={styles.operationOverlay}>
                <ActivityIndicator title={pendingAction} description="Validando a receita, preservando o backup e confirmando cada alteração." />
              </div>
            ) : null}
            <aside className={styles.gameProfile}>
              <div className={styles.profileArt} style={{ "--game-accent": selectedGame.accent } as React.CSSProperties}>
                {selectedGame.cover ? <img src={selectedGame.cover} alt="" /> : <span>{selectedGame.fallback}</span>}
              </div>
              <span>Jogo detectado</span>
              <h3>{selectedGame.name}</h3>
              <p>{selectedGame.summary}</p>
              <StatusBadge tone={selectedGame.running ? "success" : "info"}>{selectedGame.running ? "Em execução" : selectedGame.platform}</StatusBadge>
              <dl>
                <div><dt>Instalação</dt><dd>{selectedGame.pathLabel}</dd></div>
                <div><dt>Preset atual</dt><dd>{selectedGame.applied ? "Aplicado" : "Ainda não aplicado"}</dd></div>
                <div><dt>Backup</dt><dd>{selectedGame.applied ? "Disponível" : "Será criado ao aplicar"}</dd></div>
              </dl>
            </aside>

            <section className={styles.recipe}>
              <header><div><span>Ajustes do preset</span><h3>Escolha o que será aplicado</h3><p>Detalhes técnicos ficam separados para manter a decisão clara.</p></div></header>
              <div className={styles.recipeScroll} data-ui="preset-scroll">
                <div className={styles.recipeGroup} data-ui="preset-safe-options">
                  <div className={styles.recipeTitle}><strong>Recomendadas</strong><span>{safeSelection.size} selecionadas</span></div>
                  {selectedGame.safeOptions.length ? selectedGame.safeOptions.map(option => (
                    <label className={styles.optionRow} data-ui="preset-option" key={option}>
                      <input type="checkbox" checked={safeSelection.has(option)} onChange={event => toggleSelection(setSafeSelection, option, event.currentTarget.checked)} />
                      <span aria-hidden="true" />
                      <div><strong>{option}</strong><small>Compatível · reversível · recomendado</small></div>
                    </label>
                  )) : <p className={styles.noOptions}>A receita deste jogo não publicou ajustes individuais.</p>}
                </div>

                {selectedGame.experimentalOptions.length ? (
                  <div className={styles.recipeGroup} data-ui="preset-advanced-options">
                    <button className={styles.advancedToggle} data-ui="preset-advanced-toggle" type="button" onClick={() => setShowAdvanced(value => !value)}>
                      <span>Ajustes avançados</span><small>{showAdvanced ? "Ocultar" : "Revisar"}</small>
                    </button>
                    {showAdvanced ? selectedGame.experimentalOptions.map(option => (
                      <label className={styles.optionRow} data-ui="preset-option" key={option} data-advanced="true">
                        <input type="checkbox" checked={advancedSelection.has(option)} onChange={event => toggleSelection(setAdvancedSelection, option, event.currentTarget.checked)} />
                        <span aria-hidden="true" />
                        <div><strong>{option}</strong><small>Avançado · revisar impacto antes de aplicar</small></div>
                      </label>
                    )) : null}
                  </div>
                ) : null}
              </div>

              <footer className={styles.recipeFooter} data-ui="preset-footer">
                <span>{safeSelection.size + advancedSelection.size} ajustes selecionados · backup validado ao aplicar</span>
                <div>
                  {selectedGame.applied ? <Button variant="tertiary" onClick={() => runForGame(selectedGame, { action: "restoreGamePreset", gameId: selectedGame.id })}>Restaurar</Button> : null}
                  <Button variant="secondary" onClick={() => setSelectedGame(null)}>Cancelar</Button>
                  <Button variant="primary" disabled={!safeSelection.size && !advancedSelection.size} loading={pendingGameId === selectedGame.id} onClick={applySelectedPreset}>Aplicar preset</Button>
                </div>
              </footer>
            </section>
          </div>
        ) : null}
      </Modal>
    </section>
  );
}
