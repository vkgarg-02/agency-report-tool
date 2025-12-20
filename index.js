require("dotenv").config();
const express = require("express");
const session = require("express-session");
const app = express();

app.use(express.static("public"));
app.use(express.json());

app.use(
  session({
    secret: "supersecret",
    resave: false,
    saveUninitialized: false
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


const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log("Server running on port " + PORT);
});
const path = require("path");

app.get("/*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});
