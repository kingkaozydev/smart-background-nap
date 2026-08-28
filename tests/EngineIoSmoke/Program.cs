using System.Collections;
using System.Diagnostics;
using System.Reflection;
using System.Text;
using System.Text.Json;

internal static class Program
{
    private const BindingFlags PrivateStatic = BindingFlags.NonPublic | BindingFlags.Static;

    private static int Main(string[] args)
    {
        if (args.Length != 1 || !File.Exists(args[0]))
        {
            Console.Error.WriteLine("Usage: EngineIoSmoke <SmartBackgroundNap.dll>");
            return 2;
        }

        string tempRoot = Path.Combine(Path.GetTempPath(), "smart-nap-dotnet-io-smoke-" + Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(tempRoot);
        try
        {
            Assembly assembly = Assembly.LoadFrom(Path.GetFullPath(args[0]));
            Type motor = assembly.GetType("SmartBackgroundNap", true);
            SetField(motor, "outputsPath", tempRoot);
            string logPath = Path.Combine(tempRoot, "background-nap-auto.log");
            SetField(motor, "logPath", logPath);

            MethodInfo atomicWrite = motor.GetMethod(
                "AtomicWriteAllText",
                PrivateStatic,
                null,
                new[] { typeof(string), typeof(string), typeof(Encoding), typeof(bool) },
                null) ?? throw new MissingMethodException("AtomicWriteAllText overload was not found.");
            string statePath = Path.Combine(tempRoot, "concurrent-state.json");
            Parallel.For(0, 48, index =>
            {
                string json = "{\"index\":" + index + ",\"payload\":\"" + new string('x', 4096) + "\"}";
                atomicWrite.Invoke(null, new object[] { statePath, json, new UTF8Encoding(false), true });
            });
            using (JsonDocument.Parse(File.ReadAllText(statePath, Encoding.UTF8))) { }
            using (JsonDocument.Parse(File.ReadAllText(statePath + ".lastgood", Encoding.UTF8))) { }

            atomicWrite.Invoke(null, new object[] { statePath, "{\"transient\":true}", new UTF8Encoding(false), false });
            if (File.Exists(statePath + ".lastgood")) { throw new InvalidOperationException("Transient state retained a stale last-good file."); }
            using (JsonDocument.Parse(File.ReadAllText(statePath, Encoding.UTF8))) { }

            byte[] oversizedLog = new byte[(8 * 1024 * 1024) + 4096];
            Array.Fill(oversizedLog, (byte)'a');
            File.WriteAllBytes(logPath, oversizedLog);
            MethodInfo appendLog = GetMethod(motor, "AppendOperationalLogRaw");
            appendLog.Invoke(null, new object[] { "latest-engine-smoke-line" });
            if (!File.Exists(logPath + ".1") || new FileInfo(logPath + ".1").Length <= 0 || new FileInfo(logPath + ".1").Length > 8 * 1024 * 1024)
            {
                throw new InvalidOperationException("Operational log rotation did not preserve a bounded archive.");
            }
            if (!File.ReadAllText(logPath, Encoding.UTF8).Contains("latest-engine-smoke-line", StringComparison.Ordinal))
            {
                throw new InvalidOperationException("Operational log append was lost after rotation.");
            }

            File.WriteAllBytes(logPath + ".2", new byte[(8 * 1024 * 1024) + 8192]);
            appendLog.Invoke(null, new object[] { "legacy-archive-cap-line" });
            if (new FileInfo(logPath + ".2").Length > 8 * 1024 * 1024)
            {
                throw new InvalidOperationException("An oversized legacy operational-log archive was not capped.");
            }

            MethodInfo readLines = GetMethod(motor, "ReadOperationalLogLines");
            Stopwatch timer = Stopwatch.StartNew();
            IEnumerable result = (IEnumerable)readLines.Invoke(null, new object[] { 10 });
            List<string> lines = result.Cast<object>().Select(item => Convert.ToString(item) ?? "").ToList();
            timer.Stop();
            if (lines.Count == 0 || lines[^1] != "legacy-archive-cap-line")
            {
                throw new InvalidOperationException("Bounded log tail did not return the latest line.");
            }
            if (timer.Elapsed > TimeSpan.FromSeconds(2)) { throw new InvalidOperationException("Bounded log tail was unexpectedly slow."); }

            string[] artifacts = Directory.GetFiles(tempRoot, "*", SearchOption.TopDirectoryOnly)
                .Where(path => Path.GetFileName(path).Contains(".tmp-", StringComparison.OrdinalIgnoreCase) ||
                    Path.GetFileName(path).Contains(".replace-", StringComparison.OrdinalIgnoreCase) ||
                    path.EndsWith(".lock", StringComparison.OrdinalIgnoreCase))
                .ToArray();
            if (artifacts.Length > 0) { throw new InvalidOperationException("Atomic I/O left artifacts: " + String.Join(", ", artifacts)); }

            Console.WriteLine("engine .NET io smoke ok");
            return 0;
        }
        catch (Exception ex)
        {
            Console.Error.WriteLine(ex.ToString());
            return 1;
        }
        finally
        {
            try { Directory.Delete(tempRoot, true); } catch { }
        }
    }

    private static MethodInfo GetMethod(Type type, string name)
    {
        return type.GetMethod(name, PrivateStatic) ?? throw new MissingMethodException(name);
    }

    private static void SetField(Type type, string name, object value)
    {
        FieldInfo field = type.GetField(name, PrivateStatic) ?? throw new MissingFieldException(name);
        field.SetValue(null, value);
    }
}
