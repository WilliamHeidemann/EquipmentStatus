namespace EquipmentStatus;

public record Equipment(string Id, Status Status);
public record StatusChange(string Id, string EquipmentId, Status Status, DateTime TimeStamp);

public enum Status
{
    Red,
    Yellow,
    Green
}