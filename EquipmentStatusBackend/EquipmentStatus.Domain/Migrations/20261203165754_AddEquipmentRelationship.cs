using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace EquipmentStatus.Migrations;

/// <inheritdoc />
public partial class _20261203165754_AddEquipmentRelationship : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateIndex(
            name: "IX_StatusChanges_EquipmentId",
            table: "StatusChanges",
            column: "EquipmentId");

        migrationBuilder.AddForeignKey(
            name: "FK_StatusChanges_Equipments_EquipmentId",
            table: "StatusChanges",
            column: "EquipmentId",
            principalTable: "Equipments",
            principalColumn: "Id",
            onDelete: ReferentialAction.Cascade);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropForeignKey(
            name: "FK_StatusChanges_Equipments_EquipmentId",
            table: "StatusChanges");

        migrationBuilder.DropIndex(
            name: "IX_StatusChanges_EquipmentId",
            table: "StatusChanges");
    }
}
