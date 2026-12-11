using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Sales.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class ShiftCorrections : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<decimal>(
                name: "ClosingCountWas",
                schema: "sales",
                table: "shifts",
                type: "numeric(18,2)",
                precision: 18,
                scale: 2,
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "CorrectedAt",
                schema: "sales",
                table: "shifts",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "CorrectedBy",
                schema: "sales",
                table: "shifts",
                type: "character varying(64)",
                maxLength: 64,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "CorrectionReason",
                schema: "sales",
                table: "shifts",
                type: "character varying(500)",
                maxLength: 500,
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "OpeningFloatWas",
                schema: "sales",
                table: "shifts",
                type: "numeric(18,2)",
                precision: 18,
                scale: 2,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "VoidReason",
                schema: "sales",
                table: "cash_movements",
                type: "character varying(500)",
                maxLength: 500,
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "VoidedAt",
                schema: "sales",
                table: "cash_movements",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "VoidedBy",
                schema: "sales",
                table: "cash_movements",
                type: "character varying(64)",
                maxLength: 64,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "ClosingCountWas",
                schema: "sales",
                table: "shifts");

            migrationBuilder.DropColumn(
                name: "CorrectedAt",
                schema: "sales",
                table: "shifts");

            migrationBuilder.DropColumn(
                name: "CorrectedBy",
                schema: "sales",
                table: "shifts");

            migrationBuilder.DropColumn(
                name: "CorrectionReason",
                schema: "sales",
                table: "shifts");

            migrationBuilder.DropColumn(
                name: "OpeningFloatWas",
                schema: "sales",
                table: "shifts");

            migrationBuilder.DropColumn(
                name: "VoidReason",
                schema: "sales",
                table: "cash_movements");

            migrationBuilder.DropColumn(
                name: "VoidedAt",
                schema: "sales",
                table: "cash_movements");

            migrationBuilder.DropColumn(
                name: "VoidedBy",
                schema: "sales",
                table: "cash_movements");
        }
    }
}
