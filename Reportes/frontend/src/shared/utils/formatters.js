export function formatNumber(val) {
  return Number(val || 0).toLocaleString('es-VE');
}

export function formatCategoryLabel(catString) {
  if (!catString || catString === 'Sin categoría') return 'Sin categoría';
  const labels = {
    hito_turistico: 'Hito Turístico',
    hito_cultural: 'Hito Cultural',
    hito_natural: 'Hito Natural',
  };
  return String(catString)
    .split(',')
    .map((c) => c.trim())
    .map((c) => labels[c] || c)
    .join(', ');
}

export function formatEmissionDate(date = new Date()) {
  return date.toLocaleDateString('es-VE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function getStatusClass(estadoOperativo) {
  if (estadoOperativo === 'Disponible') return 'status-disponible';
  if (estadoOperativo === 'En restauración') return 'status-restauracion';
  if (estadoOperativo === 'Clausurado temporalmente') return 'status-clausurado';
  return 'status-cerrado';
}

export function downloadCsv(filename, headers, rows) {
  const escapeCell = (v) => {
    const str = String(v ?? '');
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const lines = [
    headers.map(escapeCell).join(','),
    ...rows.map((r) => r.map(escapeCell).join(',')),
  ];
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
