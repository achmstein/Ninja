using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Finance.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class LedgerCorrections : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "VoidReason",
                schema: "finance",
                table: "partner_entries",
                type: "character varying(500)",
                maxLength: 500,
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "VoidedAt",
                schema: "finance",
                table: "partner_entries",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "VoidedBy",
                schema: "finance",
                table: "partner_entries",
                type: "character varying(200)",
                maxLength: 200,
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "EditedAt",
                schema: "finance",
                table: "expenses",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "EditedBy",
                schema: "finance",
                table: "expenses",
                type: "character varying(200)",
                maxLength: 200,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "VoidReason",
                schema: "finance",
                table: "partner_entries");

            migrationBuilder.DropColumn(
                name: "VoidedAt",
                schema: "finance",
                table: "partner_entries");

            migrationBuilder.DropColumn(
                name: "VoidedBy",
                schema: "finance",
                table: "partner_entries");

            migrationBuilder.DropColumn(
                name: "EditedAt",
                schema: "finance",
                table: "expenses");

            migrationBuilder.DropColumn(
                name: "EditedBy",
                schema: "finance",
                table: "expenses");
        }
    }
}
