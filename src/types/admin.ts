export interface AdminOverview {
  totalCustomers: number;
  totalOperators: number;
  totalCollectionRequests: number;
  pendingRequests: number;
  scheduledPickups: number;
  completedRequests: number;
  totalWasteCollected: number;
  totalRecycledWaste: number;
  totalRevenue: number;
  monthlyCollectionRequests: {
    month: string;
    value: number;
  }[];
  monthlyRevenue: {
    month: string;
    value: number;
  }[];
  categoryDistribution: {
    category: string;
    totalWeight: number;
  }[];
  recycledVsNonRecycled: {
    recyclableWeight: number;
    nonRecyclableWeight: number;
  };
  statusDistribution: {
    status: string;
    value: number;
  }[];
  areaStats: {
    area: string;
    totalWeight: number;
    requestCount: number;
  }[];
  recyclingCenterPerformance: {
    center: string;
    recyclableWeight: number;
    nonRecyclableWeight: number;
    recordCount: number;
  }[];
  monthlyWaste: {
    month: string;
    recyclableWeight: number;
    nonRecyclableWeight: number;
  }[];
}
