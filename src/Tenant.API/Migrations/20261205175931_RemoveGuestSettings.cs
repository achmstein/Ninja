using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Ninja.Tenant.API.Migrations
{
    /// <inheritdoc />
    public partial class RemoveGuestSettings : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "GuestOrdersAnywhere",
                table: "Tenants");

            migrationBuilder.DropColumn(
                name: "RequireSignInForDelivery",
                table: "Branches");

            migrationBuilder.DropColumn(
                name: "RequireSignInForTableOrders",
                table: "Branches");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "GuestOrdersAnywhere",
                table: "Tenants",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "RequireSignInForDelivery",
                table: "Branches",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "RequireSignInForTableOrders",
                table: "Branches",
                type: "boolean",
                nullable: false,
                defaultValue: false);
        }
    }
}
