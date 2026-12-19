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
