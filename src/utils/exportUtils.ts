import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { AttendanceRecord, Student } from '../types.js';

/**
 * Export attendance records or student directory to PDF
 */
export function exportToPDF(
  title: string,
  headers: string[],
  rows: (string | number)[][],
  filename: string,
  summaryText?: string
) {
  const doc = new jsPDF();

  // Header Title
  doc.setFontSize(18);
  doc.setTextColor(30, 41, 59); // Slate-800
  doc.text(title, 14, 20);

  // Subtitle / Date stamp
  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139); // Slate-500
  doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 27);

  if (summaryText) {
    doc.setFontSize(10);
    doc.setTextColor(51, 65, 85);
    doc.text(summaryText, 14, 34);
  }

  const startY = summaryText ? 40 : 32;

  // Render Table
  autoTable(doc, {
    head: [headers],
    body: rows,
    startY,
    theme: 'striped',
    headStyles: {
      fillColor: [37, 99, 235], // Blue-600
      textColor: 255,
      fontStyle: 'bold'
    },
    styles: {
      fontSize: 9,
      cellPadding: 3
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252] // Slate-50
    }
  });

  doc.save(`${filename}.pdf`);
}

/**
 * Export records to Excel file (.xlsx)
 */
export function exportToExcel(
  sheetName: string,
  data: Record<string, any>[],
  filename: string
) {
  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
  XLSX.writeFile(workbook, `${filename}.xlsx`);
}

/**
 * Open browser print view for attendance or report table
 */
export function printReport(title: string, headers: string[], rows: (string | number)[][], summaryHtml?: string) {
  const printWindow = window.open('', '_blank');
  if (!printWindow) return;

  const tableRowsHtml = rows
    .map(
      row =>
        `<tr>${row.map(cell => `<td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;">${cell}</td>`).join('')}</tr>`
    )
    .join('');

  const tableHeadersHtml = headers
    .map(h => `<th style="padding: 10px 12px; background: #1e293b; color: white; text-align: left; font-size: 13px;">${h}</th>`)
    .join('');

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>${title} - Attendance Report</title>
        <style>
          body { font-family: system-ui, -apple-system, sans-serif; padding: 24px; color: #0f172a; }
          h1 { font-size: 22px; margin-bottom: 4px; color: #1e293b; }
          .meta { font-size: 12px; color: #64748b; margin-bottom: 20px; }
          .summary { background: #f8fafc; border: 1px solid #e2e8f0; padding: 12px; border-radius: 6px; margin-bottom: 20px; font-size: 14px; }
          table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 13px; }
          @media print {
            body { padding: 0; }
            button { display: none; }
          }
        </style>
      </head>
      <body>
        <h1>${title}</h1>
        <div class="meta">Student Attendance Management System | Printed on ${new Date().toLocaleString()}</div>
        ${summaryHtml ? `<div class="summary">${summaryHtml}</div>` : ''}
        <table>
          <thead>
            <tr>${tableHeadersHtml}</tr>
          </thead>
          <tbody>
            ${tableRowsHtml}
          </tbody>
        </table>
        <script>
          window.onload = function() {
            window.print();
          };
        </script>
      </body>
    </html>
  `);

  printWindow.document.close();
}
