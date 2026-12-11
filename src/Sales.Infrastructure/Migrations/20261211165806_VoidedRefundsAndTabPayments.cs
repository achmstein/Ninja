using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Sales.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class VoidedRefundsAndTabPayments : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "VoidReason",
                schema: "sales",
                table: "tab_payments",
                type: "character varying(500)",
                maxLength: 500,
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "VoidedAt",
                schema: "sales",
                table: "tab_payments",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "VoidedBy",
                schema: "sales",
                table: "tab_payments",
                type: "character varying(64)",
                maxLength: 64,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "VoidReason",
                schema: "sales",
                table: "refunds",
                type: "character varying(500)",
                maxLength: 500,
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "VoidedAt",
                schema: "sales",
                table: "refunds",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "VoidedBy",
                schema: "sales",
                table: "refunds",
                type: "character varying(64)",
                maxLength: 64,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "VoidReason",
                schema: "sales",
                table: "tab_payments");

            migrationBuilder.DropColumn(
                name: "VoidedAt",
                schema: "sales",
                table: "tab_payments");

            migrationBuilder.DropColumn(
                name: "VoidedBy",
                schema: "sales",
                table: "tab_payments");

            migrationBuilder.DropColumn(
                name: "VoidReason",
                schema: "sales",
                table: "refunds");

            migrationBuilder.DropColumn(
                name: "VoidedAt",
                schema: "sales",
                table: "refunds");

            migrationBuilder.DropColumn(
                name: "VoidedBy",
                schema: "sales",
                table: "refunds");
        }
    }
}
