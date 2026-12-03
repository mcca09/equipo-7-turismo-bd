/**
 * Extrae parámetros seguros de paginado y ordenamiento dinámico por columnas (whitelist).
 */
export function parsePagination(query, allowedSortColumns, defaultSort) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(query.limit, 10) || 6));
  const offset = (page - 1) * limit;

  const requestedSort = String(query.sortBy || '').trim();
  const sortBy = allowedSortColumns[requestedSort] ? requestedSort : defaultSort;
  const sortColumn = allowedSortColumns[sortBy];

  const sortDir = String(query.sortDir || 'asc').toLowerCase() === 'desc' ? 'DESC' : 'ASC';

  return { page, limit, offset, sortBy, sortColumn, sortDir };
}

export function buildPaginatedResponse({ rows, total, page, limit, sortBy, sortDir }) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return {
    ok: true,
    data: rows,
    meta: {
      total,
      page,
      limit,
      totalPages,
      sortBy,
      sortDir: sortDir.toLowerCase(),
    },
  };
}
