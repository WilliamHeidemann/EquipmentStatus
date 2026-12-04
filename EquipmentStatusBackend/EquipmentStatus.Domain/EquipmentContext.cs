using Microsoft.EntityFrameworkCore;

namespace EquipmentStatus;

public class EquipmentContext : DbContext
{
    public DbSet<Equipment> Equipments => Set<Equipment>();
    public DbSet<StatusChange> StatusChanges => Set<StatusChange>();

    private string DbPath { get; }

    public EquipmentContext(DbContextOptions<EquipmentContext> options)
        : base(options)
    {
        DbPath = string.Empty;
    }

    public EquipmentContext()
    {
        var folder = Environment.SpecialFolder.LocalApplicationData;
        var path = Environment.GetFolderPath(folder);
        DbPath = Path.Join(path, "equipment.db");
    }

    protected override void OnConfiguring(DbContextOptionsBuilder options)
    {
        if (!options.IsConfigured)
            options.UseSqlite($"Data Source={DbPath}");
    }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<StatusChange>()
            .HasOne<Equipment>()
            .WithMany()
            .HasForeignKey(x => x.EquipmentId);
    }
}