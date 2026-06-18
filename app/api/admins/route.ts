import { pool } from "../../../lib/db";

function norm(v: unknown) {
  return String(v ?? "").trim();
}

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
    const r = await pool.query(
      `SELECT id, nt_login, emp_name, employee_id, added_by, created_at,
              COALESCE(role_type, 'admin') AS role_type
       FROM fau_tracker.admin_roles
       ORDER BY created_at DESC`
    );
    return Response.json(r.rows);
  } catch (e: any) {
    console.error("❌ [GET /api/admins]", e);
    return Response.json({ error: e?.message || "Database error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const d = await safeJson(req);

    const nt_login    = norm(d.nt_login)    || null;
    const employee_id = norm(d.employee_id) || null;
    const emp_name    = norm(d.emp_name)    || nt_login || employee_id || null;
    const added_by    = norm(d.added_by)    || null;
    const role_type   = norm(d.role_type)   || "admin"; // "admin" | "superadmin"

    if (!nt_login && !employee_id) {
      return Response.json(
        { error: "Either nt_login or employee_id is required" },
        { status: 400 }
      );
    }

    const dup = await pool.query(
      `SELECT id FROM fau_tracker.admin_roles
       WHERE ($1::text IS NOT NULL AND LOWER(COALESCE(nt_login,'')) = LOWER($1))
          OR ($2::text IS NOT NULL AND LOWER(COALESCE(employee_id,'')) = LOWER($2))
       LIMIT 1`,
      [nt_login, employee_id]
    );

    if ((dup.rowCount ?? 0) > 0) {
      return Response.json({ error: "Admin already exists" }, { status: 409 });
    }

    const r = await pool.query(
      `INSERT INTO fau_tracker.admin_roles
         (nt_login, emp_name, employee_id, added_by, role_type)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [nt_login, emp_name, employee_id, added_by, role_type]
    );

    return Response.json(r.rows[0], { status: 201 });
  } catch (e: any) {
    console.error("❌ [POST /api/admins]", e);
    return Response.json({ error: e?.message || "Database error" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const d = await safeJson(req);

    const id = d.id !== undefined && d.id !== null && d.id !== "" ? Number(d.id) : null;
    if (!id || Number.isNaN(id)) {
      return Response.json({ error: "id is required" }, { status: 400 });
    }

    const emp_name    = norm(d.emp_name)    || null;
    const employee_id = norm(d.employee_id) || null;
    const role_type   = norm(d.role_type)   || "admin";

    if (employee_id) {
      const dup = await pool.query(
        `SELECT id FROM fau_tracker.admin_roles
         WHERE LOWER(COALESCE(employee_id,'')) = LOWER($1)
           AND id <> $2 LIMIT 1`,
        [employee_id, id]
      );
      if ((dup.rowCount ?? 0) > 0) {
        return Response.json({ error: "Another admin already uses this employee_id" }, { status: 409 });
      }
    }

    const r = await pool.query(
      `UPDATE fau_tracker.admin_roles
       SET emp_name = $1, employee_id = $2, role_type = $3
       WHERE id = $4
       RETURNING *`,
      [emp_name, employee_id, role_type, id]
    );

    if ((r.rowCount ?? 0) === 0) {
      return Response.json({ error: "Admin not found" }, { status: 404 });
    }

    return Response.json(r.rows[0]);
  } catch (e: any) {
    console.error("❌ [PATCH /api/admins]", e);
    return Response.json({ error: e?.message || "Database error" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const d = await safeJson(req);
    const id = d.id !== undefined && d.id !== null && d.id !== "" ? Number(d.id) : null;
    if (!id || Number.isNaN(id)) {
      return Response.json({ error: "id is required" }, { status: 400 });
    }

    const r = await pool.query(
      `DELETE FROM fau_tracker.admin_roles WHERE id = $1 RETURNING nt_login, employee_id`,
      [id]
    );

    if ((r.rowCount ?? 0) === 0) {
      return Response.json({ error: "Admin not found" }, { status: 404 });
    }

    return Response.json({
      message: `Removed: ${r.rows[0].nt_login || r.rows[0].employee_id || id}`,
    });
  } catch (e: any) {
    console.error("❌ [DELETE /api/admins]", e);
    return Response.json({ error: e?.message || "Database error" }, { status: 500 });
  }
}