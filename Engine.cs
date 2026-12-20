using System.Text.Json.Serialization;

namespace RaceLab;

public record Snapshot(int Value, int Accepted, int Rejected, int Errors);
public record Frame(int Time, int Id, string Phase, int Read, int SafeRead,
    bool? Applied, bool? SafeApplied, Snapshot Unsafe, Snapshot Safe);
public record Trace(string Scenario, int Count, int Delay, int Initial, List<Frame> Frames);

[JsonSourceGenerationOptions(PropertyNamingPolicy = JsonKnownNamingPolicy.CamelCase)]
[JsonSerializable(typeof(Trace))]
internal partial class TraceJson : JsonSerializerContext { }

public static class Simulator
{
    // Use the same operation in the deterministic scheduler and the threaded test.
    public static bool Reserve(ref int stock)
    {
        while (true)
        {
            int current = Volatile.Read(ref stock);
            if (current == 0) return false;
            if (Interlocked.CompareExchange(ref stock, current - 1, current) == current)
                return true;
        }
    }

    public static Trace Run(string scenario, int count, int delay)
    {
        if (count is < 1 or > 100) throw new ArgumentOutOfRangeException(nameof(count));
        if (delay is < 0 or > 100) throw new ArgumentOutOfRangeException(nameof(delay));
        int initial = scenario switch
        {
            "seat" => 1,
            "sale" => 3,
            "counter" => 0,
            _ => throw new ArgumentException("Unknown scenario", nameof(scenario))
        };
        bool counter = scenario == "counter";
        int stock = initial, atomic = initial;
        int accepted = 0, protectedCount = 0, finished = 0;
        var reads = new (int Unsafe, int Safe)[count + 1];
        var frames = new List<Frame>(2 * count);
        var schedule = new List<(int Time, int Id, bool Write)>();
        for (int id = 1; id <= count; id++)
        {
            int start = (id - 1) * 5;
            schedule.Add((start, id, false));
            schedule.Add((start + delay, id, true));
        }

        // Lexicographic order: at equal times the lower request ID goes first.
        // Within a request the read always precedes the write, even at zero delay.
        schedule.Sort();
        Snapshot State(int value, int successes) => new(value, successes, finished - successes,
            counter ? finished - value : Math.Max(0, successes - initial));
        foreach (var (time, id, write) in schedule)
        {
            bool? applied = null, safeApplied = null;
            if (!write)
            {
                reads[id] = (stock, atomic);
            }
            else
            {
                finished++;
                int snapshot = reads[id].Unsafe;
                // The unsafe side trusts the earlier read, even if another writer won.
                applied = counter || snapshot > 0;
                if (applied.Value)
                {
                    stock = counter ? snapshot + 1 : snapshot - 1;
                    accepted++;
                }

                if (counter)
                {
                    Interlocked.Increment(ref atomic);
                    safeApplied = true;
                }
                else safeApplied = Reserve(ref atomic);
                if (safeApplied.Value) protectedCount++;
            }
            frames.Add(new(time, id, write ? "write" : "read",
                reads[id].Unsafe, reads[id].Safe, applied, safeApplied,
                State(stock, accepted), State(atomic, protectedCount)));
        }
        return new(scenario, count, delay, initial, frames);
    }
}
