using EquipmentStatus;
using Microsoft.EntityFrameworkCore;

using EquipmentContext db = new();
db.Database.Migrate();
EquipmentService service = new(db);

Equipment[] existing = service.GetEquipments();

foreach (var equipment in existing)
{
    service.Remove(equipment.Id);
}

Console.WriteLine("Database cleaned.");

List<string> equipmentIds = new();

for (int i = 0; i < 10; i++)
{
    Equipment equipment = CreateDummyData();
    equipmentIds.Add(equipment.Id);
    service.Create(equipment);
}

DateTime time = new(2026, 01, 01);

for (int i = 0; i < 100; i++)
{
    string toModify = equipmentIds.RandomElement();
    DateTime when = time.ShortlyAfter();
    service.SetStatus(toModify, RandomStatus(), when);
}

Console.WriteLine("Database seeded with dummy data.");

Equipment CreateDummyData() => new(Guid.NewGuid().ToString(), Status.Green);

Status RandomStatus() => Random.Shared.NextInteger(0, 100) switch
{
    < 20 => Status.Red,
    < 30 => Status.Yellow,
    _ => Status.Green
};

public static class Extensions
{
    public static T RandomElement<T>(this List<T> list) => list[Random.Shared.Next(0, list.Count)];
    public static DateTime ShortlyAfter(this DateTime start) =>
        start.AddHours(Random.Shared.Next(0, 24)).AddMinutes(Random.Shared.Next(0, 60));
}