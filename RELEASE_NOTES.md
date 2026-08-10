Smart Nap 0.9.1 Premium Color System Update

Highlights:
- Adds a real appearance system with `Sistema`, `Claro` and `Escuro`.
- Keeps the current Smart Nap composition intact: no dashboard redesign, no Log Register layout change, no game-library flow change and no engine behavior change.
- Introduces semantic design tokens for canvas, sidebar, surfaces, raised surfaces, hover states, text hierarchy, borders, accent, status colors, shadows and modal materials.
- Refines Dark Mode with a deeper neutral base, quieter borders, controlled orange accent and less gamer-blue surface noise.
- Adds a separately designed Light Mode with a silver-gray canvas, white elevated surfaces, subtle borders and soft desktop-style shadows.
- Applies the Smart Nap orange identity through `#FF9500` / `#FF9F0A` style tokens instead of scattering orange across every component.
- Adds first-paint theme bootstrapping so the selected/system appearance is applied before the dashboard CSS loads.
- Adds an Appearance selector inside the existing settings/language modal using the current segmented-control language.
- Persists the theme preference through the existing `ui-settings.json` path and exposes it through the launcher state as `ThemeMode`.
- Keeps `Sistema` tied to the Windows color scheme through `prefers-color-scheme`, updating the resolved theme without restarting when the shell supports it.

Visual scope:
- Canvas, sidebar, topbar controls, core panels, cards, buttons, modal overlays, Games library surfaces, Session Summary, Optimization Center, scrollbars and Log Register surfaces now resolve through theme tokens.
- Light Mode keeps game cover cards image-led instead of turning the library into a plain white web page.
- Log Register was rethemed only by colors, borders, text, badges and scrollbars. Its normal-flow layout, container queries, no-overlap model and row heights were not changed.
- Theme transitions target `background-color`, `border-color`, `color` and `box-shadow`; no global `transition: all` was added.
- Reduced-motion users keep theme changes without extra movement.

Safety model:
- No CPU/RAM/I/O/EcoQoS behavior changed.
- No Zero Ping, ShaderBoost, CPU-Bound Assist, Live Guard, Game VRAM Priority, presets, game detection, power plan, Registry, Windows optimization, service or IPC contract changed.
- No new Windows tweak was added.
- No Log Register geometry, virtualizer, scroll behavior, event model or row layout changed.
- No installer or updater behavior changed beyond the versioned build artifact.

Validation performed:
- Launcher regression guard passed.
- Launcher responsive guard passed.
- Engine regression guard passed.
- Launcher responsive visual guard passed in 41 scenarios, including explicit Light and Dark dashboard screenshots.
- `git diff --check` passed with only existing Windows LF/CRLF normalization warnings.
- Build validation passed with `build\build-net9.ps1 -NoRootCopy`.
- Final build completed with `build\build-net9.ps1`.

Executable:
- `SmartBackgroundNap.exe`
- Version: `0.9.1`
- SHA256: `6B2E478EE92A2D7E553E0EA5860850AB4D446AE6A71232A60F3538AA2B5341D7`
- Authenticode: `NotSigned` in this free/local build. The signing hooks from 0.9.0 remain prepared for a future certificate-backed production build.
