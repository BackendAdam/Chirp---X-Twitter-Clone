export interface CursorPaginationParams {
  cursor?: string;
  limit?: number;
}

export interface CursorPaginationResponse<T> {
  data: T[];
  nextCursor: string | null;
  hasMore: boolean;
}
