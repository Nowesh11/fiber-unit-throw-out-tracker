import { pool } from "../../../../lib/db";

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

type RouteContext = { params: Promise<{ id: string }> };

export async function DELETE(req: Request, context: RouteContext) {
  try {
    const params = await context.params;
    const id = Number(params.id);

    if (!id || Number.isNaN(id)) {
      return Response.json({ error: "Invalid id" }, { status: 400 });
    }

    const body = await safeJson(req);
    const deleted_by = norm(body?.deleted_by) || "unknown";

    const result = await pool.query(
      `UPDATE fau_tracker.throw_records
       SET status = 0,
           deleted_by = $1,
           deleted_at = NOW(),
           updated_at = NOW()
       WHERE id = $2
       RETURNING id`,
      [deleted_by, id]
    );

    if ((result.rowCount ?? 0) === 0) {
      return Response.json({ error: "Record not found" }, { status: 404 });
    }

    return Response.json({ success: true, message: "Soft deleted" });
  } catch (err: any) {
    console.error("❌ [DELETE /api/records/[id]]", err);
    // ✅ Return full error details so we can see what's wrong
    return Response.json(
      {
        error: err?.message || "Database error",
        code: err?.code,
        detail: err?.detail,
        hint: err?.hint,
        stack: err?.stack,
      },
      { status: 500 }
    );
  }
}

export async function PUT(req: Request, context: RouteContext) {
  try {
    const params = await context.params;
    const id = Number(params.id);

    if (!id || Number.isNaN(id)) {
      return Response.json({ error: "Invalid id" }, { status: 400 });
    }

    const data = await safeJson(req);

    const fiber_id         = norm(data.fiber_id)          || null;
    const model            = norm(data.model)             || null;
    const machine          = norm(data.machine)           || null;
    const operator         = norm(data.operator)          || null;
    const operator_id      = norm(data.operator_id)       || null;
    const reason_for_throw = norm(data.reason_for_throw)  || null;
    const status_color     = norm(data.status_color)      || null;
    const remarks          = norm(data.remarks)           || null;

    const attempt_no =
      data.attempt_no !== undefined && data.attempt_no !== null && data.attempt_no !== ""
        ? Number(data.attempt_no) : null;

    const throw_count =
      data.throw_count !== undefined && data.throw_count !== null && data.throw_count !== ""
        ? Number(data.throw_count) : 1;

    if (!model)            return Response.json({ error: "Model is required" }, { status: 400 });
    if (!machine)          return Response.json({ error: "Machine is required" }, { status: 400 });
    if (!reason_for_throw) return Response.json({ error: "Reason is required" }, { status: 400 });
    if (!status_color)     return Response.json({ error: "Status is required" }, { status: 400 });

    if (reason_for_throw === "Other" && !remarks) {
      return Response.json(
        { error: "Remarks is required when reason is 'Other'" },
        { status: 400 }
      );
    }

    const result = await pool.query(
      `UPDATE fau_tracker.throw_records
       SET fiber_id         = COALESCE($1, fiber_id),
           model            = $2,
           machine          = $3,
           operator         = $4,
           operator_id      = $5,
           reason_for_throw = $6,
           status_color     = $7,
           remarks          = $8,
           attempt_no       = COALESCE($9, attempt_no),
           throw_count      = COALESCE($10, throw_count, 1),
           updated_at       = NOW()
       WHERE id = $11
       RETURNING *`,
      [fiber_id, model, machine, operator, operator_id,
       reason_for_throw, status_color, remarks,
       attempt_no, throw_count, id]
    );

    if ((result.rowCount ?? 0) === 0) {
      return Response.json({ error: "Record not found" }, { status: 404 });
    }

    return Response.json(result.rows[0]);
  } catch (err: any) {
    console.error("❌ [PUT /api/records/[id]]", err);
    // ✅ Return full error details so we can see what's wrong
    return Response.json(
      {
        error: err?.message || "Database error",
        code: err?.code,
        detail: err?.detail,
        hint: err?.hint,
        stack: err?.stack,
      },
      { status: 500 }
    );
  }
}

