namespace EquipmentStatus;

public interface IEquipmentService
{
    void Create(Equipment equipment);
    Status? GetStatus(string equipmentId);
    void SetStatus(string equipmentId, Status status);
    void SetStatus(string equipmentId, Status status, DateTime timeStamp);
    StatusChange[] GetChanges(string equipmentId);
    Equipment[] GetEquipments();
}

public class EquipmentService(EquipmentContext equipmentContext) : IEquipmentService, IDisposable
{
    public void Create(Equipment equipment)
    {
        equipmentContext.Equipments.Add(equipment);

        equipmentContext.StatusChanges.Add(new StatusChange(
            Guid.NewGuid().ToString(),
            equipment.Id,
            equipment.Status,
            DateTime.UtcNow));

        equipmentContext.SaveChanges();
    }

    public Status? GetStatus(string equipmentId)
    {
        return equipmentContext.Equipments.FirstOrDefault(e => e.Id == equipmentId)?.Status;
    }

    public void SetStatus(string equipmentId, Status status) => SetStatus(equipmentId, status, DateTime.UtcNow);
    
    public void SetStatus(string equipmentId, Status status, DateTime timeStamp)
    {
        Equipment? equipment = equipmentContext.Equipments
            .FirstOrDefault(e => e.Id == equipmentId);

        if (equipment is null)
            return;

        equipmentContext.Entry(equipment)
            .Property(e => e.Status)
            .CurrentValue = status;

        equipmentContext.StatusChanges.Add(new StatusChange(
            Guid.NewGuid().ToString(),
            equipmentId,
            status,
            timeStamp));

        equipmentContext.SaveChanges();
    }

    public StatusChange[] GetChanges(string equipmentId)
    {
        return equipmentContext.StatusChanges
            .Where(c => c.EquipmentId == equipmentId)
            .ToArray();
    }

    public Equipment[] GetEquipments()
    {
        return equipmentContext.Equipments.ToArray();
    }

    public void Remove(string equipmentId)
    {
        var toRemove = equipmentContext.Equipments.FirstOrDefault(e => e.Id == equipmentId);
        if (toRemove != null)
        {
            equipmentContext.Equipments.Remove(toRemove);
            equipmentContext.SaveChanges();
        }
    }

    public void Dispose()
    {
        equipmentContext.Dispose();
    }
}