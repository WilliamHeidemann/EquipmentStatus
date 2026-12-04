using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;

namespace EquipmentStatus.Tests;

public class EquipmentServiceTests
{
    private EquipmentService _equipmentService;
    private SqliteConnection _connection;

    [SetUp]
    public void Setup()
    {
        _connection = new SqliteConnection("Data Source=:memory:");
        _connection.Open();

        var options = new DbContextOptionsBuilder<EquipmentContext>()
            .UseSqlite(_connection)
            .Options;
        
        var db = new EquipmentContext(options);
        db.Database.Migrate();
        _equipmentService = new(db);
    }

    [TearDown]
    public void TearDown()
    {
        _equipmentService.Dispose();
        _connection.Dispose();
    }

    [Theory]
    [TestCase(Status.Green)]
    [TestCase(Status.Yellow)]
    [TestCase(Status.Red)]
    public void GetStatus_ReturnsCorrectStatus_WhenEquipmentHasJustBeenCreated(Status expected)
    {
        // Arrange
        string id = Guid.NewGuid().ToString();
        Equipment equipment = new(id, expected);
        _equipmentService.Create(equipment);
        
        // Act
        var actual = _equipmentService.GetStatus(id);

        // Assert
        Assert.That(actual, Is.EqualTo(expected));
    }

    [Test]
    public void GetStatus_ReturnsNull_WhenEquipmentIdDoesNotExist()
    {
        // Arrange
        string id = Guid.NewGuid().ToString();
        
        // Act
        var actual = _equipmentService.GetStatus(id);

        // Assert
        Assert.That(actual, Is.Null);
    }

    [Theory]
    [TestCase(Status.Green)]
    [TestCase(Status.Yellow)]
    [TestCase(Status.Red)]
    public void SetStatus_ChangesStatusOfEquipment(Status expected)
    {
        // Arrange
        string id = Guid.NewGuid().ToString();
        Status initialStatus = Status.Green;
        Equipment equipment = new(id, initialStatus);
        _equipmentService.Create(equipment);
        _equipmentService.SetStatus(id, expected);
        
        // Act
        Status? actual = _equipmentService.GetStatus(id);
        
        // Assert
        Assert.That(actual, Is.EqualTo(expected));
    }

    [Test]
    public void SetStatus_DoesNotThrow_WhenEquipmentIdDoesNotExist()
    {
        // Arrange
        string id = Guid.NewGuid().ToString();
        Status status = Status.Green;
        Action action = () => _equipmentService.SetStatus(id, status);
        
        // Act
        
        // Assert
        Assert.DoesNotThrow(action);
    }

    [Test]
    public void GetChanges_ReturnsAllChanges()
    {
        // Act
        Status[] statuses = [Status.Green, Status.Yellow, Status.Red, Status.Yellow, Status.Red, Status.Green];
        
        string id = Guid.NewGuid().ToString();
        Status initialStatus = Status.Green;
        Equipment equipment = new Equipment(id, initialStatus);
        _equipmentService.Create(equipment);
        
        foreach (var status in statuses)
        {
            _equipmentService.SetStatus(equipment.Id, status);
        }

        // Act
        IEnumerable<Status> changes = _equipmentService.GetChanges(equipment.Id).Select(c => c.Status);
        
        // Assert
        Assert.That(changes, Is.EquivalentTo(statuses.Prepend(initialStatus)));
    }
    
    [Test]
    public void GetEquipment_ReturnsCorrectEquipment()
    {
        // Arrange
        Equipment[] expected = [new("1", Status.Green), new("2", Status.Yellow), new("3", Status.Red)];
        _equipmentService.Create(expected[0]);
        _equipmentService.Create(expected[1]);
        _equipmentService.Create(expected[2]);
        
        // Act
        Equipment[] actual = _equipmentService.GetEquipments();

        // Assert
        Assert.That(actual, Is.EquivalentTo(expected));
    }

    [Test]
    public void CreateEquipment_StoresChange()
    {
        // Arrange
        string id = Guid.NewGuid().ToString();
        Equipment equipment = new(id, Status.Green);
        _equipmentService.Create(equipment);
        
        // Act
        StatusChange[] changes = _equipmentService.GetChanges(id);
        
        // Assert
        Assert.That(changes.Length, Is.EqualTo(1));
        Assert.That(changes[0].EquipmentId, Is.EqualTo(id));
        Assert.That(changes[0].Status, Is.EqualTo(Status.Green));
    }

    [Test]
    public void RemoveEquipment_RemovesEquipment()
    {
        // Arrange
        string id = Guid.NewGuid().ToString();
        Equipment equipment = new(id, Status.Green);
        _equipmentService.Create(equipment);
        
        // Act
        _equipmentService.Remove(id);
        Status? status = _equipmentService.GetStatus(id);
        
        // Assert
        Assert.That(status, Is.Null);
    }
}