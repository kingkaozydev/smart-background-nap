using System;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Reflection;
using System.Runtime.Loader;
using System.Text.Json;
using System.Threading;
using System.Windows;

internal static class Program
{
    [STAThread]
    private static int Main(string[] args)
    {
        if (args.Length != 2)
        {
            Console.Error.WriteLine("Usage: SmartNapTrayFlyoutHostSmoke <SmartBackgroundNap.dll> <result.json>");
            return 64;
        }

        string assemblyPath = Path.GetFullPath(args[0]);
        string resultPath = Path.GetFullPath(args[1]);
        HostSmokeResult result = new HostSmokeResult { AssemblyPath = assemblyPath, ResultPath = resultPath };
        object host = null;
        MethodInfo shutdown = null;

        try
        {
            if (!File.Exists(assemblyPath)) { throw new FileNotFoundException("SmartBackgroundNap.dll was not found.", assemblyPath); }
            Directory.CreateDirectory(Path.GetDirectoryName(resultPath) ?? ".");

            string assemblyDirectory = Path.GetDirectoryName(assemblyPath) ?? ".";
            AssemblyLoadContext.Default.Resolving += delegate(AssemblyLoadContext context, AssemblyName name)
            {
                string dependencyPath = Path.Combine(assemblyDirectory, name.Name + ".dll");
                return File.Exists(dependencyPath) ? context.LoadFromAssemblyPath(dependencyPath) : null;
            };

            Assembly assembly = AssemblyLoadContext.Default.LoadFromAssemblyPath(assemblyPath);
            Type modelType = assembly.GetType("SmartBackgroundNap+TrayFlyoutModel", true);
            Type hostType = assembly.GetType("SmartBackgroundNap+WpfDashboardHost", true);
            object model = CreateModel(modelType);
            host = Activator.CreateInstance(
                hostType,
                BindingFlags.Instance | BindingFlags.Public | BindingFlags.NonPublic,
                null,
                new object[] { new Action(delegate { }) },
                CultureInfo.InvariantCulture);

            MethodInfo show = RequireMethod(hostType, "ShowTrayFlyout");
            MethodInfo close = RequireMethod(hostType, "CloseTrayFlyout");
            shutdown = RequireMethod(hostType, "Shutdown");
            FieldInfo flyoutField = hostType.GetField("trayFlyout", BindingFlags.Instance | BindingFlags.NonPublic);
            if (flyoutField == null) { throw new MissingFieldException(hostType.FullName, "trayFlyout"); }

            Action<string> callback = delegate(string command) { result.UnexpectedCommand = command; };
            show.Invoke(host, new object[] { model, callback });
            result.FirstOpen = WaitForVisibleFlyout(host, flyoutField, 5000);

            close.Invoke(host, null);
            result.FirstClosed = WaitForClosedFlyout(host, flyoutField, 3000);
            Thread.Sleep(240);

            show.Invoke(host, new object[] { model, callback });
            result.SecondOpen = WaitForVisibleFlyout(host, flyoutField, 5000);

            close.Invoke(host, null);
            result.SecondClosed = WaitForClosedFlyout(host, flyoutField, 3000);
        }
        catch (Exception exception)
        {
            result.Error = exception.ToString();
        }
        finally
        {
            try { if (host != null && shutdown != null) { shutdown.Invoke(host, null); } } catch { }
        }

        result.ExitCode = result.Passed ? 0 : 2;
        File.WriteAllText(resultPath, JsonSerializer.Serialize(result, JsonOptions));
        Console.WriteLine(JsonSerializer.Serialize(result, JsonOptions));
        return result.ExitCode;
    }

    private static object CreateModel(Type modelType)
    {
        object model = Activator.CreateInstance(
            modelType,
            BindingFlags.Instance | BindingFlags.Public | BindingFlags.NonPublic,
            null,
            Array.Empty<object>(),
            CultureInfo.InvariantCulture);
        SetProperty(modelType, model, "SessionMode", "Auto");
        SetProperty(modelType, model, "SessionModeLabel", "Auto");
        SetProperty(modelType, model, "Telemetry", "Host lifecycle smoke");
        SetProperty(modelType, model, "ThemeMode", "dark");
        SetProperty(modelType, model, "MotorOn", true);
        SetProperty(modelType, model, "StartupOn", true);
        SetProperty(modelType, model, "LearningOn", true);
        SetProperty(modelType, model, "ZeroPingOn", true);
        SetProperty(modelType, model, "UpdateAutoOn", true);
        return model;
    }

    private static MethodInfo RequireMethod(Type type, string name)
    {
        MethodInfo method = type.GetMethod(name, BindingFlags.Instance | BindingFlags.Public | BindingFlags.NonPublic);
        if (method == null) { throw new MissingMethodException(type.FullName, name); }
        return method;
    }

    private static void SetProperty(Type type, object target, string name, object value)
    {
        PropertyInfo property = type.GetProperty(name, BindingFlags.Instance | BindingFlags.Public | BindingFlags.NonPublic);
        if (property == null) { throw new MissingMemberException(type.FullName, name); }
        property.SetValue(target, value);
    }

    private static bool WaitForVisibleFlyout(object host, FieldInfo field, int timeoutMilliseconds)
    {
        Stopwatch timer = Stopwatch.StartNew();
        while (timer.ElapsedMilliseconds < timeoutMilliseconds)
        {
            Window flyout = field.GetValue(host) as Window;
            if (flyout != null)
            {
                try
                {
                    bool visibleAndActive = flyout.Dispatcher.Invoke(new Func<bool>(delegate { return flyout.IsVisible && flyout.IsActive; }));
                    if (visibleAndActive) { return true; }
                }
                catch
                {
                }
            }
            Thread.Sleep(40);
        }
        return false;
    }

    private static bool WaitForClosedFlyout(object host, FieldInfo field, int timeoutMilliseconds)
    {
        Stopwatch timer = Stopwatch.StartNew();
        while (timer.ElapsedMilliseconds < timeoutMilliseconds)
        {
            Window flyout = field.GetValue(host) as Window;
            if (flyout == null) { return true; }
            try
            {
                bool visible = flyout.Dispatcher.Invoke(new Func<bool>(delegate { return flyout.IsVisible; }));
                if (!visible) { return true; }
            }
            catch
            {
                return true;
            }
            Thread.Sleep(40);
        }
        return false;
    }

    private static readonly JsonSerializerOptions JsonOptions = new JsonSerializerOptions { WriteIndented = true };

    private sealed class HostSmokeResult
    {
        public string AssemblyPath { get; set; }
        public string ResultPath { get; set; }
        public bool FirstOpen { get; set; }
        public bool FirstClosed { get; set; }
        public bool SecondOpen { get; set; }
        public bool SecondClosed { get; set; }
        public string UnexpectedCommand { get; set; }
        public string Error { get; set; }
        public int ExitCode { get; set; }
        public bool Passed
        {
            get
            {
                return String.IsNullOrWhiteSpace(Error) &&
                    String.IsNullOrWhiteSpace(UnexpectedCommand) &&
                    FirstOpen && FirstClosed && SecondOpen && SecondClosed;
            }
        }
    }
}
