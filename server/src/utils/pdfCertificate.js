import PDFDocument from 'pdfkit';
import { formatBloodGroup } from '../constants/bloodGroups.js';

/**
 * Streams a formatted blood donation certificate PDF directly to an Express response.
 */
export function streamDonationCertificate(res, data) {
  const {
    certificateCode,
    donorName,
    bloodGroup,
    bloodBankName,
    bloodBankAddress,
    units,
    donatedAt,
    issuedAt,
    inline = false,
  } = data;

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `${inline ? 'inline' : 'attachment'}; filename="donation-certificate-${certificateCode}.pdf"`
  );

  const doc = new PDFDocument({
    size: 'A4',
    layout: 'landscape',
    margin: 48,
  });

  doc.pipe(res);

  const { width, height } = doc.page;

  // Outer crimson border & inner neutral border
  doc
    .rect(24, 24, width - 48, height - 48)
    .lineWidth(3)
    .stroke('#B5233A');

  doc
    .rect(34, 34, width - 68, height - 68)
    .lineWidth(1)
    .stroke('#E5E7EB');

  // Header
  doc
    .fillColor('#B5233A')
    .fontSize(13)
    .font('Helvetica-Bold')
    .text('BLOODCONNECT | ONLINE BLOOD DONATION MANAGEMENT SYSTEM', 0, 74, { align: 'center' });

  doc
    .fillColor('#111827')
    .fontSize(34)
    .font('Helvetica-Bold')
    .text('Certificate of Appreciation', 0, 108, { align: 'center' });

  doc
    .fillColor('#6B7280')
    .fontSize(14)
    .font('Helvetica')
    .text('This certificate is proudly presented to', 0, 174, { align: 'center' });

  // Donor name
  doc
    .fillColor('#B5233A')
    .fontSize(30)
    .font('Helvetica-Bold')
    .text(donorName, 0, 210, { align: 'center' });

  doc
    .moveTo(width / 2 - 170, 250)
    .lineTo(width / 2 + 170, 250)
    .lineWidth(1)
    .stroke('#D1D5DB');

  // Details
  const formattedDonationDate = new Date(donatedAt).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
  const formattedIssuedDate = new Date(issuedAt).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  doc
    .fillColor('#374151')
    .fontSize(14)
    .font('Helvetica')
    .text(
      `For generously donating ${units} unit(s) of ${formatBloodGroup(bloodGroup)} blood`,
      0,
      276,
      { align: 'center' }
    )
    .text(`at ${bloodBankName} on ${formattedDonationDate}.`, 0, 298, {
      align: 'center',
    });

  if (bloodBankAddress) {
    doc
      .fillColor('#6B7280')
      .fontSize(11)
      .text(bloodBankAddress, 0, 322, { align: 'center' });
  }

  // Footer metadata & signature line
  const footerY = height - 125;

  doc
    .fillColor('#374151')
    .fontSize(11)
    .font('Helvetica-Bold')
    .text(`Certificate ID: ${certificateCode}`, 76, footerY)
    .font('Helvetica')
    .fillColor('#6B7280')
    .text(`Issued on: ${formattedIssuedDate}`, 76, footerY + 18);

  doc
    .moveTo(width - 260, footerY + 12)
    .lineTo(width - 76, footerY + 12)
    .lineWidth(1)
    .stroke('#374151');

  doc
    .fillColor('#374151')
    .fontSize(11)
    .font('Helvetica-Bold')
    .text('Authorized Medical Officer', width - 260, footerY + 20, {
      width: 184,
      align: 'center',
    });

  doc
    .fillColor('#9CA3AF')
    .fontSize(9)
    .font('Helvetica')
    .text(
      'Generated electronically by Bloodconnect | Online blood donation management system.',
      0,
      height - 56,
      { align: 'center' }
    );

  doc.end();
}
