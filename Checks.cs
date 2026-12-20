using RaceLab;

static void Check(bool ok, string label)
{
    if (!ok) throw new InvalidOperationException(label);
}

var total = 0;
foreach (string sample in new[] { "seat", "sale", "counter" })
foreach (int n in new[] { 1, 2, 3, 5, 10, 25, 50, 100 })
foreach (int delay in new[] { 0, 1, 5, 6, 20, 60, 100 })
{
    var trace = Simulator.Run(sample, n, delay);
    var final = trace.Frames.Last();
    int writes = 0, previous = -1;
    Check(trace.Frames.Count == 2 * n, "Two events per request");
    foreach (var frame in trace.Frames)
    {
        Check(frame.Time >= previous, "Time cannot go backwards");
        previous = frame.Time;
        if (frame.Phase == "write") writes++;
        Check(frame.Safe.Errors == 0, "Invariant failed on protected side");
        Check(frame.Unsafe.Accepted + frame.Unsafe.Rejected == writes, "Accounting");
        Check(frame.Safe.Accepted + frame.Safe.Rejected == writes, "Safe accounting");
        if (delay <= 5 || n == 1) Check(frame.Unsafe == frame.Safe, "No overlap");
    }
    if (sample == "counter") Check(final.Safe.Value == n, "Each increment counts");
    else Check(final.Safe.Accepted == Math.Min(n,trace.Initial), "Limited stock");
    total++;
}
var demo = Simulator.Run("seat",10,60);
Check(demo.Frames.Last().Unsafe.Errors == 9, "Nine duplicate bookings");
Check(demo.Frames.SequenceEqual(Simulator.Run("seat",10,60).Frames), "Replay");
Check(Simulator.Run("sale",10,60).Frames.Last().Unsafe.Errors == 7, "Oversold stock");
Check(Simulator.Run("counter",10,60).Frames.Last().Unsafe.Errors == 9, "Lost updates");
foreach (var p in new[]{("bad",2,1),("seat",0,1),("seat",101,0),("sale",1,-1),("seat",1,101)})
{
    try { Simulator.Run(p.Item1,p.Item2,p.Item3); throw new Exception("Accepted invalid input"); }
    catch (ArgumentException) { }
}
for (int i = 0; i < 100; i++)
{
    int stock = 3, wins = 0;
    Parallel.For(0, 100, _ => {
        if (Simulator.Reserve(ref stock)) Interlocked.Increment(ref wins);
    });
    Check(wins == 3 && stock == 0, "Concurrent reservation");
}
Console.WriteLine($"PASS: {total} schedules, replay, known outcomes, validation and 100 parallel reservation trials.");
