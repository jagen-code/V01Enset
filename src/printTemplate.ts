import { ServiceReport } from './types';

// Helper function to parse daily progress notes into structured rows of (Date, Description, Remarks)
export function parseDailyProgress(text: string | undefined): Array<{ date: string; description: string; remarks: string }> {
  if (!text) return [];
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  return lines.map(line => {
    let date = '';
    let description = line;
    let remarks = '';

    // Regex to match dates/days at the start of a line (e.g. "01/07/2026 - desc" or "Day 1: desc" or "2026-07-02: desc")
    const match = line.match(/^([0-9a-zA-Z\s\/.,-]{2,18})(?:\s*[:|-]\s*)(.*)$/);
    if (match) {
      const possibleDate = match[1].trim();
      // Ensure the matched prefix looks like a date, day, or week to qualify
      if (/[\d]/i.test(possibleDate) || /^(day|week|mon|tue|wed|thu|fri|sat|sun|date)/i.test(possibleDate)) {
        date = possibleDate;
        description = match[2].trim();
      }
    }

    // Search for Remarks keyword in the description
    const remarksRegex = /(?:Remarks|Remark|Note|Remarks:|Remark:|Note:)\s*(.*)$/i;
    const remMatch = description.match(remarksRegex);
    if (remMatch) {
      remarks = remMatch[1].trim();
      // Strip remarks section from the description
      description = description.replace(/(?:Remarks|Remark|Note|Remarks:|Remark:|Note:)\s*.*$/i, '').trim();
      // Clean trailing punctuation
      description = description.replace(/[:;,\s-]+$/, '').trim();
    }

    // Fallback paren-matching for quick remarks e.g. "Completed calibration (+/-0.1% error)"
    if (!remarks) {
      const parenMatch = description.match(/\(([^)]+)\)$/);
      if (parenMatch && parenMatch[1].length < 50) {
        remarks = parenMatch[1];
        description = description.replace(/\s*\([^)]+\)$/, '').trim();
      }
    }

    return {
      date: date || 'Ongoing',
      description: description || line,
      remarks: remarks || 'Completed successfully'
    };
  });
}

export function generateReportHtml(report: Partial<ServiceReport>, currentUserName: string, logoUrl?: string): string {
  const reportDate = report.date || new Date().toISOString().slice(0, 10);
  const parsedProgress = parseDailyProgress(report.dailyProgress);

  return `
    <html>
      <head>
        <title>Technical Service Report - ${report.id || 'Draft'}</title>
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;700&display=swap" rel="stylesheet">
        <style>
          @page {
            size: A4;
            margin: 1.6cm 1.6cm;
          }
          body {
            font-family: 'Inter', sans-serif;
            color: #1F2937;
            background: #FFFFFF;
            line-height: 1.5;
            margin: 0;
            padding: 0;
            font-size: 13px;
          }
          
          /* Main margins alignment */
          .page-container {
            max-width: 100%;
            margin: 0 auto;
          }

          /* Header Section with Enset Logo */
          .header-container {
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-bottom: 2px solid #002554;
            padding-bottom: 15px;
            margin-bottom: 25px;
          }
          .logo-area {
            display: flex;
            align-items: center;
          }
          .title-area {
            text-align: right;
          }
          .doc-type-title {
            font-size: 20px;
            font-weight: 800;
            color: #002554;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            margin: 0;
          }
          .doc-type-subtitle {
            font-size: 11px;
            color: #4B5563;
            font-weight: 500;
            margin-top: 2px;
          }

          /* Horizontal Metadata Matrix Layout */
          .meta-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 25px;
            font-size: 11px;
            background: #FAF9F6;
          }
          .meta-table th, .meta-table td {
            border: 1px solid #D1D1C7;
            padding: 8px 12px;
            text-align: left;
          }
          .meta-table th {
            font-weight: 700;
            color: #002554;
            background: #EBF1F5;
            width: 16%;
            text-transform: uppercase;
            font-size: 10px;
            letter-spacing: 0.25px;
          }
          .meta-table td {
            width: 34%;
            color: #1F2937;
            font-weight: 500;
          }

          /* General Report Body Text Block */
          .report-body-text {
            font-size: 13.5px;
            line-height: 1.7;
            white-space: pre-wrap;
            color: #374151;
            margin-bottom: 25px;
          }

          /* Elegant Individual Box for Each Section */
          .report-box {
            border: 1.5px solid #D1D1C7;
            border-radius: 8px;
            padding: 18px;
            margin-bottom: 25px;
            background: #FFFFFF;
            page-break-inside: avoid;
            box-shadow: 0 1px 3px rgba(0,0,0,0.02);
          }
          .report-box-title {
            font-weight: 800;
            font-size: 12.5px;
            text-transform: uppercase;
            color: #002554;
            letter-spacing: 0.75px;
            border-bottom: 1.5px solid #002554;
            padding-bottom: 6px;
            margin-bottom: 12px;
          }
          .report-box-content {
            font-size: 13px;
            line-height: 1.6;
            color: #374151;
            white-space: pre-wrap;
          }

          /* Structured Daily Update Progress Table */
          .progress-table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 6px;
            font-size: 12px;
          }
          .progress-table th, .progress-table td {
            border: 1px solid #D1D1C7;
            padding: 10px 12px;
            text-align: left;
          }
          .progress-table th {
            background: #EBF1F5;
            font-weight: 700;
            color: #002554;
            text-transform: uppercase;
            font-size: 10px;
            letter-spacing: 0.5px;
          }
          .progress-table .col-date {
            width: 18%;
            font-weight: 600;
            color: #1F2937;
          }
          .progress-table .col-desc {
            width: 57%;
            line-height: 1.5;
          }
          .progress-table .col-remarks {
            width: 25%;
            font-style: italic;
            color: #4B5563;
            font-weight: 500;
          }

          /* Custom 500 x 500px Images Resize with elegant frames */
          .image-grid {
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 20px;
            margin-top: 12px;
          }
          .image-wrapper {
            display: flex;
            flex-direction: column;
            align-items: center;
            border: 1.5px solid #D1D1C7;
            border-radius: 6px;
            padding: 10px;
            background: #FAF9F6;
            page-break-inside: avoid;
          }
          .report-image {
            width: 500px;
            height: 500px;
            object-fit: cover;
            border: 1px solid #C4C4BC;
            border-radius: 4px;
          }
          .image-caption {
            font-size: 10px;
            color: #4B5563;
            margin-top: 8px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.5px;
          }

          /* Approvals Layout */
          .signatures-section {
            margin-top: 35px;
            border-top: 2px solid #002554;
            padding-top: 20px;
            page-break-inside: avoid;
          }
          .signatures-title {
            font-size: 12px;
            font-weight: 800;
            color: #002554;
            text-transform: uppercase;
            margin-bottom: 12px;
            letter-spacing: 0.5px;
          }
          .signatures-grid {
            display: grid;
            grid-template-cols: 1fr 1fr 1fr;
            gap: 15px;
          }
          .sig-box {
            border: 1px solid #D1D1C7;
            border-radius: 6px;
            padding: 10px;
            background: #FAF9F6;
          }
          .sig-title {
            font-size: 9.5px;
            font-weight: 800;
            text-transform: uppercase;
            color: #4B5563;
            border-bottom: 1px solid #D1D1C7;
            padding-bottom: 4px;
            margin-bottom: 8px;
            letter-spacing: 0.25px;
          }
          .sig-name {
            font-size: 11px;
            font-weight: 600;
            color: #1F2937;
            margin-bottom: 6px;
          }
          .sig-draw {
            font-family: 'Georgia', serif;
            font-style: italic;
            font-size: 14px;
            color: #002554;
            border: 1px dashed #C4C4BC;
            background: white;
            padding: 6px 4px;
            border-radius: 4px;
            letter-spacing: 0.5px;
            text-align: center;
          }
          .sig-empty {
            font-size: 9.5px;
            color: #9CA3AF;
            font-style: italic;
            text-align: center;
            padding: 6px 4px;
          }

          /* Certificate Page Design */
          .certificate-page {
            page-break-before: always;
            margin-top: 40px;
            border: 3px double #002554;
            padding: 25px;
            background: #FCFBF9;
            border-radius: 8px;
            position: relative;
            color: #1F2937;
          }
          .cert-title-container {
            text-align: center;
            margin-bottom: 20px;
          }
          .cert-subtitle {
            font-size: 9px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 1.5px;
            color: #4B5563;
          }
          .cert-title {
            font-size: 18px;
            font-weight: 800;
            color: #002554;
            text-transform: uppercase;
            letter-spacing: 1px;
            margin-top: 4px;
          }
          .cert-subject {
            font-size: 12px;
            font-weight: 700;
            text-transform: uppercase;
            margin-bottom: 20px;
            border-bottom: 1.5px solid #002554;
            padding-bottom: 6px;
            color: #111;
          }
          .cert-subject span {
            font-weight: 800;
            color: #000;
          }
          .cert-text {
            font-size: 12px;
            line-height: 1.7;
            color: #374151;
            text-align: justify;
            margin-bottom: 30px;
          }
          .cert-footer-row {
            display: flex;
            justify-content: space-between;
            align-items: flex-end;
          }
          .cert-signatures {
            width: 60%;
            display: grid;
            grid-template-cols: 1fr 1fr;
            gap: 20px;
          }
          .cert-sig-box {
            border-top: 1px solid #D1D1C7;
            padding-top: 8px;
          }
          .cert-sig-label {
            font-size: 9px;
            font-weight: 700;
            text-transform: uppercase;
            color: #4B5563;
            margin-bottom: 4px;
          }
          .cert-sig-name {
            font-size: 11px;
            font-weight: 600;
            color: #1F2937;
          }
          .cert-sig-date {
            font-size: 8.5px;
            color: #6B7280;
            margin-top: 2px;
          }
          .cert-stamp-container {
            width: 120px;
            text-align: center;
          }

          .footer {
            margin-top: 40px;
            border-top: 1px solid #D1D1C7;
            padding-top: 12px;
            font-size: 10px;
            color: #6B7280;
            display: flex;
            flex-direction: column;
            gap: 6px;
          }
          .footer-row {
            display: flex;
            justify-content: space-between;
            align-items: center;
          }
          .footer-disclaimer {
            font-size: 8.5px;
            color: #8B8B7A;
            font-style: italic;
            text-align: center;
            border-top: 1px dashed #E5E7EB;
            padding-top: 6px;
            margin-top: 4px;
          }
          .page-number {
            font-weight: 600;
          }

          @page {
            size: auto;
            margin: 20mm 15mm 25mm 15mm;
            @bottom-left {
              content: "${(report.title || 'Technical Service Report').replace(/"/g, '\\"')}${report.workOrder ? ` • Work Order: ${(report.workOrder).replace(/"/g, '\\"')}` : ''}";
              font-family: 'Inter', 'Helvetica', 'Arial', sans-serif;
              font-size: 8px;
              color: #6B7280;
              border-top: 0.5px solid #E5E7EB;
              padding-top: 8px;
            }
            @bottom-center {
              content: "Disclaimer: Ensetcorp reserves all rights for the content of this report.";
              font-family: 'Inter', 'Helvetica', 'Arial', sans-serif;
              font-size: 7.5px;
              color: #8B8B7A;
              font-style: italic;
              border-top: 0.5px solid #E5E7EB;
              padding-top: 8px;
            }
            @bottom-right {
              content: "Page " counter(page);
              font-family: 'Inter', 'Helvetica', 'Arial', sans-serif;
              font-size: 8px;
              font-weight: bold;
              color: #6B7280;
              border-top: 0.5px solid #E5E7EB;
              padding-top: 8px;
            }
          }

          .print-layout-table {
            width: 100%;
            border-collapse: collapse;
            border: none;
            margin: 0;
            padding: 0;
          }
          .print-layout-table > thead > tr > td {
            border: none;
            padding: 0;
          }
          .print-layout-table > tbody > tr > td {
            border: none;
            padding: 0;
          }

          @media print {
            body { 
              padding-bottom: 10px; 
            }
            .no-print { display: none; }
            .footer {
              display: none !important;
            }
            thead {
              display: table-header-group;
            }
            tbody {
              display: table-row-group;
            }
          }
        </style>
      </head>
      <body>
        <div class="page-container">
          <table class="print-layout-table">
            <thead>
              <tr>
                <td>
                  <!-- Beautiful Header with Vector ENSET Logo -->
                  <div class="header-container">
                    <div class="logo-area">
                      ${logoUrl ? `<img src="${logoUrl}" style="height:60px; max-width:220px; object-fit:contain;" />` : `
                      <svg width="220" height="60" viewBox="0 0 210 60" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <!-- Gear icon on the left (centered at cx=30, cy=30) -->
                        <g fill="#002554">
                          <!-- Gear outer teeth -->
                          <circle cx="30" cy="30" r="18" />
                          <rect x="28" y="8" width="4" height="44" rx="1" transform="rotate(0 30 30)" />
                          <rect x="28" y="8" width="4" height="44" rx="1" transform="rotate(30 30 30)" />
                          <rect x="28" y="8" width="4" height="44" rx="1" transform="rotate(60 30 30)" />
                          <rect x="28" y="8" width="4" height="44" rx="1" transform="rotate(90 30 30)" />
                          <rect x="28" y="8" width="4" height="44" rx="1" transform="rotate(120 30 30)" />
                          <rect x="28" y="8" width="4" height="44" rx="1" transform="rotate(150 30 30)" />
                          
                          <!-- Gear inner ring cutout -->
                          <circle cx="30" cy="30" r="14" fill="#FFFFFF" />
                          <circle cx="30" cy="30" r="11" />
                          <circle cx="30" cy="30" r="8" fill="#FFFFFF" />
                          
                          <!-- Stylized letter 'E' inside gear -->
                          <path d="M 33 22 A 8 8 0 0 0 25 30 A 8 8 0 0 0 33 38 L 33 34.5 A 4.5 4.5 0 0 1 29.5 30 A 4.5 4.5 0 0 1 33 25.5 Z" />
                          <rect x="27.5" y="28.5" width="7" height="3" />
                        </g>
                        <!-- Text "ENSET" on the right in premium red -->
                        <text x="60" y="39" font-family="'Inter', 'Arial Black', sans-serif" font-weight="900" font-size="28" fill="#D2232A" letter-spacing="0.5">ENSET</text>
                      </svg>
                      `}
                    </div>
                    <div class="title-area">
                      <h1 class="doc-type-title">Technical Service Report</h1>
                      <div class="doc-type-subtitle">Work Order No: ${report.workOrder || '-'}</div>
                    </div>
                  </div>
                </td>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>

          <!-- Horizontal Structured Metadata Grid -->
          <table class="meta-table">
            <tr>
              <th>Report ID</th>
              <td>${report.id || 'RP0[Draft]'}</td>
              <th>Date</th>
              <td>${reportDate}</td>
            </tr>
            <tr>
              <th>Title</th>
              <td>${report.title || 'Untitled Technical Service Report'}</td>
              <th>Technician</th>
              <td>${report.technician || currentUserName}</td>
            </tr>
            <tr>
              <th>Status</th>
              <td>${report.status || 'Draft'}</td>
              <th>Work Order</th>
              <td>${report.workOrder || 'N/A'}</td>
            </tr>
            <tr>
              <th>End User</th>
              <td>${report.endUser || 'N/A'}</td>
              <th>Company</th>
              <td>${report.company || 'N/A'}</td>
            </tr>
            <tr>
              <th>Client</th>
              <td>${report.client || 'N/A'}</td>
              <th>Site Name</th>
              <td>${report.siteName || 'N/A'}</td>
            </tr>
            <tr>
              <th>Mob Date</th>
              <td>${report.mobDate || 'N/A'}</td>
              <th>Demob Date</th>
              <td>${report.demobDate || 'N/A'}</td>
            </tr>
          </table>

          <!-- General Compiled Report Text -->
          ${report.content ? `
            <div class="report-body-text">
              ${report.content}
            </div>
          ` : ''}

          <!-- Structured Detail Sections as individual beautiful boxes -->
          ${report.summary ? `
            <div class="report-box">
              <div class="report-box-title">Summary</div>
              <div class="report-box-content">${report.summary}</div>
            </div>
          ` : ''}

          ${report.technicalNotes ? `
            <div class="report-box">
              <div class="report-box-title">Technical Notes</div>
              <div class="report-box-content">${report.technicalNotes}</div>
            </div>
          ` : ''}

          ${parsedProgress.length > 0 ? `
            <div class="report-box">
              <div class="report-box-title">Daily Progress Overview</div>
              <table class="progress-table">
                <thead>
                  <tr>
                    <th class="col-date">Date / Day</th>
                    <th class="col-desc">Work Item Description</th>
                    <th class="col-remarks">Remarks / Status</th>
                  </tr>
                </thead>
                <tbody>
                  ${parsedProgress.map(row => `
                    <tr>
                      <td class="col-date">${row.date}</td>
                      <td class="col-desc">${row.description}</td>
                      <td class="col-remarks">${row.remarks}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          ` : ''}

          ${(report.asFoundNote || (report.asFoundImages && report.asFoundImages.length > 0)) ? `
            <div class="report-box">
              <div class="report-box-title">As Found Conditions</div>
              ${report.asFoundNote ? `<div class="report-box-content" style="margin-bottom: 15px;">${report.asFoundNote}</div>` : ''}
              ${report.asFoundImages && report.asFoundImages.length > 0 ? `
                <div class="image-grid">
                  ${report.asFoundImages.map((img, idx) => `
                    <div class="image-wrapper">
                      <img src="${img}" class="report-image" alt="As Found ${idx+1}" />
                      <div class="image-caption" style="margin-top: 6px; font-weight: 600; font-size: 11px; color: #1c1d1a;">
                        ${(report.asFoundImageDescriptions && report.asFoundImageDescriptions[idx]) 
                          ? report.asFoundImageDescriptions[idx] 
                          : `As Found Image #${idx+1}`}
                      </div>
                    </div>
                  `).join('')}
                </div>
              ` : ''}
            </div>
          ` : ''}

          ${(report.asLeftNote || (report.asLeftImages && report.asLeftImages.length > 0)) ? `
            <div class="report-box">
              <div class="report-box-title">As Left / Deliverable State</div>
              ${report.asLeftNote ? `<div class="report-box-content" style="margin-bottom: 15px;">${report.asLeftNote}</div>` : ''}
              ${report.asLeftImages && report.asLeftImages.length > 0 ? `
                <div class="image-grid">
                  ${report.asLeftImages.map((img, idx) => `
                    <div class="image-wrapper">
                      <img src="${img}" class="report-image" alt="As Left ${idx+1}" />
                      <div class="image-caption" style="margin-top: 6px; font-weight: 600; font-size: 11px; color: #1c1d1a;">
                        ${(report.asLeftImageDescriptions && report.asLeftImageDescriptions[idx]) 
                          ? report.asLeftImageDescriptions[idx] 
                          : `As Left Image #${idx+1}`}
                      </div>
                    </div>
                  `).join('')}
                </div>
              ` : ''}
            </div>
          ` : ''}

          ${report.safetyCompliance ? `
            <div class="report-box">
              <div class="report-box-title">Safety & Compliance Notes</div>
              <div class="report-box-content">${report.safetyCompliance}</div>
            </div>
          ` : ''}

          ${report.recommendations ? `
            <div class="report-box">
              <div class="report-box-title">Recommendations</div>
              <div class="report-box-content">${report.recommendations}</div>
            </div>
          ` : ''}

          <!-- Approvals & Signatures Section -->
          <div class="signatures-section">
            <div class="signatures-title">Workflow Approvals & Signoffs</div>
            <div class="signatures-grid">
              <div class="sig-box">
                <div class="sig-title">Prepared By (Technician/Engineer)</div>
                <div class="sig-name">Name: ${report.preparedBy || 'N/A'}</div>
                ${report.preparedBySig ? `<div class="sig-draw">${report.preparedBySig}</div>` : `<div class="sig-empty">Pending Signature</div>`}
              </div>
              <div class="sig-box">
                <div class="sig-title">Reviewed By (Operations Manager)</div>
                <div class="sig-name">Name: ${report.reviewedBy || 'N/A'}</div>
                ${report.reviewedBySig ? `<div class="sig-draw">${report.reviewedBySig}</div>` : `<div class="sig-empty">Pending Signature</div>`}
              </div>
              <div class="sig-box">
                <div class="sig-title">Approved By (Client Rep)</div>
                <div class="sig-name">Name: ${report.approvedBy || 'N/A'}</div>
                ${report.approvedBySig ? `<div class="sig-draw">${report.approvedBySig}</div>` : `<div class="sig-empty">Pending Signature</div>`}
              </div>
            </div>
          </div>

          <!-- Certificate of Completion & Acceptance Page -->
          <div class="certificate-page">
            <div class="cert-title-container">
              <div class="cert-subtitle">Official Deliverable Certification</div>
              <div class="cert-title">Certificate of Completion & Acceptance</div>
            </div>
            
            <div class="cert-subject">
              Subject: <span>${report.title || 'Untitled Technical Service Project'}</span>
            </div>
            
            <div class="cert-text">
              This is to certify that EnsetCorp has satisfactorily and fully completed all work items as outlined in the
              scope of work for the above-referenced project. It is further certified that the work performed by
              EnsetCorp has been inspected and accepted as being in compliance with the specified material
              standards, workmanship, and all relevant contractual obligations. EnsetCorp acknowledges that the
              issuance of this Certificate serves as confirmation of your acceptance of the completed work and
              relieves EnsetCorp of any further obligations under the Contract, including compliance with guarantee
              provisions, except as expressly provided therein. This acknowledgment includes confirmation that the
              works are free from all apparent defects, except those specifically documented and agreed upon. This
              Certificate further certifies that the work described herein has been inspected under your supervision
              and is deemed practically complete and acceptable, in accordance with the clauses of the governing
              Contract or Purchase Order, and subject to the applicable Terms and Conditions of the Contract.
            </div>
            
            <div class="cert-footer-row">
              <div class="cert-signatures">
                <div class="cert-sig-box">
                  <div class="cert-sig-label">Client / End User Acceptance</div>
                  <div class="cert-sig-name">Name: ${report.approvedBy || 'Authorized Client Rep'}</div>
                  <div style="display: flex; align-items: center; gap: 8px; margin: 6px 0;">
                    <div style="width: 10px; height: 10px; border: 1.5px solid #002554; box-sizing: border-box; display: inline-block; flex-shrink: 0; background-color: ${report.approvedBySig ? '#002554' : 'transparent'};"></div>
                    ${report.approvedBySig ? `<div style="font-family: 'Georgia', serif; font-style: italic; font-size: 14px; color: #002554;">${report.approvedBySig}</div>` : `<div style="font-size: 10px; color: #aaa; font-style: italic;">Pending Signature</div>`}
                  </div>
                  <div class="cert-sig-date">Date: ${reportDate}</div>
                </div>
                <div class="cert-sig-box">
                  <div class="cert-sig-label">EnsetCorp Signatory</div>
                  <div class="cert-sig-name">Name: ${report.preparedBy || 'Technical Engineer'}</div>
                  <div style="display: flex; align-items: center; gap: 8px; margin: 6px 0;">
                    <div style="width: 10px; height: 10px; border: 1.5px solid #002554; box-sizing: border-box; display: inline-block; flex-shrink: 0; background-color: ${report.preparedBySig ? '#002554' : 'transparent'};"></div>
                    ${report.preparedBySig ? `<div style="font-family: 'Georgia', serif; font-style: italic; font-size: 14px; color: #002554;">${report.preparedBySig}</div>` : `<div style="font-size: 10px; color: #aaa; font-style: italic;">Pending Signature</div>`}
                  </div>
                  <div class="cert-sig-date">Date: ${reportDate}</div>
                </div>
              </div>
              
              <div class="cert-stamp-container">
                <!-- Premium Vector Blue Stamp representing official physical stamping -->
                <svg width="115" height="115" viewBox="0 0 140 140" style="display: block; margin: 0 auto; filter: drop-shadow(1px 1px 1.5px rgba(0,0,0,0.12)); transform: rotate(-8deg);">
                  <circle cx="70" cy="70" r="66" fill="none" stroke="#2563eb" stroke-width="2.5" />
                  <circle cx="70" cy="70" r="44" fill="none" stroke="#2563eb" stroke-width="1.5" />
                  <path id="printCertTextPath" d="M 12 70 A 58 58 0 0 1 128 70" fill="none" stroke="none" />
                  <text font-family="'Inter', sans-serif" font-weight="bold" font-size="11.5" fill="#2563eb" letter-spacing="1">
                    <textPath href="#printCertTextPath" xlink:href="#printCertTextPath" startOffset="50%" text-anchor="middle">
                      ENSETCORP SDN. BHD.
                    </textPath>
                  </text>
                  <text x="70" y="121" font-family="'Inter', sans-serif" font-size="14" fill="#2563eb" text-anchor="middle">★</text>
                  <text x="70" y="75" font-family="'Courier New', monospace" font-weight="900" font-size="14" fill="#2563eb" text-anchor="middle" letter-spacing="0.5">853668</text>
                </svg>
              </div>
            </div>
          </div>
                </td>
              </tr>
            </tbody>
          </table>

          <!-- Document Footer -->
          <div class="footer">
            <div class="footer-row">
              <div>
                <strong>${report.title || 'Untitled Technical Service Report'}</strong> 
                ${report.workOrder ? `• Work Order: ${report.workOrder}` : ''}
              </div>
              <div class="page-number font-semibold text-xs text-gray-400">Print Preview Active (Natively Numbered in Print)</div>
            </div>
            <div class="footer-disclaimer">
              Disclaimer: Ensetcorp reserves all rights for the content of this report.
            </div>
          </div>
        </div>
        <script>
          window.onload = function() {
            setTimeout(function() {
              window.print();
            }, 300);
          }
        </script>
      </body>
    </html>
  `;
}

export function downloadReportAsWord(report: Partial<ServiceReport>, currentUserName: string, logoUrl?: string) {
  let html = generateReportHtml(report, currentUserName, logoUrl);
  
  // 1. Force Microsoft Word to open in Print Layout mode instead of Web Layout, and inject core styles
  const wordXmlHeader = `
    <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head>
        <!--[if gte mso 9]>
        <xml>
          <w:WordDocument>
            <w:View>Print</w:View>
            <w:Zoom>100</w:Zoom>
            <w:DoNotOptimizeForBrowser/>
          </w:WordDocument>
        </xml>
        <![endif]-->
  `;
  
  // Replace the HTML tag with Word namespace and add XML header inside head
  html = html.replace(/<html[^>]*>/, '');
  html = html.replace('<head>', wordXmlHeader);
  
  // 2. Word doesn't run the print script block, but we strip it to prevent security warnings or parsing errors
  html = html.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '');
  
  // 3. Make relative image paths absolute so Word can download and render them over the web
  if (typeof window !== 'undefined') {
    const origin = window.location.origin;
    // Replace leading slashes for absolute uploads paths
    html = html.replace(/src="\/uploads\//g, `src="${origin}/uploads/`);
    // Replace non-leading slashes for uploads paths
    html = html.replace(/src="uploads\//g, `src="${origin}/uploads/`);
  }
  
  // 4. Create the download blob using the application/msword mime type
  const blob = new Blob(['\ufeff' + html], {
    type: 'application/msword;charset=utf-8'
  });
  
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  
  // Generate clean safe filename
  const sanitizedTitle = (report.title || 'service-report')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  const reportId = report.id || 'draft';
  a.download = `service-report-${reportId}-${sanitizedTitle}.doc`;
  
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

