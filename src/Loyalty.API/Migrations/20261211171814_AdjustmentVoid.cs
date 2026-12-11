using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Loyalty.API.Migrations
{
    /// <inheritdoc />
    public partial class AdjustmentVoid : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "CreatedBy",
                table: "PointsTransactions",
                type: "character varying(200)",
                maxLength: 200,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "VoidReason",
                table: "PointsTransactions",
                type: "character varying(500)",
                maxLength: 500,
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "VoidedAt",
                table: "PointsTransactions",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "VoidedBy",
                table: "PointsTransactions",
                type: "character varying(200)",
                maxLength: 200,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "CreatedBy",
                table: "PointsTransactions");

            migrationBuilder.DropColumn(
                name: "VoidReason",
                table: "PointsTransactions");

            migrationBuilder.DropColumn(
                name: "VoidedAt",
                table: "PointsTransactions");

            migrationBuilder.DropColumn(
                name: "VoidedBy",
                table: "PointsTransactions");
        }
    }
}
