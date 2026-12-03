export default function ReportTable({
  columns,
  rows,
  meta,
  headerVariant = 'dark',
  loading = false,
  emptyText = 'No se encontraron registros para los filtros seleccionados.',
  onSort,
  onPageChange,
  onLimitChange,
  onRowClick,
  footerRow = null,
}) {
  const page = meta?.page || 1;
  const totalPages = meta?.totalPages || 1;
  const total = meta?.total ?? rows.length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <div className="report-table-wrap">
        <table className={`report-table ${headerVariant === 'soft' ? 'header-soft' : 'header-dark'}`}>
          <thead>
            <tr>
              {columns.map((col) => {
                const isSorted = meta?.sortBy === col.key;
                const dirIcon = isSorted ? (meta?.sortDir === 'desc' ? '▼' : '▲') : '↕';
                const justify = col.align === 'right' ? 'flex-end' : 'flex-start';
                return (
                  <th key={col.key} style={{ textAlign: col.align || 'left' }}>
                    {col.sortable && onSort ? (
                      <button
                        type="button"
                        className="sort-btn"
                        style={{ justifyContent: justify }}
                        onClick={() => onSort(col.key)}
                      >
                        <span>{col.label}</span>
                        <span style={{ opacity: isSorted ? 1 : 0.55, fontSize: '11px' }}>
                          {dirIcon}
                        </span>
                      </button>
                    ) : (
                      col.label
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td
                  colSpan={columns.length}
                  style={{ textAlign: 'center', padding: '26px', color: 'var(--text-500)' }}
                >
                  Consultando PostgreSQL...
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  style={{ textAlign: 'center', padding: '26px', color: 'var(--text-500)' }}
                >
                  {emptyText}
                </td>
              </tr>
            ) : (
              rows.map((row, idx) => (
                <tr
                  key={row._rowKey || idx}
                  className={onRowClick ? 'clickable' : ''}
                  onClick={() => onRowClick && onRowClick(row)}
                >
                  {columns.map((col) => (
                    <td key={col.key} style={{ textAlign: col.align || 'left' }}>
                      {col.render ? col.render(row) : row[col.key] ?? '—'}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>

          {footerRow && rows.length > 0 && <tfoot>{footerRow}</tfoot>}
        </table>
      </div>

      <div className="dt-footer">
        <span>
          Mostrando <strong>{rows.length}</strong> de <strong>{total}</strong> registro(s) · Página{' '}
          {page} de {totalPages}
        </span>

        <div className="dt-pager">
          {onLimitChange && (
            <select
              className="form-select"
              style={{ width: 'auto', padding: '6px 10px', fontSize: '12.5px' }}
              value={meta?.limit || 10}
              onChange={(e) => onLimitChange(Number(e.target.value))}
              aria-label="Registros por página"
            >
              <option value={5}>5 por pág.</option>
              <option value={10}>10 por pág.</option>
              <option value={20}>20 por pág.</option>
              <option value={50}>50 por pág.</option>
            </select>
          )}
          <button
            type="button"
            className="btn-sm"
            disabled={page <= 1 || loading}
            onClick={() => onPageChange && onPageChange(page - 1)}
          >
            Anterior
          </button>
          <button
            type="button"
            className="btn-sm"
            disabled={page >= totalPages || loading}
            onClick={() => onPageChange && onPageChange(page + 1)}
          >
            Siguiente
          </button>
        </div>
      </div>
    </div>
  );
}
