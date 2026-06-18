// app/api/settings/models/route.ts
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

export async function GET() {
  try {
    const result = await pool.query(
      `SELECT id, name, sort_order
       FROM fau_tracker.fau_models
       ORDER BY sort_order, name`
    );
    return Response.json(result.rows);
  } catch (err: any) {
    console.error("❌ [GET /api/settings/models]", err.message);
    return Response.json({ error: err.message || "Database error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const data = await safeJson(req);
    const name = String(data.name ?? "").trim();
    const sort_order = Number(data.sort_order) || 0;

    if (!name) return Response.json({ error: "Name is required" }, { status: 400 });

    const result = await pool.query(
      `INSERT INTO fau_tracker.fau_models (name, sort_order)
       VALUES ($1, $2) RETURNING *`,
      [name, sort_order]
    );
    return Response.json(result.rows[0], { status: 201 });
  } catch (err: any) {
    console.error("❌ [POST /api/settings/models]", err.message);
    if (err.code === "23505") return Response.json({ error: "Model already exists" }, { status: 409 });
    return Response.json({ error: err.message || "Database error" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const data = await safeJson(req);
    const id   = Number(data.id);
    const name = String(data.name ?? "").trim();

    if (!id)   return Response.json({ error: "ID is required" }, { status: 400 });
    if (!name) return Response.json({ error: "Name is required" }, { status: 400 });

    const result = await pool.query(
      `UPDATE fau_tracker.fau_models
       SET name = $1, sort_order = COALESCE($2, sort_order)
       WHERE id = $3 RETURNING *`,
      [name, data.sort_order ?? null, id]
    );
    if (result.rowCount === 0) return Response.json({ error: "Not found" }, { status: 404 });
    return Response.json(result.rows[0]);
  } catch (err: any) {
    console.error("❌ [PATCH /api/settings/models]", err.message);
    if (err.code === "23505") return Response.json({ error: "Model name already exists" }, { status: 409 });
    return Response.json({ error: err.message || "Database error" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const data = await safeJson(req);
    const id   = Number(data.id);

    if (!id) return Response.json({ error: "ID is required" }, { status: 400 });

    await pool.query(`DELETE FROM fau_tracker.fau_models WHERE id = $1`, [id]);
    return Response.json({ success: true });
  } catch (err: any) {
    console.error("❌ [DELETE /api/settings/models]", err.message);
    return Response.json({ error: err.message || "Database error" }, { status: 500 });
  }
}