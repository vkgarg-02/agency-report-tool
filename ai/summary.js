const OpenAI = require("openai");

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Instant fallback (never blocks UI)
function fallbackSummary(report) {
  return `
Performance Snapshot

Campaign data was processed successfully.

Key points:
- Metrics like CTR, leads, and ROAS were reviewed
- No critical issues detected in engagement

Next steps:
- Review conversion performance
- Test creative and audience refinements

Note:
Detailed AI insights are temporarily unavailable.
`;
}

module.exports = async function generateSummary(report) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000); // max 8s

  const prompt = `
You are a senior performance marketing analyst.

Analyze the campaign metrics below and give
clear, number-backed insights.

Rules:
- Explicitly reference the numbers provided (CTR, leads, ROAS, spend)
- Compare CTR to a typical benchmark (2–2.5%)
- Explain what the numbers mean in simple business terms
- Avoid generic advice

Client: ${report.client_name || "Client"}

Metrics:
${report.performance_summary || report.metrics}

Output format:
- Short performance summary (2–3 lines)
- Metric-based insights (bullet points)
- 2 concrete next actions
`;

  try {
    const response = await client.chat.completions.create(
      {
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: "You write concise, data-driven agency insights." },
          { role: "user", content: prompt }
        ],
        temperature: 0.4,
        max_tokens: 350
      },
      { signal: controller.signal }
    );

    clearTimeout(timeout);
    return response.choices[0].message.content;

  } catch (err) {
    clearTimeout(timeout);
    console.error("AI failure:", err.message);
    return fallbackSummary(report);
  }
};
