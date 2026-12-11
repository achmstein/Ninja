using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Inventory.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class LedgerReferencePerBranch : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_stock_movements_Reference_StockItemId",
                schema: "inventory",
                table: "stock_movements");

            migrationBuilder.CreateIndex(
                name: "IX_stock_movements_Reference_StockItemId_BranchId",
                schema: "inventory",
                table: "stock_movements",
                columns: new[] { "Reference", "StockItemId", "BranchId" },
                unique: true,
                filter: "\"Reference\" IS NOT NULL");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_stock_movements_Reference_StockItemId_BranchId",
                schema: "inventory",
                table: "stock_movements");

            migrationBuilder.CreateIndex(
                name: "IX_stock_movements_Reference_StockItemId",
                schema: "inventory",
                table: "stock_movements",
                columns: new[] { "Reference", "StockItemId" },
                unique: true,
                filter: "\"Reference\" IS NOT NULL");
        }
    }
}
