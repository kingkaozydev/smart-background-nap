# Smart Nap false-positive baseline - 0.8.2

This document preserves the current false-positive investigation baseline before
changing implementation details. It is intended for controlled comparison
between the detected build and future hardened builds.

## Product baseline

- Version: 0.8.2
- Release artifact: SmartBackgroundNap.exe
- Installed path: C:\Users\eduar\AppData\Local\Programs\SmartBackgroundNap\SmartBackgroundNap.exe
- Publish path: D:\CodexBuildData\SmartBackgroundNap\publish\net9-single\SmartBackgroundNap.exe
- Repository artifact: SmartBackgroundNap.exe
- SHA-256: 844858E69E465BFFCA5474094DCF9016CFCCEE735DE200526F1E709A6C6D8DD7
- Authenticode status: NotSigned
- Size: 7.30 MB

## Runtime resources

| File | SHA-256 | Authenticode | Size |
| --- | --- | --- | ---: |
| background-nap.ps1 | 6EE5D557091FCC646BBA0FCFD597804383E5D1F2630FD2D8D0B3D878D91EFD6E | NotSigned | 402411 |
| browser-nap.ps1 | 72DA31F736C11C84BB8B24CACD06E1A0093E8A7CC26AC41BBBEE8E58CF4FC399 | NotSigned | 17699 |
| game-session.config.json | E2295800B2541D3EBBB4B47E907F259A543D4A497053634515D5F34085D00C1F | N/A | 30579 |
| manage-background-nap.ps1 | 83116DBC82E22864931AEEB555A0AC0E866FCBAAD6A838163897A42612D75E19 | NotSigned | 6748 |
| manage-background-nap-tray.ps1 | E96B240FBE51A5EE3B4A62167B9F340A92DD11796CAE0491DFEC5FD926A53D6C | NotSigned | 7091 |
| smart-background-nap-tray.ps1 | D624953AE26DB63BB0296820D1F94DD4D8B54D02371BD15F78525C31A34E1FC2 | NotSigned | 6893 |

## Current heuristic surface

The 0.8.2 build is legitimate but has a large heuristic surface:

- Unsigned WinExe release artifact.
- .NET single-file publish with embedded runtime resources.
- Unsigned PowerShell runtime scripts extracted to the installation runtime folder.
- PowerShell execution with `-ExecutionPolicy Bypass`.
- One hardware probe path using `-EncodedCommand`.
- Scheduled task management through `schtasks.exe`.
- Service management through `sc.exe`.
- Power and storage checks through `powercfg.exe` and `fsutil.exe`.
- Legitimate process control APIs for CPU priority, memory priority, I/O priority,
  working-set trims, and EcoQoS.

## Controlled hardening matrix

| Build | Change | Expected function impact | Validation |
| --- | --- | --- | --- |
| A | Current 0.8.2 baseline | None | SHA/signature/Kaspersky/Defender |
| B | Same code plus Authenticode signing | None | Signature + AV comparison |
| C | Remove `-EncodedCommand` from hardware probe | None | Hardware profile parity |
| D | Move simple PowerShell paths to native .NET | None | Engine regression tests |
| E | Centralize command execution by typed manager | None | Safety and restore tests |
| F | Installer/API-based service and task management | None | Install/update/uninstall tests |
| G | Final hardened release package | None | AV validation + full regression |

## Immediate next steps

1. Capture the exact Kaspersky detection name and the exact file path removed.
2. Submit the 0.8.2 artifact to Kaspersky OpenTIP.
3. Remove `-EncodedCommand` without changing hardware data semantics.
4. Prepare signing hooks for EXE, scripts, helper artifacts, and installer.
5. Rebuild and compare Kaspersky/Defender behavior against this baseline.
