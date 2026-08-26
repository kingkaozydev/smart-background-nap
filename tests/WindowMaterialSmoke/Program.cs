using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Imaging;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Runtime.Loader;
using System.Text.Json;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Interop;
using System.Windows.Threading;

internal static class Program
{
    private const int DwmWindowCornerPreference = 33;
    private const int DwmSystemBackdropType = 38;

    private static readonly JsonSerializerOptions JsonOptions = new JsonSerializerOptions
    {
        WriteIndented = true,
    };

    [STAThread]
    private static int Main(string[] args)
    {
        if (args.Length != 3)
        {
            Console.Error.WriteLine("Usage: SmartNapWindowMaterialSmoke <SmartBackgroundNap.dll> <output-directory> <result.json>");
            return 64;
        }

        string assemblyPath = Path.GetFullPath(args[0]);
        string outputDirectory = Path.GetFullPath(args[1]);
        string resultPath = Path.GetFullPath(args[2]);
        MaterialSmokeResult result = new MaterialSmokeResult
        {
            AssemblyPath = assemblyPath,
            OutputDirectory = outputDirectory,
            ResultPath = resultPath,
        };

        try
        {
            if (!File.Exists(assemblyPath))
            {
                throw new FileNotFoundException("SmartBackgroundNap.dll was not found.", assemblyPath);
            }

            Directory.CreateDirectory(outputDirectory);
            Directory.CreateDirectory(Path.GetDirectoryName(resultPath) ?? ".");
            Assembly smartNapAssembly = LoadSmartNapAssembly(assemblyPath);
            Type smartNapType = smartNapAssembly.GetType("SmartBackgroundNap", true);
            Type controllerType = smartNapAssembly.GetType("SmartBackgroundNap+WindowMaterialController", true);
            MethodInfo resolveForEnvironment = RequireMethod(controllerType, "ResolveEffectiveForEnvironment");
            MethodInfo applyMaterial = RequireMethod(controllerType, "Apply");
            MethodInfo applyFrame = smartNapType.GetMethod(
                "ApplyThemeWindowFrame",
                BindingFlags.Static | BindingFlags.NonPublic,
                null,
                new[] { typeof(IntPtr), typeof(string), typeof(bool) },
                null) ?? throw new MissingMethodException(smartNapType.FullName, "ApplyThemeWindowFrame(IntPtr,string,bool)");
            FieldInfo requestedMode = RequireField(smartNapType, "uiWindowMaterialMode");
            FieldInfo effectiveMode = RequireField(smartNapType, "appliedWindowMaterial");
            FieldInfo materialSupported = RequireField(smartNapType, "appliedWindowMaterialSupported");
            FieldInfo windowsBuild = RequireField(controllerType, "windowsBuild");
            PropertyInfo isSupported = controllerType.GetProperty("IsSupported", BindingFlags.Static | BindingFlags.Public | BindingFlags.NonPublic)
                ?? throw new MissingMemberException(controllerType.FullName, "IsSupported");

            result.WindowsBuild = Convert.ToInt32(windowsBuild.GetValue(null), CultureInfo.InvariantCulture);
            result.MaterialsAvailable = Convert.ToBoolean(isSupported.GetValue(null), CultureInfo.InvariantCulture);
            RunDecisionMatrix(resolveForEnvironment, result);
            RunInvalidHandleFallback(applyMaterial, result);

            Application application = Application.Current ?? new Application();
            application.ShutdownMode = ShutdownMode.OnExplicitShutdown;
            Window backdrop = CreateBackdropWindow();
            backdrop.Show();
            WaitForUi(TimeSpan.FromMilliseconds(220));

            try
            {
                foreach (string mode in new[] { "mica", "acrylic", "solid" })
                {
                    result.NativeModes.Add(RunNativeMode(
                        mode,
                        outputDirectory,
                        result.WindowsBuild,
                        result.MaterialsAvailable,
                        backdrop,
                        requestedMode,
                        effectiveMode,
                        materialSupported,
                        applyFrame));
                }
            }
            finally
            {
                try { backdrop.Close(); } catch { }
                application.Shutdown();
            }

            result.ExitCode = result.Passed ? 0 : 2;
            WriteResult(resultPath, result);
            Console.WriteLine(JsonSerializer.Serialize(result, JsonOptions));
            return result.ExitCode;
        }
        catch (Exception exception)
        {
            result.Error = exception.ToString();
            result.ExitCode = 1;
            WriteResult(resultPath, result);
            Console.Error.WriteLine(JsonSerializer.Serialize(result, JsonOptions));
            return 1;
        }
    }

    private static Assembly LoadSmartNapAssembly(string assemblyPath)
    {
        string assemblyDirectory = Path.GetDirectoryName(assemblyPath) ?? ".";
        AssemblyLoadContext.Default.Resolving += delegate(AssemblyLoadContext context, AssemblyName name)
        {
            string dependencyPath = Path.Combine(assemblyDirectory, name.Name + ".dll");
            return File.Exists(dependencyPath) ? context.LoadFromAssemblyPath(dependencyPath) : null;
        };
        return AssemblyLoadContext.Default.LoadFromAssemblyPath(assemblyPath);
    }

    private static MethodInfo RequireMethod(Type type, string name)
    {
        return type.GetMethod(name, BindingFlags.Static | BindingFlags.Public | BindingFlags.NonPublic)
            ?? throw new MissingMethodException(type.FullName, name);
    }

    private static FieldInfo RequireField(Type type, string name)
    {
        return type.GetField(name, BindingFlags.Static | BindingFlags.Public | BindingFlags.NonPublic)
            ?? throw new MissingFieldException(type.FullName, name);
    }

    private static void RunDecisionMatrix(MethodInfo resolver, MaterialSmokeResult result)
    {
        AddDecision(resolver, result, "system", 26300, true, "mica");
        AddDecision(resolver, result, "mica", 22621, true, "mica");
        AddDecision(resolver, result, "acrylic", 22621, true, "acrylic");
        AddDecision(resolver, result, "solid", 22621, true, "solid");
        AddDecision(resolver, result, "system", 19045, true, "acrylic");
        AddDecision(resolver, result, "mica", 19045, true, "acrylic");
        AddDecision(resolver, result, "acrylic", 19045, true, "acrylic");
        AddDecision(resolver, result, "system", 17762, true, "solid");
        AddDecision(resolver, result, "system", 19045, false, "solid");
        AddDecision(resolver, result, "mica", 22621, false, "solid");
        AddDecision(resolver, result, "acrylic", 22621, false, "solid");
        AddDecision(resolver, result, "unknown", 22621, true, "mica");
    }

    private static void AddDecision(
        MethodInfo resolver,
        MaterialSmokeResult result,
        string requested,
        int build,
        bool available,
        string expected)
    {
        string actual = Convert.ToString(
            resolver.Invoke(null, new object[] { requested, build, available }),
            CultureInfo.InvariantCulture) ?? "";
        result.DecisionMatrix.Add(new MaterialDecision
        {
            Requested = requested,
            WindowsBuild = build,
            MaterialsAvailable = available,
            Expected = expected,
            Actual = actual,
            Passed = String.Equals(expected, actual, StringComparison.OrdinalIgnoreCase),
        });
    }

    private static void RunInvalidHandleFallback(MethodInfo applyMaterial, MaterialSmokeResult result)
    {
        object fallback = applyMaterial.Invoke(null, new object[] { IntPtr.Zero, "dark", "mica", false });
        Type fallbackType = fallback.GetType();
        string effective = Convert.ToString(
            fallbackType.GetProperty("EffectiveMaterial")?.GetValue(fallback),
            CultureInfo.InvariantCulture) ?? "";
        bool available = Convert.ToBoolean(
            fallbackType.GetProperty("MaterialsAvailable")?.GetValue(fallback),
            CultureInfo.InvariantCulture);
        result.InvalidHandleFallback = new InvalidHandleResult
        {
            EffectiveMaterial = effective,
            MaterialsAvailable = available,
            Passed = String.Equals(effective, "solid", StringComparison.OrdinalIgnoreCase) && !available,
        };
    }

    private static NativeMaterialResult RunNativeMode(
        string mode,
        string outputDirectory,
        int windowsBuild,
        bool materialsAvailable,
        Window backdrop,
        FieldInfo requestedMode,
        FieldInfo effectiveMode,
        FieldInfo materialSupported,
        MethodInfo applyFrame)
    {
        requestedMode.SetValue(null, mode);
        Window window = CreateMaterialWindow(mode, backdrop);
        IntPtr hwnd = IntPtr.Zero;
        window.SourceInitialized += delegate
        {
            hwnd = new WindowInteropHelper(window).Handle;
            applyFrame.Invoke(null, new object[] { hwnd, "dark", false });
        };

        string screenshotPath = Path.Combine(outputDirectory, "material-" + mode + ".png");
        try
        {
            window.Show();
            window.Activate();
            WaitForUi(TimeSpan.FromMilliseconds(520));
            if (hwnd == IntPtr.Zero) { hwnd = new WindowInteropHelper(window).Handle; }

            NativeMaterialResult native = new NativeMaterialResult
            {
                Requested = mode,
                Effective = Convert.ToString(effectiveMode.GetValue(null), CultureInfo.InvariantCulture) ?? "",
                MaterialsAvailable = Convert.ToBoolean(materialSupported.GetValue(null), CultureInfo.InvariantCulture),
                SystemBackdropType = ReadDwmInt(hwnd, DwmSystemBackdropType),
                CornerPreference = ReadDwmInt(hwnd, DwmWindowCornerPreference),
                ScreenshotPath = screenshotPath,
            };
            CaptureWindow(hwnd, screenshotPath, native);
            native.ExpectedEffective = ExpectedEffective(mode, windowsBuild, materialsAvailable);
            native.ExpectedBackdropType = ExpectedBackdrop(mode, windowsBuild, materialsAvailable);
            native.Passed =
                String.Equals(native.Effective, native.ExpectedEffective, StringComparison.OrdinalIgnoreCase) &&
                native.MaterialsAvailable == materialsAvailable &&
                (!native.ExpectedBackdropType.HasValue || native.SystemBackdropType == native.ExpectedBackdropType) &&
                (windowsBuild < 22000 || native.CornerPreference == 2) &&
                native.CaptureWidth >= 400 &&
                native.CaptureHeight >= 220 &&
                native.ScreenshotBytes > 1024;
            return native;
        }
        finally
        {
            try { window.Close(); } catch { }
            WaitForUi(TimeSpan.FromMilliseconds(80));
        }
    }

    private static string ExpectedEffective(string mode, int build, bool available)
    {
        if (!available || build < 17763 || String.Equals(mode, "solid", StringComparison.OrdinalIgnoreCase))
        {
            return "solid";
        }
        if (build >= 22000)
        {
            return String.Equals(mode, "acrylic", StringComparison.OrdinalIgnoreCase) ? "acrylic" : "mica";
        }
        return "acrylic";
    }

    private static int? ExpectedBackdrop(string mode, int build, bool available)
    {
        if (build < 22621) { return null; }
        if (!available || String.Equals(mode, "solid", StringComparison.OrdinalIgnoreCase)) { return 1; }
        return String.Equals(mode, "mica", StringComparison.OrdinalIgnoreCase) ? 2 : 3;
    }

    private static Window CreateBackdropWindow()
    {
        Rect workArea = new Rect
        {
            Left = (int)SystemParameters.WorkArea.Left,
            Top = (int)SystemParameters.WorkArea.Top,
            Right = (int)SystemParameters.WorkArea.Right,
            Bottom = (int)SystemParameters.WorkArea.Bottom,
        };
        double width = 620.0;
        double height = 360.0;
        Window backdrop = new Window
        {
            Title = "Smart Nap material test backdrop",
            Width = width,
            Height = height,
            Left = workArea.Left + Math.Max(20.0, ((workArea.Right - workArea.Left) - width) / 2.0),
            Top = workArea.Top + Math.Max(20.0, ((workArea.Bottom - workArea.Top) - height) / 2.0),
            WindowStyle = WindowStyle.None,
            ResizeMode = ResizeMode.NoResize,
            ShowInTaskbar = false,
            ShowActivated = false,
            Topmost = true,
        };

        Grid grid = new Grid();
        grid.ColumnDefinitions.Add(new ColumnDefinition());
        grid.ColumnDefinitions.Add(new ColumnDefinition());
        Border cool = new Border { Background = Brush(255, 31, 111, 235) };
        Border warm = new Border { Background = Brush(255, 255, 149, 0) };
        Grid.SetColumn(cool, 0);
        Grid.SetColumn(warm, 1);
        grid.Children.Add(cool);
        grid.Children.Add(warm);
        backdrop.Content = grid;
        return backdrop;
    }

    private static Window CreateMaterialWindow(string mode, Window backdrop)
    {
        Window window = new Window
        {
            Title = "Smart Nap " + mode + " material smoke",
            Width = 440.0,
            Height = 260.0,
            Left = backdrop.Left + 90.0,
            Top = backdrop.Top + 50.0,
            WindowStyle = WindowStyle.None,
            ResizeMode = ResizeMode.NoResize,
            ShowInTaskbar = false,
            ShowActivated = true,
            Topmost = true,
            AllowsTransparency = false,
            Background = System.Windows.Media.Brushes.Transparent,
            UseLayoutRounding = true,
            SnapsToDevicePixels = true,
        };

        Grid root = new Grid { Background = System.Windows.Media.Brushes.Transparent };
        Border panel = new Border
        {
            Margin = new Thickness(18.0),
            Padding = new Thickness(22.0),
            CornerRadius = new CornerRadius(18.0),
            BorderThickness = new Thickness(1.0),
            BorderBrush = Brush(96, 255, 255, 255),
            Background = Brush(118, 20, 20, 24),
        };
        StackPanel content = new StackPanel { VerticalAlignment = VerticalAlignment.Center };
        content.Children.Add(new TextBlock
        {
            Text = "Smart Nap",
            Foreground = Brush(255, 245, 245, 247),
            FontFamily = new System.Windows.Media.FontFamily("Segoe UI Variable Display, Segoe UI"),
            FontSize = 24.0,
            FontWeight = FontWeights.Bold,
        });
        content.Children.Add(new TextBlock
        {
            Text = mode.ToUpperInvariant() + " native material",
            Margin = new Thickness(0.0, 6.0, 0.0, 0.0),
            Foreground = Brush(255, 188, 188, 194),
            FontFamily = new System.Windows.Media.FontFamily("Segoe UI Variable Text, Segoe UI"),
            FontSize = 13.0,
            FontWeight = FontWeights.SemiBold,
        });
        content.Children.Add(new TextBlock
        {
            Text = "Transparent host | readable content surface",
            Margin = new Thickness(0.0, 18.0, 0.0, 0.0),
            Foreground = Brush(255, 235, 235, 240),
            FontFamily = new System.Windows.Media.FontFamily("Segoe UI Variable Text, Segoe UI"),
            FontSize = 12.0,
        });
        panel.Child = content;
        root.Children.Add(panel);
        window.Content = root;
        return window;
    }

    private static System.Windows.Media.SolidColorBrush Brush(byte alpha, byte red, byte green, byte blue)
    {
        System.Windows.Media.SolidColorBrush brush = new System.Windows.Media.SolidColorBrush(
            System.Windows.Media.Color.FromArgb(alpha, red, green, blue));
        brush.Freeze();
        return brush;
    }

    private static void WaitForUi(TimeSpan delay)
    {
        DispatcherFrame frame = new DispatcherFrame();
        DispatcherTimer timer = new DispatcherTimer(DispatcherPriority.ApplicationIdle)
        {
            Interval = delay,
        };
        timer.Tick += delegate
        {
            timer.Stop();
            frame.Continue = false;
        };
        timer.Start();
        Dispatcher.PushFrame(frame);
    }

    private static int? ReadDwmInt(IntPtr hwnd, int attribute)
    {
        int value = 0;
        int hresult = DwmGetWindowAttribute(hwnd, attribute, out value, Marshal.SizeOf<int>());
        return hresult == 0 ? value : null;
    }

    private static void CaptureWindow(IntPtr hwnd, string path, NativeMaterialResult result)
    {
        if (!GetWindowRect(hwnd, out Rect bounds))
        {
            throw new InvalidOperationException("GetWindowRect failed for material window.");
        }

        int width = Math.Max(1, bounds.Right - bounds.Left);
        int height = Math.Max(1, bounds.Bottom - bounds.Top);
        using Bitmap bitmap = new Bitmap(width, height, System.Drawing.Imaging.PixelFormat.Format32bppArgb);
        using Graphics graphics = Graphics.FromImage(bitmap);
        graphics.CopyFromScreen(bounds.Left, bounds.Top, 0, 0, new System.Drawing.Size(width, height), CopyPixelOperation.SourceCopy);
        bitmap.Save(path, ImageFormat.Png);
        result.CaptureWidth = width;
        result.CaptureHeight = height;
        result.ScreenshotBytes = new FileInfo(path).Length;
    }

    private static void WriteResult(string path, MaterialSmokeResult result)
    {
        try
        {
            Directory.CreateDirectory(Path.GetDirectoryName(path) ?? ".");
            File.WriteAllText(path, JsonSerializer.Serialize(result, JsonOptions));
        }
        catch
        {
        }
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct Rect
    {
        public int Left;
        public int Top;
        public int Right;
        public int Bottom;
    }

    private sealed class MaterialSmokeResult
    {
        public string AssemblyPath { get; set; }
        public string OutputDirectory { get; set; }
        public string ResultPath { get; set; }
        public int WindowsBuild { get; set; }
        public bool MaterialsAvailable { get; set; }
        public List<MaterialDecision> DecisionMatrix { get; } = new List<MaterialDecision>();
        public InvalidHandleResult InvalidHandleFallback { get; set; }
        public List<NativeMaterialResult> NativeModes { get; } = new List<NativeMaterialResult>();
        public string Error { get; set; }
        public int ExitCode { get; set; }

        public bool Passed
        {
            get
            {
                return String.IsNullOrWhiteSpace(Error) &&
                    DecisionMatrix.Count == 12 &&
                    DecisionMatrix.All(item => item.Passed) &&
                    InvalidHandleFallback != null &&
                    InvalidHandleFallback.Passed &&
                    NativeModes.Count == 3 &&
                    NativeModes.All(item => item.Passed);
            }
        }
    }

    private sealed class MaterialDecision
    {
        public string Requested { get; set; }
        public int WindowsBuild { get; set; }
        public bool MaterialsAvailable { get; set; }
        public string Expected { get; set; }
        public string Actual { get; set; }
        public bool Passed { get; set; }
    }

    private sealed class InvalidHandleResult
    {
        public string EffectiveMaterial { get; set; }
        public bool MaterialsAvailable { get; set; }
        public bool Passed { get; set; }
    }

    private sealed class NativeMaterialResult
    {
        public string Requested { get; set; }
        public string ExpectedEffective { get; set; }
        public string Effective { get; set; }
        public bool MaterialsAvailable { get; set; }
        public int? ExpectedBackdropType { get; set; }
        public int? SystemBackdropType { get; set; }
        public int? CornerPreference { get; set; }
        public string ScreenshotPath { get; set; }
        public int CaptureWidth { get; set; }
        public int CaptureHeight { get; set; }
        public long ScreenshotBytes { get; set; }
        public bool Passed { get; set; }
    }

    [DllImport("dwmapi.dll")]
    private static extern int DwmGetWindowAttribute(IntPtr hwnd, int attribute, out int value, int size);

    [DllImport("user32.dll")]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static extern bool GetWindowRect(IntPtr hwnd, out Rect bounds);
}
