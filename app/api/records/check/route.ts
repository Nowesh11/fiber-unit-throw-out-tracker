// app/api/records/check/route.ts
import { pool } from "../../../../lib/db";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const fiber_id = searchParams.get("fiber_id")?.trim();

    if (!fiber_id) {
      return Response.json({ exists: false });
    }

    let result;

    try {
      result = await pool.query(
        `SELECT
           id,
           fiber_id,
           model,
           machine,
           status_color,
           COALESCE(attempt_no, 1) AS attempt_no,
           recorded_at,
           updated_at
         FROM fau_tracker.throw_records
         WHERE LOWER(fiber_id) = LOWER($1)
         ORDER BY COALESCE(attempt_no, 1) DESC, updated_at DESC NULLS LAST, recorded_at DESC NULLS LAST, id DESC
         LIMIT 1`,
        [fiber_id]
      );
    } catch (err1: any) {
      if (err1.code === "42703") {
        try {
          result = await pool.query(
            `SELECT
               id,
               fiber_id,
               NULL::text AS model,
               machine,
               status_color,
               COALESCE(attempt_no, 1) AS attempt_no,
               recorded_at,
               updated_at
             FROM fau_tracker.throw_records
             WHERE LOWER(fiber_id) = LOWER($1)
             ORDER BY COALESCE(attempt_no, 1) DESC, updated_at DESC NULLS LAST, recorded_at DESC NULLS LAST, id DESC
             LIMIT 1`,
            [fiber_id]
          );
        } catch (err2: any) {
          if (err2.code === "42703") {
            result = await pool.query(
              `SELECT
                 id,
                 fiber_id,
                 NULL::text AS model,
                 machine,
                 status_color,
                 1 AS attempt_no,
                 recorded_at,
                 updated_at
               FROM fau_tracker.throw_records
               WHERE LOWER(fiber_id) = LOWER($1)
               ORDER BY updated_at DESC NULLS LAST, recorded_at DESC NULLS LAST, id DESC
               LIMIT 1`,
              [fiber_id]
            );
          } else {
            throw err2;
          }
        }
      } else {
        throw err1;
      }
    }

    if ((result.rowCount ?? 0) > 0) {
      return Response.json({
        exists: true,
        record: result.rows[0],
      });
    }

    return Response.json({ exists: false });
  } catch (err: any) {
    console.error("❌ [GET /api/records/check]", err.message);
    return Response.json(
      { exists: false, error: err.message || "Database error" },
      { status: 500 }
    );
  }
}