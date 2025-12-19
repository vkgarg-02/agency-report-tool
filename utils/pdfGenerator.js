const PDFDocument = require("pdfkit");

function generateReportPDF(report, res) {
  const doc = new PDFDocument();

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename=report-${report.id}.pdf`
  );

  doc.pipe(res);

  doc.fontSize(18).text("Agency Performance Report", { underline: true });
  doc.moveDown();

  doc.fontSize(12).text(`Month: ${report.month}`);
  doc.text(`Visitors: ${report.visitors}`);
  doc.text(`Conversions: ${report.conversions}`);
  doc.moveDown();

  doc.text("AI Summary:");
  doc.text(report.summary);
  doc.moveDown();

  if (report.scopeItems.length > 0) {
    doc.text("Scope Creep:");
    report.scopeItems.forEach(s => {
      doc.text(`- ${s.description} (${s.effort_hours} hrs)`);
    });
    doc.moveDown();
  }

  doc.text("Billing:");
  doc.text(`Base Fee: ₹${report.billing.base_fee}`);
  doc.text(`Extra Charges: ₹${report.billing.extra_charges}`);
  doc.text(`Total: ₹${report.billing.total}`);

  doc.end();
}

module.exports = generateReportPDF;
