module.exports = async function generateSummary(report) {
  const OpenAI = require("openai");

  const client = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });

const prompt = `
You are a senior growth consultant at a top digital agency.

Using the data below, produce a CLIENT-READY PERFORMANCE INTELLIGENCE REPORT.

Client: ${report.client_name || "Client"}

Campaign Data:
${report.performance_summary || report.metrics}

OUTPUT FORMAT (STRICT):

EXECUTIVE SUMMARY:
- High-level performance assessment

PERFORMANCE BREAKDOWN:
- CTR analysis
- Lead quality & volume
- ROAS efficiency

KEY INSIGHTS:
- What is working
- What is underperforming

RISKS & BOTTLENECKS:
- Strategic or operational risks

RECOMMENDATIONS:
- Clear, actionable steps

NEXT 30-DAY STRATEGY:
- Budget, optimization, scaling guidance

Rules:
- No generic filler
- No placeholders
- Data-driven language
- Professional consulting tone
`;



  const response = await client.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: "You write professional agency reports." },
      { role: "user", content: prompt },
    ],
  });

  return response.choices[0].message.content;
};
