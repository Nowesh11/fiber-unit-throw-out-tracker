import { pool } from "../../../lib/db";

export async function GET() {
  try {
    const result = await pool.query(
      `SELECT
         id,
         fiber_id,
         model,
         machine,
         operator,
         operator_id,
         reason_for_throw,
         status_color,
         remarks,
         COALESCE(throw_count, 1) AS throw_count,
         COALESCE(attempt_no, 1) AS attempt_no,
         deleted_by,
         deleted_at,
         recorded_at,
         updated_at
       FROM fau_tracker.throw_records
       WHERE status = 0
       ORDER BY deleted_at DESC, id DESC`
    );

    return Response.json(result.rows);

  } catch (err: any) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}