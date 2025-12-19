const OpenAI = require("openai");

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

async function generateSummary(report) {
  const prompt = `
Write a short, simple performance summary for a marketing client.

Month: ${report.month}
Visitors: ${report.visitors}
Conversions: ${report.conversions}

Keep it professional and easy to understand.
`;

  const response = await client.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [{ role: "user", content: prompt }]
  });

  return response.choices[0].message.content;
}

module.exports = generateSummary;
