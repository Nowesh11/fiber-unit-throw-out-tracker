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

export async function DELETE(req: Request) {
  try {
    const body = await safeJson(req); // ✅ fixed from req.json()
    const id = Number(body?.id);

    if (!id || Number.isNaN(id)) {
      return Response.json({ error: "Invalid id" }, { status: 400 });
    }

    const result = await pool.query(
      `DELETE FROM fau_tracker.throw_records WHERE id = $1 RETURNING id`,
      [id]
    );

    if ((result.rowCount ?? 0) === 0) {
      return Response.json({ error: "Record not found" }, { status: 404 });
    }

    return Response.json({ success: true });
  } catch (err: any) {
    console.error("❌ [DELETE /api/records/permanent]", err);
    return Response.json(
      { error: err?.message || "Database error" },
      { status: 500 }
    );
  }
}