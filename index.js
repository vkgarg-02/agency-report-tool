const authMiddleware = require("./middleware/auth");
require("dotenv").config();
const express = require("express");
const session = require("express-session");
const app = express();
app.set("trust proxy", 1);
app.use(express.static("public"));
app.use(express.json());

app.use(
  session({
    name: "smartai.sid",
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production", // ONLY secure in prod
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax"
    }
  })
);
const clientRoutes = require("./routes/clients");
const reportRoutes = require("./routes/reports");

app.use("/clients", clientRoutes);
app.use("/reports", reportRoutes);
const authRoutes = require("./routes/auth");
app.use("/auth", authRoutes);
const scopeRoutes = require("./routes/scope");
app.use("/scope", scopeRoutes);
app.get("/dashboard", authMiddleware, (req, res) => {
  res.sendFile(__dirname + "/public/dashboard.html");
});
app.get("/me", (req, res) => {
  if (!req.session.userId) {
    return res.status(401).json({ error: "Not logged in" });
  }

  res.json({
    userId: req.session.userId,
    plan: req.session.plan
  });
});


const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log("Server running on port " + PORT);
});
