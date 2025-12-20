const express = require("express");
const router = express.Router();
const db = require("../db/connection");
const generateSummary = require("../ai/summary");
const generateReportPDF = require("../utils/pdfGenerator");

/**
 * GET REPORTS (optionally filtered by clientId)
 * Example:
 *   /reports
 *   /reports?clientId=1
 */
router.get("/", async (req, res) => {
  if (!req.session.userId) {
    res.status(401).send("Not logged in");
    return;
  }

  const clientId = req.query.clientId;

  let sql = `
    SELECT r.*, c.monthly_fee, c.hourly_rate
    FROM reports r
    JOIN clients c ON r.client_id = c.id
  `;

  let params = [];

  if (clientId) {
    sql += " WHERE r.client_id = ?";
    params.push(clientId);
  }

  db.query(sql, params, async (err, results) => {
    if (err) {
      console.error(err);
      res.status(500).send("Database error");
      return;
    }

    try {
      for (let report of results) {
        // 1. AI summary
        report.summary = await generateSummary(report);

        // 2. Scope creep items
        const scopeItems = await new Promise((resolve, reject) => {
          db.query(
            "SELECT * FROM scope_items WHERE report_id = ?",
            [report.id],
            (err, items) => {
              if (err) reject(err);
              resolve(items);
            }
          );
        });

        // 3. Billing calculation
        let extraCost = 0;
        scopeItems.forEach(item => {
          extraCost += item.effort_hours * report.hourly_rate;
        });

        report.scopeItems = scopeItems;
        report.billing = {
          base_fee: report.monthly_fee,
          extra_charges: extraCost,
          total: report.monthly_fee + extraCost
        };
      }

      res.json(results);
    } catch (error) {
      console.error("PROCESSING ERROR:", error);
      res.status(500).send("Processing error");
    }
  });
});

/**
 * DOWNLOAD PDF FOR A SINGLE REPORT
 * Example:
 *   /reports/1/pdf
 */
router.get("/:id/pdf", async (req, res) => {
  if (!req.session.userId) {
    res.status(401).send("Not logged in");
    return;
  }

  const reportId = req.params.id;

  db.query(
    `SELECT r.*, c.monthly_fee, c.hourly_rate
     FROM reports r
     JOIN clients c ON r.client_id = c.id
     WHERE r.id = ?`,
    [reportId],
    async (err, results) => {
      if (err || results.length === 0) {
        res.status(404).send("Report not found");
        return;
      }

      try {
        const report = results[0];

        // Scope creep items
        const scopeItems = await new Promise((resolve, reject) => {
          db.query(
            "SELECT * FROM scope_items WHERE report_id = ?",
            [report.id],
            (err, items) => {
              if (err) reject(err);
              resolve(items);
            }
          );
        });

        // AI summary
        report.summary = await generateSummary(report);

        // Billing calculation
        let extraCost = 0;
        scopeItems.forEach(item => {
          extraCost += item.effort_hours * report.hourly_rate;
        });

        report.scopeItems = scopeItems;
        report.billing = {
          base_fee: report.monthly_fee,
          extra_charges: extraCost,
          total: report.monthly_fee + extraCost
        };

        // Generate PDF
        generateReportPDF(report, res);
      } catch (error) {
        console.error("PDF ERROR:", error);
        res.status(500).send("PDF generation failed");
      }
    }
  );
});
/**
 * SIMPLE AI SUMMARY (NO DB, NO LOGIN)
 * POST /api/reports/generate-summary
 */
router.post("/generate-summary", async (req, res) => {
  try {
    const { clientName, metrics } = req.body;

    if (!clientName || !metrics) {
      return res.status(400).json({ error: "Missing input" });
    }

    const fakeReport = {
      client_name: clientName,
      performance_summary: metrics,
    };

    const summary = await generateSummary(fakeReport);

    res.json({ summary });
  } catch (error) {
    console.error("AI SUMMARY ERROR:", error);
    res.status(500).json({ error: "AI generation failed" });
  }
});
/**
 * DOWNLOAD AI SUMMARY PDF (NO DB)
 * POST /api/reports/download-pdf
 */
router.post("/download-pdf", async (req, res) => {
  try {
    const { clientName, summary } = req.body;

    if (!clientName || !summary) {
      return res.status(400).send("Missing data");
    }

    const report = {
      client_name: clientName,
      summary: summary,
      generated_at: new Date().toDateString(),
    };

    generateReportPDF(report, res);
  } catch (err) {
    console.error(err);
    res.status(500).send("PDF generation failed");
  }
});

module.exports = router;
