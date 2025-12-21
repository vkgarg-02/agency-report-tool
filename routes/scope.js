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
    const gaCheck = await pg.query(
  "SELECT ga_property_id FROM clients c JOIN reports r ON r.client_id = c.id WHERE r.id = $1",
  [reportId]
);

const gaPropertyId = gaCheck.rows[0]?.ga_property_id;

if (!gaPropertyId) {
  return res.json({
    currency: "USD",
    items: [],
    summary: {
      total_extra_hours: 0,
      hourly_rate: hourlyRate,
      total_recovered_amount: 0
    },
    note: "Connect Google Analytics to detect scope creep."
  });
}
// 🔑 STEP 3: Auto-generate GA-based scope creep (Agency only)
const existing = await pg.query(
  "SELECT 1 FROM scope_items WHERE report_id = $1 LIMIT 1",
  [reportId]
);
if (existing.rows.length === 0) {
const signals = mockGASignals(reportId);
const generatedItems = signalsToScopeItems(signals);
for (const item of generatedItems) {
  await pg.query(
    `
    INSERT INTO scope_items (report_id, key, description, effort_hours)
SELECT $1, $2, $3, $4
WHERE NOT EXISTS (
  SELECT 1 FROM scope_items
  WHERE report_id = $1 AND key = $2
)

    `,
    [reportId, item.key, item.description, item.effort_hours]
  );
}
}

    try {
      // Fetch scope items
      const itemsResult = await pg.query(
        "SELECT description, effort_hours FROM scope_items WHERE report_id = $1",
        [reportId]
      );

      // Fetch hourly rate via report -> client
      const rateResult = await pg.query(
        `SELECT c.hourly_rate
         FROM reports r
         JOIN clients c ON r.client_id = c.id
         WHERE r.id = $1`,
        [reportId]
      );

      const hourlyRate = rateResult.rows[0]?.hourly_rate || 0;

      let totalHours = 0;
      let totalExtra = 0;

      const items = itemsResult.rows.map(item => {
        const cost = item.effort_hours * hourlyRate;
        totalHours += item.effort_hours;
        totalExtra += cost;

        return {
          description: item.description,
          effort_hours: item.effort_hours,
          extra_cost: cost
        };
      });

      res.json({
     currency: "USD",
     items,
      summary: {
      total_extra_hours: totalHours,
     hourly_rate: hourlyRate,
    total_recovered_amount: totalExtra
  }
});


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
function mockGASignals(reportId) {
  const seed = Number(reportId) % 5;

  return {
    newLandingPages: seed % 3,
    experimentsRunning: seed % 2,
    contentUpdates: seed + 1,
    untrackedPages: seed === 3 ? 1 : 0
  };
}


function signalsToScopeItems(signals) {
  const items = [];

  if (signals.newLandingPages > 0) {
    items.push({
      key: "landing_pages",
      description: "Unplanned landing page work",
      effort_hours: signals.newLandingPages * 6
    });
  }

  if (signals.experimentsRunning > 0) {
    items.push({
      key: "experiments",
      description: "A/B testing & experimentation",
      effort_hours: signals.experimentsRunning * 4
    });
  }

  if (signals.contentUpdates > 2) {
    items.push({
      key: "content_design",
      description: "Content & design revisions",
      effort_hours: 5
    });
  }

  if (signals.untrackedPages > 0) {
    items.push({
      key: "untracked_pages",
      description: "Untracked page maintenance",
      effort_hours: 3
    });
  }

  return items;
}

module.exports = router;
