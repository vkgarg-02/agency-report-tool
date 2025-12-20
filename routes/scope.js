const express = require("express");
const router = express.Router();
const pg = require("../db/pgConnection");
const auth = require("../middleware/auth");
const planGate = require("../middleware/plan");

/**
 * GET scope creep items for a report
 * AGENCY ONLY
 */
router.get(
  "/:reportId",
  auth,
  planGate("agency"),
  async (req, res) => {
    const reportId = req.params.reportId;

    try {
      const result = await pg.query(
        "SELECT * FROM scope_items WHERE report_id = $1",
        [reportId]
      );

      res.json(result.rows);
    } catch (err) {
      console.error(err);
      res.status(500).send("Database error");
    }
  }
);

/**
 * ADD scope creep item
 * AGENCY ONLY
 */
router.post(
  "/:reportId",
  auth,
  planGate("agency"),
  async (req, res) => {
    const reportId = req.params.reportId;
    const { description, effort_hours } = req.body;

    try {
      await pg.query(
        `INSERT INTO scope_items (report_id, description, effort_hours)
         VALUES ($1, $2, $3)`,
        [reportId, description, effort_hours]
      );

      res.json({ success: true });
    } catch (err) {
      console.error(err);
      res.status(500).send("Database error");
    }
  }
);

module.exports = router;
