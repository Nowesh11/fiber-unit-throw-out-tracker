const { Client } = require("ldapts");

(async () => {
  const client = new Client({
    url: "ldaps://LDAPS.CORP.JABIL.ORG:636",
    timeout: 5000,
    connectTimeout: 5000,
    tlsOptions: { rejectUnauthorized: false },
  });

  try {
    await client.bind("4344926@corp.jabil.org", "Yarsendra@02");
    console.log("✅ LDAP SUCCESS");
    await client.unbind();
  } catch (err) {
    console.error("❌ LDAP FAILED:", err.message);
  }
})();