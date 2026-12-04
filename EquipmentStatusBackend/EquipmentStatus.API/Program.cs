using EquipmentStatus;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

// Use the same database location as the existing EquipmentContext.
var databasePath = Path.Join(
    Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
    "equipment.db");

builder.Services.AddDbContext<EquipmentContext>(options =>
    options.UseSqlite($"Data Source={databasePath}"));

builder.Services.AddScoped<IEquipmentService, EquipmentService>();

var app = builder.Build();

app.MapGet("/equipment", (IEquipmentService service) =>
    Results.Ok(service.GetEquipments()));

app.MapGet("/equipment/{id}/status", (string id, IEquipmentService service) =>
{
    var status = service.GetStatus(id);
    return status is null ? Results.NotFound() : Results.Ok(status);
});

app.MapGet("/equipment/{id}/statuschanges", (string id, IEquipmentService service) =>
{
    var changes = service.GetChanges(id);
    return Results.Ok(changes);
});

app.MapPost("/equipment/create", (Equipment equipment, IEquipmentService service) =>
{
    service.Create(equipment);
    return Results.Created($"/equipment/{equipment.Id}/status", equipment);
});

app.MapPost("/equipment/setstatus", (string id, Status status, IEquipmentService service) =>
{
    service.SetStatus(id, status);
    return Results.Created($"/equipment/{id}/{status}", new Equipment(id, status));
});

app.Run();