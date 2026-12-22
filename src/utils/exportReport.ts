import { jsPDF } from 'jspdf';
import { PdfReportMetadata, ReportPayload } from '../types/electro';

export function formatShareText(payload: ReportPayload): string {
  const lines: string[] = [
    `*Electro Calc Pro — ${payload.calculatorTitle}*`,
    `Standard: ${payload.standardRef}`,
    '',
    '*Inputs:*',
    ...payload.inputs.map((i) => `• ${i.label}: ${i.value}`),
    '',
    '*Results:*',
    ...payload.results.map((r) => `• ${r.label}: ${r.value}${r.unit ? ' ' + r.unit : ''}`),
    '',
    `Formula: ${payload.formula}`,
    payload.substitutedFormula ? `Substitution: ${payload.substitutedFormula}` : '',
    '',
    'Note: Indicative calculation only. Verify with a licensed electrical engineer per IS 732 / IEC 60364 & CEA Regulations before installation.',
  ];
  return lines.filter(Boolean).join('\n');
}

export async function copyReportToClipboard(payload: ReportPayload): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(formatShareText(payload));
    return true;
  } catch {
    return false;
  }
}

export function getWhatsAppShareUrl(payload: ReportPayload): string {
  return `https://wa.me/?text=${encodeURIComponent(formatShareText(payload))}`;
}

export function generateReportId(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `ECP-${y}${m}${day}-${rand}`;
}

/**
 * Converts Unicode math/engineering symbols into crisp Latin-1/ASCII equivalents
 * so jsPDF's built-in Helvetica & Courier fonts never render garbled glyphs.
 */
function sanitizePdfText(raw: string): string {
  return String(raw ?? '')
    .replace(/√/g, 'sqrt')
    .replace(/φ/g, 'phi')
    .replace(/η/g, 'eta')
    .replace(/Δ/g, 'd')
    .replace(/Ω/g, 'Ohm')
    .replace(/ω/g, 'omega')
    .replace(/ρ/g, 'rho')
    .replace(/α/g, 'alpha')
    .replace(/π/g, 'pi')
    .replace(/Σ/g, 'Sum')
    .replace(/≤/g, '<=')
    .replace(/≥/g, '>=')
    .replace(/≈/g, '~')
    .replace(/≠/g, '!=')
    .replace(/×/g, 'x')
    .replace(/÷/g, '/')
    .replace(/−|–|—/g, '-')
    .replace(/→/g, '->')
    .replace(/↔/g, '<->')
    .replace(/₹/g, 'INR ')
    .replace(/µ/g, 'u')
    .replace(/²/g, '2')
    .replace(/³/g, '3')
    .replace(/⁻¹/g, '^-1')
    .replace(/₁/g, '1')
    .replace(/₂/g, '2')
    .replace(/₃/g, '3')
    .replace(/ₛ/g, 's')
    .replace(/ₚ/g, 'p')
    .replace(/·/g, '|')
    .replace(/•/g, '-')
    .replace(/°/g, ' deg')
    .replace(/[^\x09\x0A\x0D\x20-\x7E]/g, '');
}

export function exportCalculationPdf(
  payload: ReportPayload,
  meta: PdfReportMetadata = {}
): string {
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
  const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 297mm
  const margin = 15;
  const maxWidth = pageWidth - margin * 2; // 180mm
  const footerReserved = 18;
  const reportId = sanitizePdfText(meta.reportId?.trim() || generateReportId());
  const revision = sanitizePdfText(meta.revision?.trim() || 'Rev 0');
  const generatedAt = new Date().toLocaleString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
  const includeSignOff = meta.includeSignOff ?? true;
  const includeSafety = meta.includeSafetyDisclaimer ?? true;
  const notes = (meta.notes ?? payload.notes ?? '').trim();

  const drawLogoMark = (x: number, yPos: number, size: number) => {
    doc.setFillColor(29, 78, 216);
    doc.roundedRect(x, yPos, size, size, 2, 2, 'F');
    doc.setFillColor(255, 255, 255);
    // Clean geometric lightning bolt polygon inside mark
    const s = size / 10;
    doc.triangle(
      x + 5.7 * s, yPos + 1.4 * s,
      x + 2.5 * s, yPos + 5.4 * s,
      x + 5.1 * s, yPos + 5.4 * s,
      'F'
    );
    doc.triangle(
      x + 4.3 * s, yPos + 8.6 * s,
      x + 7.5 * s, yPos + 4.6 * s,
      x + 4.9 * s, yPos + 4.6 * s,
      'F'
    );
  };

  const drawContinuationHeader = () => {
    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, pageWidth, 12, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text('ELECTRO CALC PRO', margin, 7.6);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(191, 219, 254);
    doc.text(sanitizePdfText(`${payload.calculatorTitle}  |  ${reportId}  |  ${revision}`), pageWidth - margin, 7.6, { align: 'right' });
  };

  let y = 0;
  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - footerReserved) {
      doc.addPage();
      drawContinuationHeader();
      y = 20;
    }
  };

  // ---------------- Page 1 Executive Header Banner ----------------
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 34, 'F');
  doc.setFillColor(29, 78, 216);
  doc.rect(0, 34, pageWidth, 1.5, 'F');

  drawLogoMark(margin, 9, 13);

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('ELECTRO CALC PRO', margin + 17, 15.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(191, 219, 254);
  doc.text('Electrical Engineering Calculation Report', margin + 17, 21.5);

  // Right-side Report Control Stamp in header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(255, 255, 255);
  doc.text(reportId, pageWidth - margin, 14, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(203, 213, 225);
  doc.text(`${revision}  |  ${generatedAt}`, pageWidth - margin, 19.5, { align: 'right' });
  doc.text(sanitizePdfText(payload.standardRef), pageWidth - margin, 24.5, { align: 'right' });

  y = 44;

  // Report Title Block
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14.5);
  const titleLines = doc.splitTextToSize(sanitizePdfText(payload.calculatorTitle), maxWidth);
  doc.text(titleLines, margin, y);
  y += titleLines.length * 6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  const summaryLines = doc.splitTextToSize(sanitizePdfText(`Summary: ${payload.summary}`), maxWidth);
  doc.text(summaryLines, margin, y);
  y += summaryLines.length * 4.5 + 4;

  // ---------------- Document Control / Project Metadata Grid ----------------
  const projectVal = sanitizePdfText(meta.projectName?.trim() || 'Not specified');
  const clientVal = sanitizePdfText(meta.clientSite?.trim() || 'Not specified');
  const prepVal = sanitizePdfText(meta.preparedBy?.trim() || 'Electrical Engineer');
  const chkVal = sanitizePdfText(meta.checkedBy?.trim() || 'Pending Verification');

  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(margin, y, maxWidth, 21, 1.5, 1.5, 'FD');
  const colMid = margin + maxWidth / 2;
  doc.line(colMid, y, colMid, y + 21);
  doc.line(margin, y + 10.5, margin + maxWidth, y + 10.5);

  const drawMetaCell = (label: string, value: string, cx: number, cy: number, maxW: number) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.8);
    doc.setTextColor(100, 116, 139);
    doc.text(label.toUpperCase(), cx + 3, cy + 4);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.8);
    doc.setTextColor(15, 23, 42);
    const clipped = doc.splitTextToSize(value, maxW - 6)[0] || value;
    doc.text(clipped, cx + 3, cy + 8.5);
  };

  const halfW = maxWidth / 2;
  drawMetaCell('Project / Feeder', projectVal, margin, y, halfW);
  drawMetaCell('Client / Site Location', clientVal, colMid, y, halfW);
  drawMetaCell('Prepared By', prepVal, margin, y + 10.5, halfW);
  drawMetaCell('Verified / Checked By', chkVal, colMid, y + 10.5, halfW);
  y += 27;

  // ---------------- Executive Highlight KPI Cards ----------------
  const highlighted = payload.results.filter((r) => r.highlight);
  const kpiRows = (highlighted.length > 0 ? highlighted : payload.results).slice(0, 3);
  if (kpiRows.length > 0) {
    const gap = 4;
    const cardW = (maxWidth - gap * (kpiRows.length - 1)) / kpiRows.length;
    kpiRows.forEach((k, idx) => {
      const kx = margin + idx * (cardW + gap);
      doc.setFillColor(239, 246, 255);
      doc.setDrawColor(191, 219, 254);
      doc.roundedRect(kx, y, cardW, 18, 1.5, 1.5, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.2);
      doc.setTextColor(51, 65, 85);
      const lbl = doc.splitTextToSize(sanitizePdfText(k.label), cardW - 6)[0] || '';
      doc.text(lbl, kx + 3.5, y + 5.5);

      doc.setFont('courier', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(29, 78, 216);
      const valStr = sanitizePdfText(`${k.value}${k.unit ? ' ' + k.unit : ''}`);
      const valClip = doc.splitTextToSize(valStr, cardW - 6)[0] || valStr;
      doc.text(valClip, kx + 3.5, y + 13);
    });
    y += 24;
  }

  // Helper for crisp zebra-striped section tables
  const drawSectionTable = (
    sectionTitle: string,
    rows: { label: string; value: string; unit?: string; highlight?: boolean }[],
    accent: 'slate' | 'blue'
  ) => {
    ensureSpace(18);
    if (accent === 'blue') {
      doc.setFillColor(29, 78, 216);
    } else {
      doc.setFillColor(30, 41, 59);
    }
    doc.rect(margin, y, maxWidth, 7.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.8);
    doc.setTextColor(255, 255, 255);
    doc.text(sanitizePdfText(sectionTitle), margin + 3.5, y + 5.1);
    doc.text('VALUE', pageWidth - margin - 3.5, y + 5.1, { align: 'right' });
    y += 7.5;

    doc.setDrawColor(226, 232, 240);
    rows.forEach((row, idx) => {
      const labelTxt = sanitizePdfText(row.label);
      const valTxt = sanitizePdfText(`${row.value}${row.unit ? ' ' + row.unit : ''}`);
      const labelLines = doc.splitTextToSize(labelTxt, maxWidth * 0.56);
      const valLines = doc.splitTextToSize(valTxt, maxWidth * 0.40);
      const rowH = Math.max(labelLines.length, valLines.length) * 4.2 + 3.2;

      ensureSpace(rowH + 1);

      if (row.highlight && accent === 'blue') {
        doc.setFillColor(239, 246, 255);
        doc.rect(margin, y, maxWidth, rowH, 'F');
      } else if (idx % 2 === 1) {
        doc.setFillColor(248, 250, 252);
        doc.rect(margin, y, maxWidth, rowH, 'F');
      }

      doc.setDrawColor(226, 232, 240);
      doc.line(margin, y + rowH, margin + maxWidth, y + rowH);
      doc.line(margin, y, margin, y + rowH);
      doc.line(margin + maxWidth, y, margin + maxWidth, y + rowH);

      doc.setFont('helvetica', row.highlight ? 'bold' : 'normal');
      doc.setFontSize(8.8);
      doc.setTextColor(51, 65, 85);
      doc.text(labelLines, margin + 3.5, y + 4.8);

      doc.setFont('courier', row.highlight ? 'bold' : 'normal');
      doc.setFontSize(8.8);
      doc.setTextColor(row.highlight && accent === 'blue' ? 29 : 15, row.highlight && accent === 'blue' ? 78 : 23, row.highlight && accent === 'blue' ? 216 : 42);
      doc.text(valLines, pageWidth - margin - 3.5, y + 4.8, { align: 'right' });

      y += rowH;
    });
    y += 7;
  };

  // ---------------- Design Inputs & Calculated Results Tables ----------------
  if (payload.inputs.length > 0) {
    drawSectionTable('1. DESIGN INPUT PARAMETERS', payload.inputs, 'slate');
  }
  if (payload.results.length > 0) {
    drawSectionTable('2. CALCULATED ENGINEERING RESULTS', payload.results, 'blue');
  }

  // ---------------- Formula & Substitution Block ----------------
  if (payload.formula || payload.substitutedFormula) {
    const fLines = doc.splitTextToSize(sanitizePdfText(`Equation     : ${payload.formula}`), maxWidth - 8);
    const sLines = payload.substitutedFormula
      ? doc.splitTextToSize(sanitizePdfText(`Substitution : ${payload.substitutedFormula}`), maxWidth - 8)
      : [];
    const boxH = (fLines.length + sLines.length) * 4.4 + 13;
    ensureSpace(boxH + 4);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text('3. Engineering Formula & Basis of Calculation', margin, y);
    y += 3.5;

    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(margin, y, maxWidth, boxH - 4, 1.5, 1.5, 'FD');

    doc.setFont('courier', 'bold');
    doc.setFontSize(8.4);
    doc.setTextColor(29, 78, 216);
    doc.text(fLines, margin + 4, y + 5.5);

    if (sLines.length > 0) {
      doc.setFont('courier', 'normal');
      doc.setFontSize(8.1);
      doc.setTextColor(51, 65, 85);
      doc.text(sLines, margin + 4, y + 5.5 + fLines.length * 4.4 + 1.2);
    }
    y += boxH + 3;
  }

  // ---------------- Assumptions ----------------
  if (payload.assumptions.length > 0) {
    ensureSpace(14);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text('4. Key Assumptions & Standards Reference', margin, y);
    y += 5;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.4);
    doc.setTextColor(71, 85, 105);
    for (const a of payload.assumptions) {
      const aLines = doc.splitTextToSize(sanitizePdfText(`- ${a}`), maxWidth - 2);
      ensureSpace(aLines.length * 4 + 2);
      doc.text(aLines, margin + 1, y);
      y += aLines.length * 4 + 1.2;
    }
    y += 4;
  }

  // ---------------- Engineer Notes ----------------
  if (notes) {
    const nLines = doc.splitTextToSize(sanitizePdfText(notes), maxWidth - 8);
    const nH = nLines.length * 4.2 + 8;
    ensureSpace(nH + 10);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text('5. Project Remarks / Engineer Notes', margin, y);
    y += 3.5;
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(margin, y, maxWidth, nH, 1.5, 1.5, 'FD');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.4);
    doc.setTextColor(51, 65, 85);
    doc.text(nLines, margin + 4, y + 5.5);
    y += nH + 6;
  }

  // ---------------- Safety Disclaimer ----------------
  if (includeSafety) {
    const extraSafety = payload.safetyNotes?.length
      ? ' ' + payload.safetyNotes.map(sanitizePdfText).join(' ')
      : '';
    const baseWarn =
      'SAFETY & VERIFICATION NOTICE: These calculations are indicative engineering references only. Never select circuit breakers, cables, or relays solely from motor HP or cross-sectional area. Final design, fault-level withstand (Icu/Icw), earth-fault loop impedance, voltage drop, and installation compliance must be verified by a licensed electrical engineer per IS 732, IS 3961, IS 3043, IEC 60364, and applicable CEA Safety Regulations.';
    const wLines = doc.splitTextToSize(sanitizePdfText(baseWarn + extraSafety), maxWidth - 8);
    const wH = wLines.length * 3.8 + 11;
    ensureSpace(wH + 4);

    doc.setFillColor(254, 243, 199);
    doc.setDrawColor(217, 119, 6);
    doc.roundedRect(margin, y, maxWidth, wH, 1.5, 1.5, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(146, 64, 14);
    doc.text('MANDATORY ELECTRICAL SAFETY NOTICE', margin + 4, y + 5.2);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.6);
    doc.setTextColor(120, 53, 15);
    doc.text(wLines, margin + 4, y + 9.5);
    y += wH + 7;
  }

  // ---------------- Sign-Off / Approval Block ----------------
  if (includeSignOff) {
    const signH = 25;
    ensureSpace(signH + 4);
    const boxW = (maxWidth - 8) / 3;
    const boxes = [
      { role: 'Prepared By', name: prepVal },
      { role: 'Checked By', name: chkVal },
      { role: 'Approved By (Site Engg.)', name: 'Name / License No.' },
    ];
    boxes.forEach((b, idx) => {
      const bx = margin + idx * (boxW + 4);
      doc.setDrawColor(203, 213, 225);
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(bx, y, boxW, signH, 1.2, 1.2, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.2);
      doc.setTextColor(100, 116, 139);
      doc.text(b.role.toUpperCase(), bx + 3, y + 4.8);
      doc.setDrawColor(203, 213, 225);
      doc.line(bx + 3, y + 16.5, bx + boxW - 3, y + 16.5);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.4);
      doc.setTextColor(51, 65, 85);
      const clipped = doc.splitTextToSize(b.name, boxW - 6)[0] || b.name;
      doc.text(clipped, bx + 3, y + 20.4);
      doc.setFontSize(6.5);
      doc.setTextColor(148, 163, 184);
      doc.text('Signature & Date', bx + 3, y + 23.6);
    });
    y += signH + 4;
  }

  // ---------------- Running Footers (Page X of Y) ----------------
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, pageHeight - 13, pageWidth - margin, pageHeight - 13);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      sanitizePdfText(`Electro Calc Pro  |  ${reportId}  |  Generated ${generatedAt}`),
      margin,
      pageHeight - 8
    );
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - margin, pageHeight - 8, { align: 'right' });
  }

  const safeTitle = payload.calculatorTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const filename = `electro-calc-${safeTitle}-${reportId.toLowerCase()}.pdf`;
  doc.save(filename);
  return filename;
}
