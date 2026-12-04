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

for (int i = 0; i < 1000; i++)
{
    Equipment equipment = CreateDummyData();
    service.Create(equipment);
}

Equipment CreateDummyData() => new Equipment(Guid.NewGuid().ToString(), Random.Shared.NextInteger(0, 100) switch
{
    < 20 => Status.Red,
    < 30 => Status.Yellow,
    _ => Status.Green
});