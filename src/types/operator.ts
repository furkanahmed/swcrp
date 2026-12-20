export interface OperatorStats {
  assignedRequests: number;
  scheduledRequests: number;
  completedRequests: number;
  totalCollectedWeight: number;
}

export interface OperatorOverview {
  totalAssignedRequests: number;
  newAssignedRequests: number;
  scheduledPickups: number;
  collectedRequests: number;
  completedRequests: number;
  totalCollectedWasteWeight: number;
  categoryDistribution: {
    category: string;
    totalWeight: number;
  }[];
  monthlyCollectionStats: {
    month: string;
    collectedRequests: number;
    completedRequests: number;
  }[];
  monthlyWasteWeight: {
    month: string;
    totalWeight: number;
  }[];
}

export interface Operator {
  _id: string;
  name: string;
  email: string;
  phone: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
  stats: OperatorStats;
}

export interface AssignedRequest {
  _id: string;
  requestNumber: string;
  status: string;
  paymentStatus: string;
  areaName: string;
  pickupAddress: string;
  preferredDate: string;
  scheduledDate: string | null;
  estimatedFee: number;
  finalFee: number | null;
  createdAt: string;
  customer: {
    name: string;
    email: string;
  } | null;
}

export interface OperatorRequestCategory {
  category: string;
  name: string;
  image: string;
  unitPrice: number;
  estimatedWeight: number;
  actualWeight: number | null;
  description: string;
  wasteImage: string;
  notes: string;
}

export interface OperatorRequestListItem {
  _id: string;
  requestNumber: string;
  status: string;
  paymentStatus: string;
  areaName: string;
  pickupAddress: string;
  preferredDate: string;
  preferredTimeSlot: string;
  scheduledDate: string | null;
  scheduledTimeSlot: string;
  estimatedFee: number;
  finalFee: number | null;
  createdAt: string;
  customer: {
    name: string;
    email: string;
    phone: string;
  } | null;
  totalEstimatedWeight: number;
  totalActualWeight: number | null;
}

export interface OperatorRequestDetails {
  _id: string;
  requestNumber: string;
  status: string;
  paymentStatus: string;
  estimatedFee: number;
  finalFee: number | null;
  calculatedFinalFee: number | null;
  areaName: string;
  pickupAddress: string;
  preferredDate: string;
  preferredTimeSlot: string;
  instructions: string;
  categories: OperatorRequestCategory[];
  estimatedTotalWeight: number;
  actualTotalWeight: number | null;
  scheduledDate: string | null;
  scheduledTimeSlot: string;
  collectionDate: string | null;
  collectionProofImage: string;
  collectionNotes: string;
  statusHistory: {
    status: string;
    changedAt: string;
    note: string;
  }[];
  recycling: OperatorRecyclingSummary;
  recyclingCenters: RecyclingCenterOption[];
  customer: {
    name: string;
    email: string;
    phone: string;
  } | null;
  createdAt: string;
  updatedAt: string;
}

export type ProcessingStatus = "PENDING" | "PROCESSED";

export interface RecyclingCenterOption {
  _id: string;
  name: string;
}

export interface OperatorRecyclingRecord {
  _id: string;
  category: string;
  categoryName: string;
  actualWeight: number;
  recyclableWeight: number;
  nonRecyclableWeight: number;
  recyclingCenter: { _id: string; name: string } | null;
  notes: string;
  processingStatus: ProcessingStatus;
  createdAt: string;
  updatedAt: string;
}

export interface OperatorRecyclingSummary {
  records: OperatorRecyclingRecord[];
  totalRecyclableWeight: number;
  totalNonRecyclableWeight: number;
  processedCategories: number;
  totalCategories: number;
}

export interface OperatorRecyclingListItem {
  _id: string;
  requestNumber: string;
  status: string;
  paymentStatus: string;
  areaName: string;
  pickupAddress: string;
  preferredDate: string;
  scheduledDate: string | null;
  collectionDate: string | null;
  finalFee: number | null;
  createdAt: string;
  customer: {
    name: string;
    email: string;
    phone: string;
  } | null;
  totalActualWeight: number | null;
  processedCategories: number;
  totalCategories: number;
}
