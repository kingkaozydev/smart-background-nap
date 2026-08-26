using System;
using System.Collections.Generic;
using System.Globalization;
using System.Runtime.InteropServices;

internal static partial class SmartBackgroundNap
{
    private static string uiWindowMaterialMode = "system";
    private static volatile string appliedWindowMaterial = "solid";
    private static volatile bool appliedWindowMaterialSupported;

    private static string NormalizeUiWindowMaterialMode(string value)
    {
        if (String.IsNullOrWhiteSpace(value)) { return "system"; }
        string mode = value.Trim().ToLowerInvariant();
        if (String.Equals(mode, "mica", StringComparison.OrdinalIgnoreCase)) { return "mica"; }
        if (String.Equals(mode, "acrylic", StringComparison.OrdinalIgnoreCase) ||
            String.Equals(mode, "acrilico", StringComparison.OrdinalIgnoreCase) ||
            String.Equals(mode, "acrílico", StringComparison.OrdinalIgnoreCase))
        {
            return "acrylic";
        }
        if (String.Equals(mode, "solid", StringComparison.OrdinalIgnoreCase) ||
            String.Equals(mode, "solido", StringComparison.OrdinalIgnoreCase) ||
            String.Equals(mode, "sólido", StringComparison.OrdinalIgnoreCase))
        {
            return "solid";
        }
        return "system";
    }

    private static string LoadUiWindowMaterialMode()
    {
        return NormalizeUiWindowMaterialMode(GetUiSettingString("WindowMaterialMode"));
    }

    private static void SaveUiWindowMaterialMode(string materialMode)
    {
        string normalized = NormalizeUiWindowMaterialMode(materialMode);
        uiWindowMaterialMode = normalized;
        IDictionary<string, object> settings = LoadUiSettings();
        settings["WindowMaterialMode"] = normalized;
        settings["WindowMaterialModeChangedAt"] = DateTime.UtcNow.ToString("o", CultureInfo.InvariantCulture);
        SaveUiSettings(settings);
    }

    private static string ResolveEffectiveWindowMaterial(string materialMode)
    {
        return appliedWindowMaterial;
    }

    private static bool IsAppliedWindowMaterialSupported()
    {
        return appliedWindowMaterialSupported;
    }

    private static void RecordAppliedWindowMaterial(WindowMaterialController.MaterialApplyResult result)
    {
        appliedWindowMaterial = String.IsNullOrWhiteSpace(result.EffectiveMaterial) ? "solid" : result.EffectiveMaterial;
        appliedWindowMaterialSupported = result.MaterialsAvailable;
    }

    private static class WindowMaterialController
    {
        private const int DwmWindowCornerPreference = 33;
        private const int DwmWindowCornerRound = 2;
        private const int DwmSystemBackdropType = 38;
        private const int DwmMicaEffectLegacy = 1029;
        private const int DwmBackdropNone = 1;
        private const int DwmBackdropMica = 2;
        private const int DwmBackdropAcrylic = 3;
        private const int WindowCompositionAttributeAccentPolicy = 19;
        private const int AccentDisabled = 0;
        private const int AccentEnableBlurBehind = 3;
        private const int AccentEnableAcrylicBlurBehind = 4;

        private static readonly int windowsBuild = ReadWindowsBuild();

        public static bool IsSupported
        {
            get { return CanUseTransparentMaterials(); }
        }

        public static string ResolveEffective(string materialMode)
        {
            return ResolveEffectiveForEnvironment(materialMode, windowsBuild, IsSupported);
        }

        public static string ResolveEffectiveForEnvironment(string materialMode, int buildNumber, bool materialsAvailable)
        {
            string normalized = NormalizeUiWindowMaterialMode(materialMode);
            if (buildNumber < 17763 ||
                !materialsAvailable ||
                String.Equals(normalized, "solid", StringComparison.OrdinalIgnoreCase))
            {
                return "solid";
            }

            if (buildNumber >= 22000)
            {
                if (String.Equals(normalized, "acrylic", StringComparison.OrdinalIgnoreCase)) { return "acrylic"; }
                return "mica";
            }

            return "acrylic";
        }

        public static MaterialApplyResult Apply(IntPtr hwnd, string themeMode, string materialMode, bool transient)
        {
            bool materialsAvailable = CanUseTransparentMaterials();
            if (hwnd == IntPtr.Zero) { return MaterialApplyResult.Solid(false); }

            TryDwmSetWindowAttribute(hwnd, DwmWindowCornerPreference, DwmWindowCornerRound);
            string effective = transient ? (materialsAvailable ? "acrylic" : "solid") : ResolveEffective(materialMode);
            bool light = String.Equals(ResolveWindowThemeMode(themeMode), "light", StringComparison.OrdinalIgnoreCase);

            DisableLegacyMica(hwnd);
            DisableLegacyAccent(hwnd);

            if (!materialsAvailable || String.Equals(effective, "solid", StringComparison.OrdinalIgnoreCase))
            {
                DisableSystemBackdrop(hwnd);
                ExtendClientFrame(hwnd, false);
                return MaterialApplyResult.Solid(materialsAvailable);
            }

            if (windowsBuild >= 22621)
            {
                int backdrop = String.Equals(effective, "mica", StringComparison.OrdinalIgnoreCase)
                    ? DwmBackdropMica
                    : String.Equals(effective, "acrylic", StringComparison.OrdinalIgnoreCase)
                        ? DwmBackdropAcrylic
                        : DwmBackdropNone;
                if (TrySetDwmAttribute(hwnd, DwmSystemBackdropType, backdrop) && ExtendClientFrame(hwnd, true))
                {
                    return new MaterialApplyResult(effective, true);
                }
                DisableSystemBackdrop(hwnd);
                ExtendClientFrame(hwnd, false);
                return MaterialApplyResult.Solid(false);
            }

            DisableSystemBackdrop(hwnd);
            if (String.Equals(effective, "mica", StringComparison.OrdinalIgnoreCase) && windowsBuild >= 22000)
            {
                if (TrySetDwmAttribute(hwnd, DwmMicaEffectLegacy, 1) && ExtendClientFrame(hwnd, true))
                {
                    return new MaterialApplyResult("mica", true);
                }
                DisableLegacyMica(hwnd);
                if (ApplyLegacyAcrylic(hwnd, light) && ExtendClientFrame(hwnd, true))
                {
                    return new MaterialApplyResult("acrylic", true);
                }
                DisableLegacyAccent(hwnd);
                ExtendClientFrame(hwnd, false);
                return MaterialApplyResult.Solid(false);
            }

            if (String.Equals(effective, "acrylic", StringComparison.OrdinalIgnoreCase))
            {
                if (ApplyLegacyAcrylic(hwnd, light) && ExtendClientFrame(hwnd, true))
                {
                    return new MaterialApplyResult("acrylic", true);
                }
                DisableLegacyAccent(hwnd);
                ExtendClientFrame(hwnd, false);
                return MaterialApplyResult.Solid(false);
            }

            ExtendClientFrame(hwnd, false);
            return MaterialApplyResult.Solid(materialsAvailable);
        }

        private static bool CanUseTransparentMaterials()
        {
            if (windowsBuild < 17763) { return false; }
            try
            {
                if (System.Windows.Forms.SystemInformation.TerminalServerSession) { return false; }
                if (System.Windows.SystemParameters.HighContrast) { return false; }
                bool compositionEnabled;
                if (DwmIsCompositionEnabled(out compositionEnabled) != 0 || !compositionEnabled) { return false; }
                return true;
            }
            catch
            {
                return false;
            }
        }

        private static void DisableSystemBackdrop(IntPtr hwnd)
        {
            if (windowsBuild >= 22621) { TrySetDwmAttribute(hwnd, DwmSystemBackdropType, DwmBackdropNone); }
        }

        private static bool TrySetDwmAttribute(IntPtr hwnd, int attribute, int value)
        {
            try
            {
                return DwmSetWindowAttribute(hwnd, attribute, ref value, Marshal.SizeOf(typeof(int))) == 0;
            }
            catch
            {
                return false;
            }
        }

        private static void DisableLegacyMica(IntPtr hwnd)
        {
            if (windowsBuild >= 22000 && windowsBuild < 22621)
            {
                TrySetDwmAttribute(hwnd, DwmMicaEffectLegacy, 0);
            }
        }

        private static bool ApplyLegacyAcrylic(IntPtr hwnd, bool light)
        {
            AccentPolicy policy = new AccentPolicy();
            policy.AccentState = windowsBuild >= 17763 ? AccentEnableAcrylicBlurBehind : AccentEnableBlurBehind;
            policy.AccentFlags = 2;
            policy.GradientColor = light ? unchecked((int)0xCCF8F7F7) : unchecked((int)0xD0232020);
            return SetAccentPolicy(hwnd, policy);
        }

        private static void DisableLegacyAccent(IntPtr hwnd)
        {
            AccentPolicy policy = new AccentPolicy();
            policy.AccentState = AccentDisabled;
            SetAccentPolicy(hwnd, policy);
        }

        private static bool SetAccentPolicy(IntPtr hwnd, AccentPolicy policy)
        {
            IntPtr data = IntPtr.Zero;
            try
            {
                int size = Marshal.SizeOf(typeof(AccentPolicy));
                data = Marshal.AllocHGlobal(size);
                Marshal.StructureToPtr(policy, data, false);
                WindowCompositionAttributeData attribute = new WindowCompositionAttributeData();
                attribute.Attribute = WindowCompositionAttributeAccentPolicy;
                attribute.Data = data;
                attribute.SizeOfData = size;
                return SetWindowCompositionAttribute(hwnd, ref attribute) != 0;
            }
            catch
            {
                return false;
            }
            finally
            {
                if (data != IntPtr.Zero) { Marshal.FreeHGlobal(data); }
            }
        }

        private static bool ExtendClientFrame(IntPtr hwnd, bool fullClient)
        {
            try
            {
                Margins margins = new Margins();
                if (fullClient)
                {
                    margins.Left = -1;
                    margins.Right = -1;
                    margins.Top = -1;
                    margins.Bottom = -1;
                }
                return DwmExtendFrameIntoClientArea(hwnd, ref margins) == 0;
            }
            catch
            {
                return false;
            }
        }

        private static int ReadWindowsBuild()
        {
            try
            {
                OsVersionInfo version = new OsVersionInfo();
                version.Size = Marshal.SizeOf(typeof(OsVersionInfo));
                if (RtlGetVersion(ref version) == 0) { return version.BuildNumber; }
            }
            catch
            {
            }
            return Environment.OSVersion.Version.Build;
        }

        [StructLayout(LayoutKind.Sequential)]
        private struct Margins
        {
            public int Left;
            public int Right;
            public int Top;
            public int Bottom;
        }

        [StructLayout(LayoutKind.Sequential)]
        private struct AccentPolicy
        {
            public int AccentState;
            public int AccentFlags;
            public int GradientColor;
            public int AnimationId;
        }

        [StructLayout(LayoutKind.Sequential)]
        private struct WindowCompositionAttributeData
        {
            public int Attribute;
            public IntPtr Data;
            public int SizeOfData;
        }

        [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
        private struct OsVersionInfo
        {
            public int Size;
            public int MajorVersion;
            public int MinorVersion;
            public int BuildNumber;
            public int PlatformId;
            [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 128)]
            public string ServicePack;
        }

        public struct MaterialApplyResult
        {
            public MaterialApplyResult(string effectiveMaterial, bool materialsAvailable)
            {
                EffectiveMaterial = effectiveMaterial;
                MaterialsAvailable = materialsAvailable;
            }

            public string EffectiveMaterial { get; private set; }
            public bool MaterialsAvailable { get; private set; }

            public static MaterialApplyResult Solid(bool materialsAvailable)
            {
                return new MaterialApplyResult("solid", materialsAvailable);
            }
        }

        [DllImport("dwmapi.dll")]
        private static extern int DwmExtendFrameIntoClientArea(IntPtr hwnd, ref Margins margins);

        [DllImport("dwmapi.dll")]
        private static extern int DwmIsCompositionEnabled([MarshalAs(UnmanagedType.Bool)] out bool enabled);

        [DllImport("user32.dll")]
        private static extern int SetWindowCompositionAttribute(IntPtr hwnd, ref WindowCompositionAttributeData data);

        [DllImport("ntdll.dll", CharSet = CharSet.Unicode)]
        private static extern int RtlGetVersion(ref OsVersionInfo version);
    }
}
