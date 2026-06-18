// app/api/export/route.ts
import { pool } from "../../../lib/db";
import { Parser } from "json2csv";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);

    const search = String(searchParams.get("search") || "").trim().toLowerCase();
    const status = String(searchParams.get("status") || "All").trim();
    const date = String(searchParams.get("date") || "").trim();
    const period = String(searchParams.get("period") || "Daily").trim();
    const model = String(searchParams.get("model") || "All").trim();

    const conditions: string[] = [];
    const values: any[] = [];

    if (search) {
      values.push(`%${search}%`);
      const idx = values.length;
      conditions.push(`
        (
          LOWER(COALESCE(fiber_id, '')) LIKE $${idx}
          OR LOWER(COALESCE(model, '')) LIKE $${idx}
          OR LOWER(COALESCE(machine, '')) LIKE $${idx}
          OR LOWER(COALESCE(operator, '')) LIKE $${idx}
          OR LOWER(COALESCE(operator_id, '')) LIKE $${idx}
          OR LOWER(COALESCE(reason_for_throw, '')) LIKE $${idx}
          OR LOWER(COALESCE(status_color, '')) LIKE $${idx}
          OR LOWER(COALESCE(remarks, '')) LIKE $${idx}
        )
      `);
    }

    if (status && status !== "All") {
      values.push(status);
      conditions.push(`status_color = $${values.length}`);
    }

    if (model && model !== "All") {
      values.push(model);
      conditions.push(`model = $${values.length}`);
    }

    if (date) {
      if (period === "Daily") {
        values.push(date);
        conditions.push(`recorded_at::date = $${values.length}::date`);
      } else if (period === "Weekly") {
        values.push(date);
        conditions.push(
          `DATE_TRUNC('week', recorded_at) = DATE_TRUNC('week', $${values.length}::date)`
        );
      } else if (period === "Monthly") {
        values.push(date);
        conditions.push(
          `DATE_TRUNC('month', recorded_at) = DATE_TRUNC('month', $${values.length}::date)`
        );
      }
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    let result;

    try {
      result = await pool.query(
        `
        SELECT
          id,
          fiber_id,
          model,
          machine,
          operator,
          operator_id,
          reason_for_throw,
          status_color,
          remarks,
          recorded_at,
          updated_at,
          COALESCE(attempt_no, 1) AS attempt_no
        FROM fau_tracker.throw_records
        ${whereClause}
        ORDER BY recorded_at DESC, id DESC
        `,
        values
      );
    } catch (err1: any) {
      if (err1.code === "42703") {
        try {
          const fallbackConditions = conditions.map((c) =>
            c.replace(/LOWER\(COALESCE\(model, ''\)\) LIKE \$\d+/g, "FALSE")
             .replace(/model = \$\d+/g, "FALSE")
          );

          const fallbackWhereClause =
            fallbackConditions.length > 0
              ? `WHERE ${fallbackConditions.join(" AND ")}`
              : "";

          result = await pool.query(
            `
            SELECT
              id,
              fiber_id,
              NULL::text AS model,
              machine,
              operator,
              operator_id,
              reason_for_throw,
              status_color,
              remarks,
              recorded_at,
              updated_at,
              COALESCE(attempt_no, 1) AS attempt_no
            FROM fau_tracker.throw_records
            ${fallbackWhereClause}
            ORDER BY recorded_at DESC, id DESC
            `,
            values
          );
        } catch (err2: any) {
          if (err2.code === "42703") {
            const fallbackConditions = conditions.map((c) =>
              c.replace(/LOWER\(COALESCE\(model, ''\)\) LIKE \$\d+/g, "FALSE")
               .replace(/model = \$\d+/g, "FALSE")
            );

            const fallbackWhereClause =
              fallbackConditions.length > 0
                ? `WHERE ${fallbackConditions.join(" AND ")}`
                : "";

            result = await pool.query(
              `
              SELECT
                id,
                fiber_id,
                NULL::text AS model,
                machine,
                operator,
                operator_id,
                reason_for_throw,
                status_color,
                remarks,
                recorded_at,
                updated_at,
                1 AS attempt_no
              FROM fau_tracker.throw_records
              ${fallbackWhereClause}
              ORDER BY recorded_at DESC, id DESC
              `,
              values
            );
          } else {
            throw err2;
          }
        }
      } else {
        throw err1;
      }
    }

    const rows = result.rows;

    const parser = new Parser({
      fields: [
        "id",
        "fiber_id",
        "model",
        "machine",
        "operator",
        "operator_id",
        "reason_for_throw",
        "status_color",
        "remarks",
        "recorded_at",
        "updated_at",
        "attempt_no",
      ],
    });

    const csv =
      rows.length > 0
        ? parser.parse(rows)
        : "id,fiber_id,model,machine,operator,operator_id,reason_for_throw,status_color,remarks,recorded_at,updated_at,attempt_no";

    const filename = `fau_records_${new Date().toISOString().slice(0, 10)}.csv`;

    return new Response(csv, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (err: any) {
    console.error("❌ [GET /api/export]", err.message);
    return Response.json(
      { error: err.message || "Database error" },
      { status: 500 }
    );
  }
}