const express = require("express");
const router = express.Router();
const pg = require("../db/pgConnection");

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

module.exports = router;
