const express = require("express");
const router = express.Router();
const pg = require("../db/pgConnection");

// Get client (already exists)
router.get("/", async (req, res) => {
  if (!req.session.userId) {
    return res.status(401).send("Not logged in");
  }

  try {
    const result = await pg.query(
      "SELECT * FROM clients WHERE user_id = $1",
      [req.session.userId]
    );

    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).send("Database error");
  }
});

// ✅ ADD THIS ROUTE BELOW
router.post("/integrations/google-analytics", async (req, res) => {
  if (!req.session.userId) {
    return res.status(401).json({ error: "Not logged in" });
  }

  const { propertyId } = req.body;
  if (!propertyId) {
    return res.status(400).json({ error: "GA Property ID is required" });
  }

  try {
    // 🔑 ENSURE CLIENT EXISTS
    await ensureClientForUser(req.session.userId);

    // 🔑 NOW UPDATE WILL ACTUALLY WORK
    await pg.query(
      "UPDATE clients SET ga_property_id = $1 WHERE user_id = $2",
      [propertyId, req.session.userId]
    );

    res.json({ success: true });
  } catch (err) {
    console.error("GA integration error:", err);
    res.status(500).json({ error: "Failed to save GA integration" });
  }
});
// Get GA connection status
router.get("/ga-status", async (req, res) => {
  if (!req.session.userId) {
    return res.status(401).json({ error: "Not logged in" });
  }

  try {
    // 🔑 ENSURE CLIENT EXISTS
    await ensureClientForUser(req.session.userId);

    const result = await pg.query(
      "SELECT ga_property_id FROM clients WHERE user_id = $1",
      [req.session.userId]
    );

    const connected = Boolean(result.rows[0]?.ga_property_id);
    res.json({ connected });
  } catch (err) {
    console.error("GA status error:", err);
    res.status(500).json({ error: "Failed to fetch GA status" });
  }
});
async function ensureClientForUser(userId) {
  const existing = await pg.query(
    "SELECT id FROM clients WHERE user_id = $1",
    [userId]
  );

  if (existing.rows.length === 0) {
    await pg.query(
      "INSERT INTO clients (user_id, name) VALUES ($1, 'Default Client')",
      [userId]
    );
  }
}


module.exports = router;
