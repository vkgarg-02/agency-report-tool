const express = require("express");
const router = express.Router();
const db = require("../db/connection");

router.post("/login", (req, res) => {
  const { email, password } = req.body;

  db.query(
    "SELECT * FROM users WHERE email = ? AND password = ?",
    [email, password],
    (err, results) => {
      if (err || results.length === 0) {
        res.status(401).send("Invalid credentials");
        return;
      }

      req.session.userId = results[0].id;
      res.send("Logged in");
    }
  );
});

module.exports = router;
