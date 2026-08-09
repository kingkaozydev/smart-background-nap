Smart Nap 0.8.2 Performance and Games Library Hotfix

Highlights:
- Preserves the 0.8.1 visual/UI improvements while restoring a more conservative runtime posture for heavy foreground games.
- Game VRAM Priority now only acts on unrelated browser/launcher helpers with real GPU or VRAM usage.
- Preventive VRAM priority no longer applies CPU affinity and no longer escalates to Deep priority/memory/I/O before real VRAM pressure exists.
- Active game roots stay protected so game helpers are not softened as if they were ordinary surrounding apps.
- Real VRAM Pressure Guard remains available as the stronger reactive path when pressure is elevated, busy, or critical.
- Games library preset application now stays inside the guided modal and shows a clear loading state while the backend confirms the operation.
- The game-mode and energy confirmation prompts now use the modal stack layer, so they appear above the preset popup instead of being hidden behind it.
- EA SPORTS FC 26 presets now apply through a guarded real-file recipe against the user's detected `fcsetup.ini` path, with backup validation and existing-key-only writes.

Games library fixes:
- Added the in-modal "Aplicando otimizações" and restore states so the launcher no longer looks idle while a preset is being applied.
- Kept modal controls locked during apply/restore to avoid duplicate commands while preserving the current design language.
- Fixed stacked modal layering for `gamePresetOverlay`, `gameModeOverlay`, and `energyOverlay` through `--modal-layer` instead of conflicting fixed z-index values.
- Added guards so prompt layering, pending UI, and backend-confirmed state reconciliation stay covered by launcher regression tests.

EA SPORTS FC 26 preset path:
- Detects the current LocalAppData settings location, including `%LOCALAPPDATA%\EA SPORTS FC 26\fcsetup.ini`.
- Backs up supported EAFC settings candidates before writing.
- Updates only existing supported keys; missing keys are skipped instead of being created blindly.
- Uses the detected refresh rate when applying frame-cap related settings.
- Keeps the user in control: changes are applied only after the preset confirmation flow.

Runtime safety model:
- No driver changes.
- No GPU clock, voltage, BIOS, or control-panel tuning.
- No global Windows VRAM tweak.
- No game-process affinity lock.
- No DNS, IP, Winsock, adapter, or firewall rewrites.
- No app killing.
- No automatic preset application without user confirmation.

Validation performed:
- Engine regression guard passed.
- Launcher regression guard passed.
- Launcher responsive guard passed.
- `git diff --check` passed with only existing LF/CRLF normalization warnings.
- Build completed successfully with `build\build-net9.ps1`.
- Installed build hash was verified after install.
- Core Service verified running as `SmartSNAPCoreService` with Automatic start.

Executable:
- `SmartBackgroundNap.exe`
- SHA256: `844858E69E465BFFCA5474094DCF9016CFCCEE735DE200526F1E709A6C6D8DD7`