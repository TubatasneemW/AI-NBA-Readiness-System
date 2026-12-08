export interface ApiError {
  detail: string | { loc: string[]; msg: string; type: string }[];
  status?: number;
}

export interface PaginatedResponse<T> {
  total: number;
  items: T[];
}

