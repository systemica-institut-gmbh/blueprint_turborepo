export type PaginationInput = {
  limit?: number;
  offset?: number;
  sort?: string;
};

export type NormalizedPagination = {
  limit: number;
  offset: number;
  sort: string;
  page: number;
};

export function normalizePagination(
  input?: PaginationInput,
  options?: { defaultSort?: string },
): NormalizedPagination {
  const limit = input?.limit ?? 20;
  const offset = input?.offset ?? 0;
  const sort = input?.sort ?? options?.defaultSort ?? "-createdAt";
  const page = Math.floor(offset / Math.max(limit, 1)) + 1;

  return { limit, offset, sort, page };
}

export function buildPaginationMeta(
  total: number,
  pagination: NormalizedPagination,
) {
  return {
    pagination: {
      page: pagination.page,
      limit: pagination.limit,
      total,
    },
  };
}
