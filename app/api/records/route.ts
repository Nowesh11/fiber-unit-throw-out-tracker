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

// AFTER
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const limit        = parseInt(searchParams.get("limit")  ?? "") || 50;
    const search       = searchParams.get("search")       ?? "";
    const statusFilter = searchParams.get("status")       ?? "All";
    const modelFilter  = searchParams.get("model")        ?? "All";
    const dateFilter   = searchParams.get("date")         ?? "";
    const periodFilter = searchParams.get("period")       ?? "Daily";

    const conditions: string[] = ["status = 1"];
    const params: unknown[]    = [];

    // ── Status filter ──────────────────────────────────────────
    if (statusFilter && statusFilter !== "All") {
      params.push(statusFilter);
      conditions.push(`status_color = $${params.length}`);
    }

    // ── Model filter ───────────────────────────────────────────
    if (modelFilter && modelFilter !== "All") {
      params.push(modelFilter);
      conditions.push(`model = $${params.length}`);
    }

    // ── Date / Period filter ───────────────────────────────────
    if (dateFilter) {
      if (periodFilter === "Daily") {
        params.push(dateFilter);
        conditions.push(
          `(recorded_at AT TIME ZONE 'Asia/Kuala_Lumpur')::date = $${params.length}::date`
        );
      } else if (periodFilter === "Weekly") {
        // Get Monday of the selected week
        params.push(dateFilter);
        conditions.push(`
          (recorded_at AT TIME ZONE 'Asia/Kuala_Lumpur')::date
          BETWEEN (
            $${params.length}::date - EXTRACT(DOW FROM $${params.length}::date)::int + 1
          )
          AND (
            $${params.length}::date - EXTRACT(DOW FROM $${params.length}::date)::int + 7
          )
        `);
      } else if (periodFilter === "Monthly") {
        params.push(dateFilter);
        conditions.push(`
          EXTRACT(YEAR  FROM (recorded_at AT TIME ZONE 'Asia/Kuala_Lumpur')) =
          EXTRACT(YEAR  FROM $${params.length}::date)
          AND
          EXTRACT(MONTH FROM (recorded_at AT TIME ZONE 'Asia/Kuala_Lumpur')) =
          EXTRACT(MONTH FROM $${params.length}::date)
        `);
      }
    }

    // ── Search filter (fiber_id, operator, machine, remarks) ───
    if (search) {
      params.push(`%${search.toLowerCase()}%`);
      const p = params.length;
      conditions.push(`(
        LOWER(fiber_id)          LIKE $${p} OR
        LOWER(COALESCE(operator,''))  LIKE $${p} OR
        LOWER(COALESCE(machine,''))   LIKE $${p} OR
        LOWER(COALESCE(model,''))     LIKE $${p} OR
        LOWER(COALESCE(remarks,''))   LIKE $${p} OR
        LOWER(COALESCE(operator_id,'')) LIKE $${p} OR
        LOWER(COALESCE(reason_for_throw,'')) LIKE $${p} OR
        LOWER(COALESCE(status_color,''))     LIKE $${p}
      )`);
    }

    const whereClause = conditions.join(" AND ");

    // ── Get total count matching filters (for the info banner) ─
    const countResult = await pool.query(
      `SELECT COUNT(*) AS total FROM fau_tracker.throw_records WHERE ${whereClause}`,
      params
    );
    const totalMatching = parseInt(countResult.rows[0].total ?? "0");

    // ── Get limited rows ───────────────────────────────────────
    params.push(limit);
    const dataResult = await pool.query(
      `SELECT
        id, fiber_id, model, machine, operator, operator_id,
        reason_for_throw, status_color, remarks,
        COALESCE(throw_count, 1) AS throw_count,
        COALESCE(attempt_no,  1) AS attempt_no,
        recorded_at, updated_at
      FROM fau_tracker.throw_records
      WHERE ${whereClause}
      ORDER BY recorded_at DESC, id DESC
      LIMIT $${params.length}`,
      params
    );

    return Response.json({
      rows:          dataResult.rows,
      totalMatching,
      limit,
    });

  } catch (err: any) {
    console.error("❌ [GET /api/records]", err.message);
    return Response.json({ error: err.message || "Database error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const data = await safeJson(req); // ✅ fixed from req.json()

    const fiber_id        = norm(data.fiber_id);
    const model           = norm(data.model)           || null;
    const machine         = norm(data.machine)         || null;
    const operator        = norm(data.operator)        || null;
    const operator_id     = norm(data.operator_id)     || null;
    const reason_for_throw= norm(data.reason_for_throw)|| null;
    const status_color    = norm(data.status_color)    || null;
    const remarks         = norm(data.remarks)         || null;
    const attempt_no      = Number(data.attempt_no)    || 1;
    const throw_count     = Number(data.throw_count)   || 1;

    if (!fiber_id)         return Response.json({ error: "fiber_id is required" }, { status: 400 });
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

    const exists = await pool.query(
      `SELECT id FROM fau_tracker.throw_records
       WHERE LOWER(fiber_id) = LOWER($1)
       ORDER BY COALESCE(attempt_no,1) DESC LIMIT 1`,
      [fiber_id]
    );

    if ((exists.rowCount ?? 0) > 0) {
      return Response.json({ error: "DUPLICATE" }, { status: 409 });
    }

    const result = await pool.query(
      `INSERT INTO fau_tracker.throw_records
        (fiber_id, model, machine, operator, operator_id,
         reason_for_throw, status_color, remarks, attempt_no, throw_count, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,1)
       RETURNING *`,
      [fiber_id, model, machine, operator, operator_id,
       reason_for_throw, status_color, remarks, attempt_no, throw_count]
    );

    return Response.json(result.rows[0], { status: 201 });
  } catch (err: any) {
    console.error("❌ [POST /api/records]", err.message);
    return Response.json({ error: err.message || "Database error" }, { status: 500 });
  }
}