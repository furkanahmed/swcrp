export type RequestStatus =
  | "REQUESTED"
  | "APPROVED"
  | "REJECTED"
  | "SCHEDULED"
  | "COLLECTED"
  | "AWAITING_PAYMENT"
  | "PAID"
  | "COMPLETED"
  | "CANCELLED";

export type PaymentStatus = "UNPAID" | "PENDING" | "PAID" | "FAILED";

export interface RequestListItem {
  _id: string;
  requestNumber: string;
  status: RequestStatus;
  paymentStatus: PaymentStatus;
  areaName: string;
  preferredDate: string;
  preferredTimeSlot: string;
  scheduledDate: string | null;
  scheduledTimeSlot: string;
  estimatedFee: number;
  finalFee: number | null;
  categories: { category: string; name: string }[];
  totalEstimatedWeight: number;
  totalActualWeight: number | null;
  createdAt: string;
}

export interface RecyclingSummaryRecord {
  _id: string;
  category: string;
  categoryName: string;
  actualWeight: number;
  recyclableWeight: number;
  nonRecyclableWeight: number;
  recyclingCenter: string;
  notes: string;
  processingStatus: "PENDING" | "PROCESSED";
  createdAt: string;
  updatedAt: string;
}

export interface RequestDetailsData {
  _id: string;
  requestNumber: string;
  status: RequestStatus;
  paymentStatus: PaymentStatus;
  estimatedFee: number;
  finalFee: number | null;
  areaName: string;
  pickupAddress: string;
  preferredDate: string;
  preferredTimeSlot: string;
  instructions: string;
  categories: (RequestCategorySnapshot & {
    actualWeight: number | null;
    notes: string;
  })[];
  estimatedTotalWeight: number;
  actualTotalWeight: number | null;
  assignedOperator: {
    _id: string;
    name: string;
    email: string;
    phone: string;
  } | null;
  scheduledDate: string | null;
  scheduledTimeSlot: string;
  collectionDate: string | null;
  collectionProofImage: string;
  collectionNotes: string;
  rejectionReason: string;
  cancelledAt: string | null;
  statusHistory: {
    status: RequestStatus;
    changedAt: string;
    note: string;
  }[];
  recycling: {
    records: RecyclingSummaryRecord[];
    totalRecyclableWeight: number;
    totalNonRecyclableWeight: number;
    processedCategories: number;
    totalCategories: number;
  };
  createdAt: string;
  updatedAt: string;
}

// Response shape of POST /api/requests (customer request confirmation).
export interface RequestCategorySnapshot {
  category: string;
  name: string;
  image: string;
  unitPrice: number;
  estimatedWeight: number;
  description: string;
  wasteImage: string;
}

export interface CreatedRequest {
  _id: string;
  requestNumber: string;
  status: string;
  paymentStatus: string;
  estimatedFee: number;
  areaName: string;
  pickupAddress: string;
  preferredDate: string;
  preferredTimeSlot: string;
  instructions: string;
  categories: RequestCategorySnapshot[];
  createdAt: string;
}

export interface AdminRequestListItem {
  _id: string;
  requestNumber: string;
  status: RequestStatus;
  paymentStatus: PaymentStatus;
  estimatedFee: number;
  finalFee: number | null;
  areaName: string;
  pickupAddress: string;
  preferredDate: string;
  preferredTimeSlot: string;
  scheduledDate: string | null;
  scheduledTimeSlot: string;
  createdAt: string;
  customer: { name: string; email: string; phone: string } | null;
  assignedOperator: { name: string } | null;
  totalEstimatedWeight: number;
  totalActualWeight: number | null;
}

export interface AdminRequestDetails {
  _id: string;
  requestNumber: string;
  status: RequestStatus;
  paymentStatus: PaymentStatus;
  estimatedFee: number;
  finalFee: number | null;
  areaName: string;
  pickupAddress: string;
  preferredDate: string;
  preferredTimeSlot: string;
  instructions: string;
  categories: (RequestCategorySnapshot & {
    actualWeight: number | null;
    notes: string;
  })[];
  estimatedTotalWeight: number;
  actualTotalWeight: number | null;
  scheduledDate: string | null;
  scheduledTimeSlot: string;
  collectionDate: string | null;
  collectionProofImage: string;
  collectionNotes: string;
  rejectionReason: string;
  cancelledAt: string | null;
  statusHistory: { status: RequestStatus; changedAt: string; note: string }[];
  createdAt: string;
  updatedAt: string;
  customer: { _id: string; name: string; email: string; phone: string } | null;
  assignedOperator: {
    _id: string;
    name: string;
    email: string;
    phone: string;
    active: boolean;
  } | null;
  payment: {
    _id: string;
    sessionId: string;
    transactionId: string;
    amount: number;
    method: string;
    status: PaymentStatus;
    failureReason: string;
    paidAt: string | null;
    createdAt: string;
  } | null;
  recycling: {
    records: RecyclingSummaryRecord[];
    totalRecyclableWeight: number;
    totalNonRecyclableWeight: number;
  };
}
