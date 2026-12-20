using System.Runtime.InteropServices.JavaScript;
using System.Runtime.Versioning;
using System.Text.Json;
using RaceLab;

[SupportedOSPlatform("browser")]
public static partial class Browser
{
    public static void Main() { }

    [JSExport]
    public static string Run(string scenario, int count, int delay) =>
        JsonSerializer.Serialize(Simulator.Run(scenario, count, delay), TraceJson.Default.Trace);
}
