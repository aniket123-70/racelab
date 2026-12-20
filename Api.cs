using RaceLab;
var builder = WebApplication.CreateBuilder(new WebApplicationOptions { Args = args, WebRootPath = "dist" });
var app = builder.Build();
app.UseDefaultFiles();
app.UseStaticFiles();
app.MapGet("/api/run", (string scenario, int count, int delay) =>
{
    try { return Results.Ok(Simulator.Run(scenario, count, delay)); }
    catch (ArgumentException e) { return Results.BadRequest(new { parameter = e.ParamName,
        error = "Choose seat, sale or counter, 1–100 requests and a delay of 0–100 ms." }); }
});
app.Run();
