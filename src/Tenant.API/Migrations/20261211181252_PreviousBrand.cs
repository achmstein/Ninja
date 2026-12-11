using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Ninja.Tenant.API.Migrations
{
    /// <inheritdoc />
    public partial class PreviousBrand : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "PreviousImages",
                table: "Tenants",
                type: "jsonb",
                nullable: false,
                // An empty string is not JSON: a live row would refuse the column
                defaultValue: "{}");

            migrationBuilder.AddColumn<string>(
                name: "PreviousLook",
                table: "Tenants",
                type: "text",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "PreviousImages",
                table: "Tenants");

            migrationBuilder.DropColumn(
                name: "PreviousLook",
                table: "Tenants");
        }
    }
}
