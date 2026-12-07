import NavIcon from './NavIcon.jsx';

export default function DataTable({
  columns,
  rows,
  meta,
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Buscar...',
  onSort,
  onPageChange,
  onLimitChange,
  limitDisabled = false,
  onRowClick,
  loading = false,
  emptyText = 'No se encontraron resultados con ese filtro.',
  extraToolbar = null,
}) {
  const page = meta?.page || 1;
  const totalPages = meta?.totalPages || 1;
  const total = meta?.total ?? rows.length;

  return (
    <div>
      {(onSearchChange || extraToolbar) && (
        <div className="dt-toolbar">
          {onSearchChange && (
            <div className="dt-search-wrap">
              <span className="dt-search-icon">
                <NavIcon name="search" size={16} />
              </span>
              <input
                type="text"
                className="form-input dt-search"
                placeholder={searchPlaceholder}
                value={searchValue}
                onChange={(e) => onSearchChange(e.target.value)}
              />
            </div>
          )}
          {extraToolbar}
        </div>
      )}

      <div className="dt-scroll">
        <table className="dt-table">
          <thead>
            <tr>
              {columns.map((col) => {
                const isSorted = meta?.sortBy === col.key;
                const dirIcon = isSorted ? (meta?.sortDir === 'desc' ? ' ▼' : ' ▲') : ' ↕';
                return (
                  <th key={col.key} style={{ textAlign: col.align || 'left' }}>
                    {col.sortable && onSort ? (
                      <button type="button" className="sort-btn" onClick={() => onSort(col.key)}>
                        <span>{col.label}</span>
                        <span style={{ opacity: isSorted ? 1 : 0.45, fontSize: '11px' }}>{dirIcon}</span>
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
                <td colSpan={columns.length} style={{ textAlign: 'center', padding: '24px', color: 'var(--text-500)' }}>
                  Cargando información...
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} style={{ textAlign: 'center', padding: '24px', color: 'var(--text-500)' }}>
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
        </table>
      </div>

      <div className="dt-footer">
        <span>
          Mostrando <strong>{rows.length}</strong> de <strong>{total}</strong> · Página {page} de {totalPages}
        </span>
        <div className="dt-pager">
          {onLimitChange && (
            <select
              className="form-select"
              style={{ width: 'auto', padding: '6px 10px', fontSize: '12.5px' }}
              value={meta?.limit || 6}
              disabled={limitDisabled || loading}
              onChange={(e) => onLimitChange(Number(e.target.value))}
              aria-label="Registros por página"
            >
              <option value={5}>5 por pág.</option>
              <option value={6}>6 por pág.</option>
              <option value={10}>10 por pág.</option>
              <option value={20}>20 por pág.</option>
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
