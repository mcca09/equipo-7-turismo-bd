import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

/**
 * Genera y descarga un archivo PDF institucional directamente usando jsPDF + autoTable.
 */
export function exportReportPdf({
  filename,
  reportCode,
  title,
  subtitle,
  emissionDate,
  filtersText,
  source,
  kpis = [],
  head = [],
  body = [],
  foot = null,
  columnStyles = {},
  headerVariant = 'dark',
  footnote = '',
}) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'letter' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2;

  // Banner superior institucional
  doc.setFillColor(20, 58, 42);
  doc.rect(marginX, 12, contentWidth, 25, 'F');

  doc.setTextColor(220, 238, 227);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('RUTAS VENEZUELA', marginX + 5, 18.5);
  doc.text(`${reportCode}  |  EMISIÓN: ${emissionDate}`, pageWidth - marginX - 5, 18.5, {
    align: 'right',
  });

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(15);
  doc.text(title, marginX + 5, 26);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(230, 242, 235);
  doc.text(subtitle || '', marginX + 5, 32.5);

  let cursorY = 43;

  // Filtros aplicados y origen SQL
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(20, 58, 42);
  doc.text(`Filtros aplicados: `, marginX, cursorY);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(57, 77, 66);
  doc.text(filtersText || 'Sin filtros', marginX + 29, cursorY, {
    maxWidth: contentWidth - 29,
  });

  cursorY += 5;
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(20, 58, 42);
  doc.text('Origen BD:', marginX, cursorY);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(57, 77, 66);
  doc.text(source || 'PostgreSQL', marginX + 18, cursorY);

  cursorY += 5.5;

  // Tarjetas KPI en fila
  if (kpis.length > 0) {
    const gap = 2.5;
    const cardW = (contentWidth - gap * (kpis.length - 1)) / kpis.length;
    const cardH = 13;

    kpis.forEach((kpi, idx) => {
      const x = marginX + idx * (cardW + gap);
      doc.setFillColor(kpi.highlight ? 243 : 248, kpi.highlight ? 249 : 250, kpi.highlight ? 245 : 248);
      doc.setDrawColor(217, 228, 221);
      doc.roundedRect(x, cursorY, cardW, cardH, 1.8, 1.8, 'FD');

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.2);
      doc.setTextColor(99, 118, 108);
      doc.text(String(kpi.label), x + 2.5, cursorY + 4.5, { maxWidth: cardW - 5 });

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(kpi.highlight ? 27 : 19, kpi.highlight ? 80 : 36, kpi.highlight ? 57 : 26);
      doc.text(String(kpi.value), x + 2.5, cursorY + 10.5);
    });

    cursorY += cardH + 5;
  }

  const headStyles =
    headerVariant === 'soft'
      ? {
          fillColor: [235, 243, 238],
          textColor: [20, 58, 42],
          fontStyle: 'bold',
          lineColor: [217, 228, 221],
          lineWidth: 0.2,
        }
      : {
          fillColor: [27, 80, 57],
          textColor: [255, 255, 255],
          fontStyle: 'bold',
          lineColor: [20, 58, 42],
          lineWidth: 0.2,
        };

  autoTable(doc, {
    startY: cursorY,
    head,
    body,
    foot: foot || undefined,
    showFoot: foot ? 'lastPage' : 'never',
    margin: { left: marginX, right: marginX, bottom: 20 },
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8.3,
      cellPadding: 2.5,
      textColor: [57, 77, 66],
      lineColor: [228, 236, 231],
      lineWidth: 0.2,
      valign: 'middle',
    },
    headStyles,
    footStyles: {
      fillColor: [243, 249, 245],
      textColor: [20, 58, 42],
      fontStyle: 'bold',
      lineColor: [200, 218, 208],
      lineWidth: 0.25,
    },
    alternateRowStyles: {
      fillColor: [250, 252, 251],
    },
    columnStyles,
  });

  const finalY = doc.lastAutoTable?.finalY || cursorY;
  const pageHeight = doc.internal.pageSize.getHeight();
  if (footnote) {
    const noteY = Math.min(finalY + 6, pageHeight - 18);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(99, 118, 108);
    doc.text(footnote, marginX, noteY, { maxWidth: contentWidth });
  }

  const totalPages = doc.internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i += 1) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(99, 118, 108);
    doc.text('Rutas Venezuela · Reportes Estratégicos (Mariana Cabrera)', marginX, pageHeight - 8);
    doc.text(`Página ${i} de ${totalPages}`, pageWidth - marginX, pageHeight - 8, {
      align: 'right',
    });
  }

  doc.save(filename);
}
