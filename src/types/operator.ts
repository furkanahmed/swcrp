export interface OperatorStats {
  assignedRequests: number;
  scheduledRequests: number;
  completedRequests: number;
  totalCollectedWeight: number;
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
