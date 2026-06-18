import { pool } from "../../../../lib/db";

async function safeJson(req: Request) {
  try {
    const text = await req.text();
    if (!text || !text.trim()) return {};
    return JSON.parse(text);
  } catch {
    return {};
  }
}

export async function POST(req: Request) {
  try {
    const body = await safeJson(req); // ✅ fixed from req.json()
    const id = Number(body?.id);

    if (!id || Number.isNaN(id)) {
      return Response.json({ error: "Invalid id" }, { status: 400 });
    }

    const result = await pool.query(
      `UPDATE fau_tracker.throw_records
       SET status = 1,
           deleted_by = NULL,
           deleted_at = NULL,
           updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [id]
    );

    if ((result.rowCount ?? 0) === 0) {
      return Response.json({ error: "Record not found" }, { status: 404 });
    }

    return Response.json({ success: true, record: result.rows[0] });
  } catch (err: any) {
    console.error("❌ [POST /api/records/restore]", err);
    return Response.json(
      { error: err?.message || "Database error" },
      { status: 500 }
    );
  }
}