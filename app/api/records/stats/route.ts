import { pool } from "../../../../lib/db";

export async function GET() {
  try {
    const result = await pool.query(`
      SELECT
        COUNT(*)                                                                    AS total,
        COUNT(*) FILTER (WHERE status_color = 'Red')                               AS red_count,
        COUNT(*) FILTER (WHERE status_color = 'Green')                             AS green_count,
        COUNT(*) FILTER (WHERE status_color = 'Blue')                              AS blue_count,
        COUNT(*) FILTER (
          WHERE recorded_at::timestamptz AT TIME ZONE 'Asia/Kuala_Lumpur' >= 
                (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kuala_Lumpur')::date
        )                                                                           AS today_count
      FROM fau_tracker.throw_records
      WHERE status = 1
    `);

    const row = result.rows[0];
    return Response.json({
      total:      parseInt(row.total      ?? "0"),
      redCount:   parseInt(row.red_count  ?? "0"),
      greenCount: parseInt(row.green_count?? "0"),
      blueCount:  parseInt(row.blue_count ?? "0"),
      todayCount: parseInt(row.today_count?? "0"),
    });
  } catch (err: any) {
    console.error("❌ [GET /api/records/stats]", err.message);
    return Response.json(
      { error: err.message || "Database error" },
      { status: 500 }
    );
  }
}