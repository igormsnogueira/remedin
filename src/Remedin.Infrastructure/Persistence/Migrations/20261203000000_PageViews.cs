using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Remedin.Infrastructure.Persistence.Migrations;

[DbContext(typeof(RemedinDbContext))]
[Migration("20261203000000_PageViews")]
public partial class PageViews : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.Sql("""
            CREATE TABLE page_views (
                id          bigint      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
                occurred_at timestamptz NOT NULL,
                page        text        NOT NULL,
                session_id  uuid        NOT NULL,
                state       char(2),
                device      text        NOT NULL
            );

            CREATE INDEX ix_page_views_occurred_at ON page_views (occurred_at DESC);
            """);
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.Sql("DROP TABLE IF EXISTS page_views;");
    }
}
