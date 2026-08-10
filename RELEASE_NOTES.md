Smart Nap 0.9.0 Session Orchestrator and Hardening Update

Highlights:
- Introduces the first coordinated session layer for Smart Nap: active games now surface as an optimized session instead of a pile of independent module cards.
- Estado do motor can show the detected game, protected app count, coordinated resource count, CPU state, RAM reserve, Zero Ping state, ShaderBoost/cache state and I/O state in one compact strip.
- The new session detail modal explains how CPU, memory, network, shaders, I/O and background containment are being coordinated, using the existing premium modal stack.
- Performance Reserve is now visible as a session margin derived from the user's real physical RAM. It is informational in this release and does not reserve memory or change pagefile behavior.
- Load Shield is surfaced only when existing shader/loading or I/O signals justify it. No fake progress bars, no permanent card, no extra polling loop.
- Adaptive Aggression is clearer in the app manager: Auto remains the selected control, but the UI can show the current automatic tier, such as `Forte agora`, with the reason behind the decision.
- The Memory Stability Guard remains diagnostic/shadow. This release does not add new permanent Windows tweaks, process-affinity locks, Registry changes, pagefile changes, or aggressive working-set trimming.
- The hardware profile probe no longer uses PowerShell `-EncodedCommand`; CPU, RAM modules, GPU and OS are collected through native .NET WMI queries.
- The build pipeline now supports optional Authenticode signing and emits a release manifest with SHA-256 and signature metadata for the final artifact.

Session experience:
- Normal use stays quiet: no optimized-session strip appears when no real game context is detected.
- During a game, the dashboard can summarize the session as one coordinated system.
- When memory pressure or loading protection becomes relevant, the dashboard shows a short contextual notice and the details stay one click away.
- The session modal is read-only for now, so it cannot accidentally alter the engine or override existing user choices.

False-positive hardening:
- Removed the most suspicious hardware-collection path: `powershell.exe -ExecutionPolicy Bypass -EncodedCommand`.
- Added `System.Management` to support native WMI hardware queries without changing the displayed hardware semantics.
- Added `build\sign-release-artifacts.ps1` for future production signing with timestamp and verification.
- Added `build\new-release-manifest.ps1` so release artifacts can be audited by hash and Authenticode status.
- Preserved the 0.8.2 false-positive baseline and the staged anti-false-positive hardening plan under `docs\security`.
- No antivirus exclusions, Defender/Kaspersky bypass, hidden process behavior, packing, obfuscation, or feature removal was added.

Runtime safety model:
- No driver changes.
- No DNS, IP, Winsock, adapter, or firewall rewrites.
- No global Windows memory tweak.
- No pagefile or Registry changes for the new session layer.
- No process kill.
- No new CPU affinity path.
- No optimistic UI state for critical controls.
- Existing CPU/RAM/I/O/EcoQoS/Zero Ping/ShaderBoost behavior is preserved.

Validation performed:
- Engine regression guard passed.
- Launcher regression guard passed.
- Launcher responsive guard passed.
- Launcher responsive visual guard passed in 39 scenarios.
- `git diff --check` passed with only Windows LF/CRLF normalization warnings.
- Build validation passed with `build\build-net9.ps1 -NoRootCopy`.
- Final build completed with `build\build-net9.ps1`.
- Installed build verified in `%LOCALAPPDATA%\Programs\SmartBackgroundNap`.
- Core Service verified running as `SmartSNAPCoreService` with health `Healthy`.
- Session Agent repaired and verified as `0.9.0`, enabled and observing.
- Kaspersky OpenTIP for the hardened candidate hash was previously checked by the user and reported `Not categorized` with no detection names.

Executable:
- `SmartBackgroundNap.exe`
- SHA256: `CBE9B50C0E677D40C60B6455D4BC0D65FBB4F97F9EC422CB58B12F22F14DE2BE`
- Authenticode: `NotSigned` in this free/local build. Signing hooks are now prepared for a future certificate-backed production build.
