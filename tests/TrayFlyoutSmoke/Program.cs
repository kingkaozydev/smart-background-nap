using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.Globalization;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Runtime.Loader;
using System.Text.Json;
using System.Windows;
using System.Windows.Input;
using System.Windows.Interop;
using System.Windows.Media;
using System.Windows.Threading;

internal static class Program
{
    private const int DwmWindowCornerPreference = 33;
    private const int DwmSystemBackdropType = 38;

    [STAThread]
    private static int Main(string[] args)
    {
        if (args.Length != 3)
        {
            Console.Error.WriteLine("Usage: SmartNapTrayFlyoutSmoke <SmartBackgroundNap.dll> <screenshot.png> <result.json>");
            return 64;
        }

        string assemblyPath = Path.GetFullPath(args[0]);
        string screenshotPath = Path.GetFullPath(args[1]);
        string resultPath = Path.GetFullPath(args[2]);
        SmokeResult result = new SmokeResult
        {
            AssemblyPath = assemblyPath,
            ScreenshotPath = screenshotPath,
            ResultPath = resultPath,
        };

        try
        {
            if (!File.Exists(assemblyPath))
            {
                throw new FileNotFoundException("SmartBackgroundNap.dll was not found.", assemblyPath);
            }

            Directory.CreateDirectory(Path.GetDirectoryName(screenshotPath) ?? ".");
            Directory.CreateDirectory(Path.GetDirectoryName(resultPath) ?? ".");

            string assemblyDirectory = Path.GetDirectoryName(assemblyPath) ?? ".";
            AssemblyLoadContext.Default.Resolving += delegate(AssemblyLoadContext context, AssemblyName name)
            {
                string dependencyPath = Path.Combine(assemblyDirectory, name.Name + ".dll");
                return File.Exists(dependencyPath) ? context.LoadFromAssemblyPath(dependencyPath) : null;
            };

            Assembly smartNapAssembly = AssemblyLoadContext.Default.LoadFromAssemblyPath(assemblyPath);
            Type modelType = smartNapAssembly.GetType("SmartBackgroundNap+TrayFlyoutModel", true);
            Type flyoutType = smartNapAssembly.GetType("SmartBackgroundNap+SmartNapTrayFlyout", true);
            object model = Activator.CreateInstance(
                modelType,
                BindingFlags.Instance | BindingFlags.Public | BindingFlags.NonPublic,
                null,
                Array.Empty<object>(),
                CultureInfo.InvariantCulture);

            SetProperty(modelType, model, "SessionMode", "Competitive");
            SetProperty(modelType, model, "SessionModeLabel", "Competitivo");
            SetProperty(modelType, model, "Telemetry", "12 apps protegidos · 245,4 MB aliviados");
            SetProperty(modelType, model, "ThemeMode", "dark");
            SetProperty(modelType, model, "MotorOn", true);
            SetProperty(modelType, model, "StartupOn", true);
            SetProperty(modelType, model, "LearningOn", true);
            SetProperty(modelType, model, "ZeroPingOn", true);
            SetProperty(modelType, model, "UpdateAutoOn", true);

            Action<string> commandCallback = delegate(string command)
            {
                result.UnexpectedCommand = command;
            };
            object flyoutInstance = Activator.CreateInstance(
                flyoutType,
                BindingFlags.Instance | BindingFlags.Public | BindingFlags.NonPublic,
                null,
                new object[] { model, commandCallback },
                CultureInfo.InvariantCulture);
            Window flyout = (Window)flyoutInstance;
            flyout.Closed += delegate { result.ClosedEventObserved = true; };

            Application application = Application.Current ?? new Application();
            application.ShutdownMode = ShutdownMode.OnExplicitShutdown;
            Window probe = null;

            MethodInfo showNearCursor = flyoutType.GetMethod(
                "ShowNearCursor",
                BindingFlags.Instance | BindingFlags.Public | BindingFlags.NonPublic);
            if (showNearCursor == null)
            {
                throw new MissingMethodException(flyoutType.FullName, "ShowNearCursor");
            }

            DispatcherTimer captureTimer = new DispatcherTimer(DispatcherPriority.ApplicationIdle)
            {
                Interval = TimeSpan.FromMilliseconds(650),
            };
            captureTimer.Tick += delegate
            {
                captureTimer.Stop();
                try
                {
                    IntPtr flyoutHandle = new WindowInteropHelper(flyout).Handle;
                    result.SurvivedInitialFocusTransition = flyout.IsVisible && flyoutHandle != IntPtr.Zero;
                    result.VisibleBeforeDeactivation = flyout.IsVisible && flyoutHandle != IntPtr.Zero;
                    result.ActiveBeforeDeactivation = flyout.IsActive;
                    result.ReactivatedAfterInitialFocusTransition = flyout.IsActive;
                    result.SystemBackdropType = ReadDwmInt(flyoutHandle, DwmSystemBackdropType);
                    result.CornerPreference = ReadDwmInt(flyoutHandle, DwmWindowCornerPreference);
                    CaptureWindow(flyoutHandle, screenshotPath, result);

                    if (probe == null)
                    {
                        probe = CreateProbeWindow();
                        probe.Show();
                    }
                    probe.Activate();
                    Keyboard.Focus(probe);
                    SetForegroundWindow(new WindowInteropHelper(probe).Handle);

                    DispatcherTimer closeTimer = new DispatcherTimer(DispatcherPriority.ApplicationIdle)
                    {
                        Interval = TimeSpan.FromMilliseconds(650),
                    };
                    closeTimer.Tick += delegate
                    {
                        closeTimer.Stop();
                        result.ClosedAfterDeactivation = result.ClosedEventObserved || !flyout.IsVisible;
                        result.ProbeActive = probe != null && probe.IsActive;
                        try { if (flyout.IsVisible) { flyout.Close(); } } catch { }
                        try { if (probe != null) { probe.Close(); } } catch { }
                        application.Shutdown(result.Passed ? 0 : 2);
                    };
                    closeTimer.Start();
                }
                catch (Exception exception)
                {
                    result.Error = exception.ToString();
                    try { if (flyout.IsVisible) { flyout.Close(); } } catch { }
                    try { if (probe != null) { probe.Close(); } } catch { }
                    application.Shutdown(1);
                }
            };

            DispatcherTimer initialFocusTimer = new DispatcherTimer(DispatcherPriority.Input)
            {
                Interval = TimeSpan.FromMilliseconds(45),
            };
            initialFocusTimer.Tick += delegate
            {
                initialFocusTimer.Stop();
                probe = CreateProbeWindow();
                probe.Show();
                probe.Activate();
                Keyboard.Focus(probe);
                SetForegroundWindow(new WindowInteropHelper(probe).Handle);
            };

            showNearCursor.Invoke(flyout, null);
            initialFocusTimer.Start();
            captureTimer.Start();
            int exitCode = application.Run();
            result.ExitCode = exitCode;
            WriteResult(resultPath, result);
            Console.WriteLine(JsonSerializer.Serialize(result, JsonOptions));
            return result.Passed && exitCode == 0 ? 0 : 2;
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

    private static readonly JsonSerializerOptions JsonOptions = new JsonSerializerOptions
    {
        WriteIndented = true,
    };

    private static void SetProperty(Type type, object target, string name, object value)
    {
        PropertyInfo property = type.GetProperty(name, BindingFlags.Instance | BindingFlags.Public | BindingFlags.NonPublic);
        if (property == null) { throw new MissingMemberException(type.FullName, name); }
        property.SetValue(target, value);
    }

    private static Window CreateProbeWindow()
    {
        return new Window
        {
            Title = "Smart Nap flyout focus probe",
            Width = 48.0,
            Height = 48.0,
            Left = 8.0,
            Top = 8.0,
            WindowStyle = WindowStyle.None,
            ResizeMode = ResizeMode.NoResize,
            ShowInTaskbar = false,
            ShowActivated = true,
            Topmost = true,
            AllowsTransparency = true,
            Opacity = 0.02,
            Background = System.Windows.Media.Brushes.Transparent,
            Focusable = true,
        };
    }

    private static int? ReadDwmInt(IntPtr hwnd, int attribute)
    {
        int value = 0;
        int hresult = DwmGetWindowAttribute(hwnd, attribute, out value, Marshal.SizeOf<int>());
        return hresult == 0 ? value : null;
    }

    private static void CaptureWindow(IntPtr hwnd, string path, SmokeResult result)
    {
        if (!GetWindowRect(hwnd, out Rect bounds))
        {
            throw new InvalidOperationException("GetWindowRect failed for the tray flyout.");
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

    private static void WriteResult(string path, SmokeResult result)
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

    private sealed class SmokeResult
    {
        public string AssemblyPath { get; set; }
        public string ScreenshotPath { get; set; }
        public string ResultPath { get; set; }
        public bool VisibleBeforeDeactivation { get; set; }
        public bool ActiveBeforeDeactivation { get; set; }
        public bool SurvivedInitialFocusTransition { get; set; }
        public bool ReactivatedAfterInitialFocusTransition { get; set; }
        public bool ClosedEventObserved { get; set; }
        public bool ClosedAfterDeactivation { get; set; }
        public bool ProbeActive { get; set; }
        public int? SystemBackdropType { get; set; }
        public int? CornerPreference { get; set; }
        public int CaptureWidth { get; set; }
        public int CaptureHeight { get; set; }
        public long ScreenshotBytes { get; set; }
        public string UnexpectedCommand { get; set; }
        public string Error { get; set; }
        public int ExitCode { get; set; }

        public bool Passed
        {
            get
            {
                return String.IsNullOrWhiteSpace(Error) &&
                    String.IsNullOrWhiteSpace(UnexpectedCommand) &&
                    SurvivedInitialFocusTransition &&
                    ReactivatedAfterInitialFocusTransition &&
                    VisibleBeforeDeactivation &&
                    ClosedAfterDeactivation &&
                    CaptureWidth >= 300 &&
                    CaptureHeight >= 300 &&
                    ScreenshotBytes > 1024;
            }
        }
    }

    [DllImport("dwmapi.dll")]
    private static extern int DwmGetWindowAttribute(IntPtr hwnd, int attribute, out int value, int size);

    [DllImport("user32.dll")]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static extern bool GetWindowRect(IntPtr hwnd, out Rect bounds);

    [DllImport("user32.dll")]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static extern bool SetForegroundWindow(IntPtr hwnd);
}
