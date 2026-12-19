import type { Pagination } from "./pagination";

export interface Category {
  _id: string;
  name: string;
  description: string;
  image: string;
  examples: string[];
  pricePerKg: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export type CategoryPagination = Pagination;
