const express = require("express");
const router = express.Router();
const db = require("../db/connection");

// get scope creep for a report
router.get("/:reportId", (req, res) => {
  if (!req.session.userId) {
    res.status(401).send("Not logged in");
    return;
  }

  const reportId = req.params.reportId;

  db.query(
    "SELECT * FROM scope_items WHERE report_id = ?",
    [reportId],
    (err, results) => {
      if (err) {
        res.status(500).send("Database error");
        return;
      }
      res.json(results);
    }
  );
});

module.exports = router;
