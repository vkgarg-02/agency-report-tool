const PDFDocument = require("pdfkit");

module.exports = function generateReportPDF(report, res) {
  const doc = new PDFDocument({ margin: 50 });

  // Set headers so browser knows it's a PDF
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename=AI_Report.pdf`
  );

  // Pipe PDF stream to response
  doc.pipe(res);

  // Title
  doc
    .fontSize(20)
    .text("AI Generated Report", { align: "center" })
    .moveDown();

  // Meta
  doc
    .fontSize(12)
    .text(`Client: ${report.client_name || "Client"}`)
    .text(`Generated On: ${report.generated_at || new Date().toDateString()}`)
    .moveDown();

  // Summary
  doc
    .fontSize(14)
    .text("Summary", { underline: true })
    .moveDown(0.5);

  doc
    .fontSize(11)
    .text(report.summary || "No summary available.", {
      align: "left",
    });

  // Finalize PDF
  doc.end();
};
