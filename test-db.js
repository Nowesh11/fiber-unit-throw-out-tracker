const { Pool } = require("pg");

const pool = new Pool({
  user:     "rtdfuser",
  host:     "10.126.175.55",
  database: "rtdf",
  password: "Jabil@RTDF2025",
  port:     5432,
  // ssl: { rejectUnauthorized: false }, // if needed
});

(async () => {
  try {
    const result = await pool.query("SELECT NOW()");
    console.log("✅ DB SUCCESS:", result.rows[0]);
  } catch (err) {
    console.error("❌ DB FAILED:", err.message);
  } finally {
    await pool.end();
  }
})();