using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Inventory.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class VoidedCountsAndTransfers : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "VoidReason",
                schema: "inventory",
                table: "transfers",
                type: "character varying(500)",
                maxLength: 500,
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "VoidedAt",
                schema: "inventory",
                table: "transfers",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "VoidedBy",
                schema: "inventory",
                table: "transfers",
                type: "character varying(64)",
                maxLength: 64,
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "PricedOnEntry",
                schema: "inventory",
                table: "stock_movements",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<string>(
                name: "VoidReason",
                schema: "inventory",
                table: "stock_counts",
                type: "character varying(500)",
                maxLength: 500,
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "VoidedAt",
                schema: "inventory",
                table: "stock_counts",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "VoidedBy",
                schema: "inventory",
                table: "stock_counts",
                type: "character varying(64)",
                maxLength: 64,
                nullable: true);

            // What is known of the movements already written: a receipt and a
            // transfer arriving always came with a price of their own
            migrationBuilder.Sql("""
                UPDATE inventory.stock_movements SET "PricedOnEntry" = TRUE
                WHERE "Type" IN ('Purchase', 'TransferIn') AND "Quantity" > 0;
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "VoidReason",
                schema: "inventory",
                table: "transfers");

            migrationBuilder.DropColumn(
                name: "VoidedAt",
                schema: "inventory",
                table: "transfers");

            migrationBuilder.DropColumn(
                name: "VoidedBy",
                schema: "inventory",
                table: "transfers");

            migrationBuilder.DropColumn(
                name: "PricedOnEntry",
                schema: "inventory",
                table: "stock_movements");

            migrationBuilder.DropColumn(
                name: "VoidReason",
                schema: "inventory",
                table: "stock_counts");

            migrationBuilder.DropColumn(
                name: "VoidedAt",
                schema: "inventory",
                table: "stock_counts");

            migrationBuilder.DropColumn(
                name: "VoidedBy",
                schema: "inventory",
                table: "stock_counts");
        }
    }
}
