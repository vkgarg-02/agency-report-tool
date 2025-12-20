const express = require("express");
const router = express.Router();
const pg = require("../db/pgConnection");
const bcrypt = require("bcrypt");

// LOGIN
router.post("/login", async (req, res) => {
  const { email, password } = req.body;

  try {
    const result = await pg.query(
      "SELECT * FROM users WHERE email = $1",
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(401).send("Invalid credentials");
    }

    const user = result.rows[0];
    const match = await bcrypt.compare(password, user.password_hash);

    if (!match) {
      return res.status(401).send("Invalid credentials");
    }

    req.session.userId = user.id;
    req.session.plan = user.plan;

    res.send("Logged in");
  } catch (err) {
    console.error(err);
    res.status(500).send("Login failed");
  }
});

// REGISTER
router.post("/register", async (req, res) => {
  const { email, password } = req.body;

  try {
    const hashedPassword = await bcrypt.hash(password, 10);

    await pg.query(
      "INSERT INTO users (email, password_hash, plan) VALUES ($1, $2, 'starter')",
      [email, hashedPassword]
    );

    res.send("User registered");
  } catch (err) {
  console.error(err);

  if (err.code === "23505") {
    // PostgreSQL unique violation
    return res.status(409).send("Email already registered");
  }

  res.status(500).send("Registration failed");
}
});
// LOGOUT
router.post("/logout", (req, res) => {
  req.session.destroy(err => {
    if (err) {
      console.error(err);
      return res.status(500).send("Logout failed");
    }
    res.send("Logged out");
  });
});

module.exports = router;
