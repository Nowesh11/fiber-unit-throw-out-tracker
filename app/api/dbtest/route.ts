// FILEPATH: app/api/dbtest/route.ts
// Visit http://localhost:3001/api/dbtest — tells you exactly which host works
import { Pool } from "pg";

const HOSTS_TO_TRY = [
  "MSI-SERVER",
  "localhost",
  "127.0.0.1",
  "10.126.90.100",
];

async function tryConnect(host: string) {
  const p = new Pool({
    user: "msiuser",
    host,
    database: "MSI",
    password: "MSI@2025!",
    port: 5432,
    connectionTimeoutMillis: 3000,
    options: "-c search_path=fau_tracker,public",
  });
  try {
    const client = await p.connect();
    const res = await client.query(
      "SELECT current_database() as db, current_schema() as schema"
    );
    client.release();
    await p.end();
    return { success: true, host, db: res.rows[0].db, schema: res.rows[0].schema };
  } catch (err: any) {
    await p.end().catch(() => {});
    return { success: false, host, error: err.message, code: err.code };
  }
}

export async function GET() {
  const results = await Promise.all(HOSTS_TO_TRY.map(tryConnect));
  const working = results.find(r => r.success);

  return Response.json({
    verdict: working
      ? `✅ SUCCESS — update lib/db.ts host to: "${working.host}"`
      : "❌ ALL FAILED — check pgAdmin → right-click server → Properties → Connection tab",
    use_this_host: working?.host ?? null,
    all_results: results,
  });
}