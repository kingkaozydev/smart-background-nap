# Smart Nap anti-false-positive hardening plan

The goal is to keep every Smart Nap capability intact while making the build,
installation, service, updater, and runtime behavior look like conventional
signed Windows software.

## Non-goals

- Do not add antivirus exclusions.
- Do not disable Defender, Kaspersky, firewall, AMSI, or real-time protection.
- Do not hide processes, services, tasks, scripts, or files.
- Do not pack, obfuscate, encrypt, or rename code to evade detection.
- Do not remove optimization features just to reduce detection risk.

## Preserved capabilities

- Smart Nap Engine and SmartSNAPCoreService.
- CPU priority, memory priority, I/O priority, EcoQoS, and restore.
- Fast foreground return.
- Zero Ping, ShaderBoost, CPU-Bound Assist, Live Guard.
- Game, Competitive, Live, Work, Focus, and related modes.
- Power profile management.
- Startup/session agent/scheduling.
- Hardware collection.
- Game library, presets, backups, history, and restore.
- Windows optimization recommendations and diagnostics.
- Updater and repair paths.

## Phase 1 - current false positive

1. Capture the exact Kaspersky detection name and the exact file path removed.
2. Preserve 0.8.2 baseline hashes and signature status.
3. Submit the 0.8.2 artifact to Kaspersky OpenTIP.
4. Remove PowerShell `-EncodedCommand` from hardware collection.
5. Build and compare functional output.
6. Configure Authenticode signing for production artifacts.
7. Sign and timestamp release artifacts.
8. Submit the corrected release candidate to Kaspersky OpenTIP.

## Phase 2 - reduce heuristic surface

1. Audit every `-ExecutionPolicy Bypass` call and remove it where scripts are
   replaced by native .NET or signed production scripts.
2. Move simple PowerShell paths into native operation layers.
3. Introduce typed managers:
   - `PowerPolicyManager`
   - `StoragePolicyManager`
   - `RegistryPolicyManager`
   - `ServicePolicyManager`
   - `TaskSchedulerPolicyManager`
4. Keep `powercfg.exe` and `fsutil.exe` only behind allowlisted typed calls.
5. Migrate service/task creation from command-line tools to installer or
   documented Windows APIs where practical.
6. Keep scripts only when they are signed, hash-checked, and versioned.

## Phase 3 - product hardening

1. Require signed updater payloads.
2. Validate update hash, version, and publisher before execution.
3. Add release manifest validation.
4. Add self-integrity checks at startup.
5. Add repair mode for missing/quarantined files.
6. Generate SBOM per release.
7. Review service privileges and avoid long-lived debug privileges.
8. Keep IPC command-based and typed; never accept arbitrary shell commands.

## Signing environment

`build\build-net9.ps1` supports signing only when explicitly requested:

```powershell
$env:SMART_NAP_SIGN_ARTIFACTS = "1"
$env:SMART_NAP_SIGNTOOL = "C:\Path\To\signtool.exe"
$env:SMART_NAP_SIGN_CERT_THUMBPRINT = "<certificate thumbprint>"
$env:SMART_NAP_TIMESTAMP_URL = "http://timestamp.digicert.com"
.\build\build-net9.ps1
```

Alternative PFX-based signing:

```powershell
$env:SMART_NAP_SIGN_ARTIFACTS = "1"
$env:SMART_NAP_SIGN_CERT_PATH = "C:\Secure\SmartNap.pfx"
$env:SMART_NAP_SIGN_CERT_PASSWORD = "<secret>"
.\build\build-net9.ps1
```

Production releases must fail if signing was requested but signing or
verification fails.

## Release evidence

Every release candidate should include:

- Release manifest JSON.
- SHA-256 of every executable/script/installer.
- Authenticode status and publisher.
- Build command and validation command outputs.
- Kaspersky OpenTIP result.
- Defender result.
- Regression test result.
