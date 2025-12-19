const mysql = require("mysql2");

const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "root",
  database: "agency_app"
});

db.connect(err => {
  if (err) {
    console.log("Database connection failed");
    return;
  }
  console.log("Connected to MySQL");
});

module.exports = db;
