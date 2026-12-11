using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Catalog.API.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class MenuScanUndo : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "DeletedAt",
                table: "CatalogType",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "ImportId",
                table: "CatalogType",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "ImportId",
                table: "Catalog",
                type: "uuid",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "MenuImports",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    At = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    By = table.Column<string>(type: "text", nullable: true),
                    ItemCount = table.Column<int>(type: "integer", nullable: false),
                    UndoneAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_MenuImports", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Catalog_ImportId",
                table: "Catalog",
                column: "ImportId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "MenuImports");

            migrationBuilder.DropIndex(
                name: "IX_Catalog_ImportId",
                table: "Catalog");

            migrationBuilder.DropColumn(
                name: "DeletedAt",
                table: "CatalogType");

            migrationBuilder.DropColumn(
                name: "ImportId",
                table: "CatalogType");

            migrationBuilder.DropColumn(
                name: "ImportId",
                table: "Catalog");
        }
    }
}
