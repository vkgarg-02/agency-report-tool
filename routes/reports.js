console.log("Reports routes loaded");
const auth = require("../middleware/auth");
const planGate = require("../middleware/plan");
const express = require("express");
const router = express.Router();
const pg = require("../db/pgConnection");
const generateSummary = require("../ai/summary");
const generateReportPDF = require("../utils/pdfGenerator");

/**
 * GET REPORTS
 */
router.get("/", async (req, res) => {
  if (!req.session.userId) {
    return res.status(401).send("Not logged in");
  }

  const clientId = req.query.clientId;

  let sql = `
    SELECT r.*, c.monthly_fee, c.hourly_rate
    FROM reports r
    JOIN clients c ON r.client_id = c.id
    WHERE c.user_id = $1
  `;

  const params = [req.session.userId];

  if (clientId) {
    sql += " AND r.client_id = $2";
    params.push(clientId);
  }

  try {
    const result = await pg.query(sql, params);

    for (const report of result.rows) {
      report.summary = await generateSummary(report);

      const scopeResult = await pg.query(
        "SELECT * FROM scope_items WHERE report_id = $1",
        [report.id]
      );

      let extraCost = 0;
      scopeResult.rows.forEach(item => {
        extraCost += item.effort_hours * report.hourly_rate;
      });

      report.scopeItems = scopeResult.rows;
      report.billing = {
        base_fee: report.monthly_fee,
        extra_charges: extraCost,
        total: report.monthly_fee + extraCost
      };
    }

    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).send("Processing error");
  }
});

/**
 * DOWNLOAD REPORT PDF
 */
router.get("/:id/pdf", auth , planGate("pro") , async (req, res) => {
  if (!req.session.userId) {
    return res.status(401).send("Not logged in");
  }

  try {
    const reportResult = await pg.query(
      `SELECT r.*, c.monthly_fee, c.hourly_rate
       FROM reports r
       JOIN clients c ON r.client_id = c.id
       WHERE r.id = $1`,
      [req.params.id]
    );

    if (reportResult.rows.length === 0) {
      return res.status(404).send("Report not found");
    }

    const report = reportResult.rows[0];

    const scopeResult = await pg.query(
      "SELECT * FROM scope_items WHERE report_id = $1",
      [report.id]
    );

    report.summary = await generateSummary(report);

    let extraCost = 0;
    scopeResult.rows.forEach(item => {
      extraCost += item.effort_hours * report.hourly_rate;
    });

    report.scopeItems = scopeResult.rows;
    report.billing = {
      base_fee: report.monthly_fee,
      extra_charges: extraCost,
      total: report.monthly_fee + extraCost
    };

    generateReportPDF(report, res);
  } catch (err) {
    console.error(err);
    res.status(500).send("PDF generation failed");
  }
});

/**
 * AI SUMMARY ONLY
 */
router.post("/generate-summary", async (req, res) => {
  try {
    const { clientName, metrics } = req.body;

    const fakeReport = {
      client_name: clientName,
      performance_summary: metrics,
    };

    const summary = await generateSummary(fakeReport);
    res.json({ summary });
  } catch (err) {
    res.status(500).json({ error: "AI generation failed" });
  }
});

/**
 * DOWNLOAD AI SUMMARY PDF
 */
router.post("/download-pdf", async (req, res) => {
  try {
    const { clientName, summary } = req.body;

    const report = {
      client_name: clientName,
      summary,
      generated_at: new Date().toDateString(),
    };

    generateReportPDF(report, res);
  } catch (err) {
    res.status(500).send("PDF generation failed");
  }
});

module.exports = router;
