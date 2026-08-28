export type ThemeMode = "system" | "light" | "dark";
export type WindowMaterialMode = "system" | "mica" | "acrylic" | "solid";
export type EffectiveWindowMaterial = "mica" | "acrylic" | "solid";
export type SessionMode = "Auto" | "Gaming" | "Competitive" | "Streamer" | "Work" | "Focus" | string;
export type AppPolicy = "Auto" | "Protect" | "Light" | "Balanced" | "Deep";

export type SmartNapApp = {
  id?: string;
  name?: string;
  processName?: string;
  policy?: AppPolicy;
  role?: string;
  cpu?: string;
  memory?: string;
  io?: string;
  Name?: string;
  ProcessName?: string;
  Key?: string;
  Path?: string;
  Score?: string;
  Delta?: string;
  Cpu?: string;
  Bursts?: string;
  Action?: string;
  Role?: string;
  Policy?: AppPolicy | string;
  PolicySource?: string;
  Guard?: string;
  Intent?: string;
  IntentConfidence?: number;
  UdpEndpoints?: number;
  UdpGameProtected?: boolean;
  UdpGuardActive?: boolean;
  UdpConfidence?: number;
  UdpConfidenceLabel?: string;
  UdpConfidenceReason?: string;
  UdpShieldMode?: string;
  UdpQosStatus?: string;
  GpuPercent?: number;
  GpuDedicatedMB?: number;
  GpuSharedMB?: number;
  GpuHelperPressure?: boolean;
  VramPressureActive?: boolean;
  CpuBoundAssist?: boolean;
  BehaviorConfidence?: number;
  BehaviorWakeCount?: number;
  BehaviorBias?: number;
  BehaviorTier?: string;
  BehaviorReason?: string;
  SwitchFastWake?: boolean;
  PermissionDenied?: boolean;
  RawScore?: number;
  RepresentativeScore?: number;
  RawDelta?: number;
  RawCpu?: number;
  RawBursts?: number;
  InstanceCount?: number;
  [key: string]: unknown;
};

export type SmartNapLogEvent = {
  id?: string;
  timestamp?: string;
  category?: string;
  title?: string;
  summary?: string;
  severity?: string;
};

export type SmartNapGame = {
  id?: string;
  name?: string;
  shortName?: string;
  tier?: string;
  genre?: string;
  summary?: string;
  description?: string;
  expectedGain?: string;
  running?: boolean;
  installed?: boolean;
  presetApplied?: boolean;
  presetStatus?: string;
  presetVersion?: string;
  recipeVersion?: string;
  latestRecipeVersion?: string;
  updateAvailable?: boolean;
  recipeUpdateAvailable?: boolean;
  presetUpdateAvailable?: boolean;
  detectionSource?: string;
  platform?: string;
  path?: string;
  detectedPath?: string;
  installPath?: string;
  safeOptions?: string[];
  safeOptimizations?: string[];
  experimentalOptions?: string[];
  experimentalOptimizations?: string[];
  backupFiles?: number;
  coverDataUrl?: string;
  cover?: string;
  image?: string;
  accent?: string;

  Id?: string;
  Name?: string;
  ShortName?: string;
  Tier?: string;
  Genre?: string;
  Summary?: string;
  Description?: string;
  ExpectedGain?: string;
  Running?: boolean;
  Installed?: boolean;
  PresetApplied?: boolean;
  PresetStatus?: string;
  PresetVersion?: string;
  RecipeVersion?: string;
  LatestRecipeVersion?: string;
  UpdateAvailable?: boolean;
  RecipeUpdateAvailable?: boolean;
  PresetUpdateAvailable?: boolean;
  DetectionSource?: string;
  Platform?: string;
  Status?: string;
  Path?: string;
  DetectedPath?: string;
  InstallPath?: string;
  SafeOptions?: string[];
  SafeOptimizations?: string[];
  ExperimentalOptions?: string[];
  ExperimentalOptimizations?: string[];
  BackupFiles?: number;
  CoverDataUrl?: string;
  Cover?: string;
  Image?: string;
  Accent?: string;
  [key: string]: unknown;
};

export type SystemOptimizationRecommendation = {
  Id?: string;
  Tier?: string;
  Title?: string;
  Summary?: string;
  Category?: string;
  Reason?: string;
  Compatibility?: string;
  Risk?: string;
  Impact?: string;
  Restart?: string;
  Backup?: string;
  CurrentValue?: string;
  RecommendedValue?: string;
  SafetyGate?: string;
  ActionKind?: string;
  Source?: string;
  Documentation?: string;
  SelectedByDefault?: boolean;
  CanApply?: boolean;
  RequiresAdmin?: boolean;
  RequiresRestart?: boolean;
  RequiresSignOut?: boolean;
  RequiresGameClosed?: boolean;
  BackupRequired?: boolean;
  Reversible?: boolean;
  Experimental?: boolean;
  Details?: string[];
  [key: string]: unknown;
};

export type SystemIntegrityState = {
  Available?: boolean;
  Relevant?: boolean;
  Mode?: string;
  State?: string;
  Summary?: string;
  Detail?: string;
  BackupAvailable?: boolean;
  RecommendationCount?: number;
  SafeRecommendationCount?: number;
  OptionalRecommendationCount?: number;
  ExperimentalRecommendationCount?: number;
  RestartRecommendationCount?: number;
  ApplyBlockedRecommendationCount?: number;
  Recommendations?: SystemOptimizationRecommendation[];
  Signals?: string[];
  Issues?: string[];
  [key: string]: unknown;
};

export type SmartNapState = BackendStateEnvelope & {
  AppVersion?: string;
  Version?: string;
  Creator?: string;
  Language?: string;
  ThemeMode?: ThemeMode;
  WindowMaterialMode?: WindowMaterialMode;
  EffectiveWindowMaterial?: EffectiveWindowMaterial;
  WindowMaterialSupported?: boolean;

  AutoMode?: boolean;
  AutoInstalled?: boolean;
  Startup?: boolean;
  StartupInstalled?: boolean;
  MotorPaused?: boolean;
  Busy?: boolean;
  CanStop?: boolean;
  RunState?: string;
  Title?: string;
  Detail?: string;
  LastRun?: string;
  Result?: string;
  Managed?: string;
  Reclaimed?: string;
  ReclaimedMemory?: string;
  TopApp?: string;
  Wake?: string;
  Heartbeat?: string;
  LastEventAge?: string;
  NextPass?: string;

  ProtectedApps?: number;
  AppCount?: number;
  ProcessCount?: number;
  FreeMemoryMB?: number;
  FreeRam?: string;
  AvailableMemoryText?: string;
  CurrentGame?: string;
  SessionMode?: SessionMode;
  IntentName?: string;
  IntentKind?: string;
  IntentConfidence?: number;
  PermissionDeniedCount?: number;
  MemoryPressure?: string;

  NetworkUdpGuard?: boolean;
  NetworkUdpGuardActive?: boolean;
  NetworkUdpGuardGame?: string;
  NetworkUdpGuardProcessCount?: number;
  NetworkUdpGuardProtectedCount?: number;
  NetworkUdpGuardQosStatus?: string;

  ShaderBoostEnabled?: boolean;
  ShaderBoostState?: string;
  ShaderBoostReadiness?: number;
  ShaderBoostGame?: string;
  ShaderBoostCacheState?: string;

  MemoryStabilityAvailable?: boolean;
  MemoryStabilityRelevant?: boolean;
  MemoryStabilityState?: string;
  MemoryStabilitySummary?: string;
  MemoryStabilityDetail?: string;
  MemoryStabilityMemoryLoad?: number;
  MemoryStabilityAvailablePhysicalMB?: number;
  MemoryStabilityCommitHeadroomPercent?: number;

  LowImpactRuntimeAvailable?: boolean;
  LowImpactRuntimeActive?: boolean;
  LowImpactRuntimeReason?: string;
  LowImpactRuntimeCadenceSeconds?: number;

  SessionOptimizationActive?: boolean;
  SessionOptimizationGame?: string;
  SessionOptimizationFeatureCount?: number;
  SessionOptimizationAppCount?: number;
  SessionOptimizationProcessCount?: number;
  SessionOptimizationMemoryReserveMB?: number;
  SessionOptimizationMemoryPressure?: string;
  SessionOptimizationLoadShieldActive?: boolean;
  SessionOptimizationLoadShieldReason?: string;
  SessionOptimizationCpuState?: string;
  SessionOptimizationMemoryState?: string;
  SessionOptimizationNetworkState?: string;
  SessionOptimizationShaderState?: string;
  SessionOptimizationStorageState?: string;
  SessionOptimizationBackgroundState?: string;
  SessionOptimizationAdaptiveIntensity?: string;
  SessionOptimizationAdaptiveReason?: string;

  SystemIntegrity?: SystemIntegrityState;
  SystemIntegrityAvailable?: boolean;
  SystemIntegrityRelevant?: boolean;
  SystemIntegrityMode?: string;
  SystemIntegrityState?: string;
  SystemIntegritySummary?: string;
  SystemIntegrityDetail?: string;
  SystemIntegrityBackupAvailable?: boolean;
  SystemIntegrityRecommendationCount?: number;
  SystemIntegritySafeRecommendationCount?: number;
  SystemIntegrityOptionalRecommendationCount?: number;
  SystemIntegrityExperimentalRecommendationCount?: number;
  SystemIntegrityRestartRecommendationCount?: number;
  SystemIntegrityApplyBlockedRecommendationCount?: number;
  SystemIntegrityRecommendations?: SystemOptimizationRecommendation[];
  SystemIntegritySignals?: string[];
  SystemIntegrityIssues?: string[];

  CoreServiceRunning?: boolean;
  CoreServiceHealth?: string;
  CoreServiceSummary?: string;
  EngineHealthStatus?: string;
  EngineHealthSummary?: string;

  Rows?: SmartNapApp[];
  Apps?: SmartNapApp[];
  Logs?: SmartNapLogEvent[];
  Events?: string[];
  Games?: SmartNapGame[];
  GamePresets?: SmartNapGame[];
  [key: string]: unknown;
};

export type SmartNapCommand =
  | { action: "ready" }
  | { action: "setThemeMode"; themeMode: ThemeMode }
  | { action: "setWindowMaterial"; materialMode: WindowMaterialMode }
  | { action: "setLanguage"; language: string }
  | { action: "apply" }
  | { action: "toggleMotor" }
  | { action: "toggleStartup" }
  | { action: "toggleLearning" }
  | { action: "toggleUdpGuard" }
  | { action: "restore" }
  | { action: "setSessionMode"; mode: SessionMode; energy?: string; idleEnabled?: boolean; idleMinutes?: number }
  | { action: "setAppPolicy"; id?: string; key?: string; processName?: string; path?: string; policy: AppPolicy }
  | { action: "refreshGames"; gameId?: string }
  | { action: "selectGameFolder"; gameId: string }
  | { action: "applyGamePreset"; gameId: string; selectedIds?: string[]; safeOptions?: string[]; experimentalOptions?: string[]; experimental?: boolean }
  | { action: "restoreGamePreset"; gameId: string }
  | { action: "checkUpdate" }
  | { action: "openUpdate" }
  | { action: "minimize" }
  | { action: "maximize" }
  | { action: "close" }
  | ({ action: BackendAction } & Record<string, unknown>);
import type { BackendAction, BackendStateEnvelope } from "./backendContract.generated";
