# Smart Nap React/Vite Frontend

This is the official Smart Nap frontend track. The current .NET 9 core, Windows Service, Win32 APIs, named pipes, runtime scripts, process policies, Zero Ping, ShaderBoost, memory, I/O, EcoQoS, game presets, backup, restore, updater, and diagnostics remain in the backend.

## Production UI

The production WebView2 shell loads the complete Vite output from:

```text
build/frontend/
```

`SmartBackgroundNap.csproj` embeds every generated asset under one manifest namespace:

```text
SmartBackgroundNap.UI/
```

At runtime, WebView2 navigates to the stable local origin:

```text
https://app.smartnap.local/index.html
```

The launcher serves those embedded resources through `WebResourceRequested`. No HTTP server, runtime download, temporary extraction or giant `NavigateToString` document is involved. The old `src/launcher/dashboard.html` is not embedded and is not a fallback. If the Vite package is absent, the launcher shows a build-integrity error screen.

## Build Contract

Build and validate the frontend package before publishing the launcher:

```text
npm run frontend:package
```

The official .NET publish script runs this step automatically unless `-SkipFrontendBuild` is passed:

```text
build/build-net9.ps1
```

The generated HTML, CSS and JavaScript remain separate Vite assets during development and are embedded into the final `.NET` assembly during publish.

## Architecture

```text
.NET 9 core
-> WebView2 shell
-> React + TypeScript + Vite frontend
```

The frontend presents state and sends typed commands only. It must not execute PowerShell, Win32 calls, registry operations, process priority changes, or service management directly.

Allowed direction:

```text
backend state -> React render
React command -> backend action
```

Not allowed:

```text
React -> shell string -> PowerShell
React -> Win32
React -> registry
React -> service control
```

## Design System

The Smart Nap Design System lives under:

```text
src/frontend/src/design-system
```

Foundation:

```text
Colors
Typography
Spacing
Radius
Elevation
Motion
Themes
```

Core components:

```text
Button
IconButton
Surface
StatusBadge
SegmentedControl
Modal
Popover
Metric
```

Product components:

```text
EngineStatus
MotorActivity
SessionSummary
LiveManager
GameLibrary
OptimizationCenter
ActivityPage
SystemPage
SettingsPage
ThemeGallery
```

Use design tokens first:

```text
--color-canvas
--color-surface
--color-surface-secondary
--text-primary
--text-secondary
--text-meta
--accent-primary
--success
--warning
--danger
--info
--space-*
--radius-*
--motion-*
```

Do not duplicate hardcoded colors across components. Do not create card-inside-card layouts by default. Prefer surfaces, rows, groups, dividers, and metrics. Do not add continuous animation.

## Product Direction

The React UI should move Smart Nap from dashboard blocks toward an application language:

```text
section
row
divider
group
surface
```

Cards remain for meaningful units only. Technical detail should be available by expansion, not dominant by default.

Visual direction:

```text
Apple discipline: surfaces, hierarchy, typography, restraint.
Spotify personality: contextual game color, session presence, subtle motion.
Smart Nap identity: performance, telemetry, games, precise control.
```

No copied brand language. The result must feel like Smart Nap.

## WebView2 Bridge Contract

The backend publishes state through:

```text
window.chrome.webview message event
window.smartNapUpdate(state)
```

React sends typed commands through:

```ts
window.chrome.webview.postMessage(command)
```

Command execution stays in the .NET core.

## Guards

Run:

```text
npm run frontend:guard
npm run frontend:typecheck
npm run frontend:package
```

The frontend guard checks:

```text
React foundation files
WebView2 bridge
production React embed contract
feature flags
typed command usage
theme tokens
contrast guard
Log Register stability rules
no backend/system calls from React
```

The contrast guard is:

```text
tests/frontend-theme-contrast.mjs
```

If it fails, fix tokens or component semantic color usage. Do not silence it by lowering contrast requirements for active controls.

## Release Safety

Before shipping a launcher build:

```text
npm run frontend:guard
npm run frontend:typecheck
npm run frontend:package
build/build-net9.ps1
```

Do not publish, install, or upload from this migration track until contract parity and the production visual matrix pass without the legacy dashboard.
