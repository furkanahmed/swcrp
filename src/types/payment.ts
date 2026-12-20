import type { PaymentStatus, RequestStatus } from "./request";

export interface PaymentRecord {
  _id: string;
  request: {
    _id: string;
    requestNumber: string;
    status: RequestStatus | "";
    finalFee: number | null;
  };
  requestNumber: string;
  sessionId: string;
  transactionId: string;
  amount: number;
  currency: string;
  method: string;
  status: PaymentStatus;
  failureReason: string;
  date: string;
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentRequestSummary {
  _id: string;
  requestNumber: string;
  status: RequestStatus;
  paymentStatus: PaymentStatus;
}

export interface PaymentCheckoutResponse {
  success: boolean;
  message: string;
  checkoutUrl?: string;
  sessionId?: string;
  alreadyPaid?: boolean;
  payment?: PaymentRecord;
}

export interface PaymentVerifyResponse {
  success: boolean;
  paid?: boolean;
  message: string;
  payment?: PaymentRecord;
  request?: PaymentRequestSummary | null;
}

export interface PaymentListResponse {
  success: boolean;
  message?: string;
  payments: PaymentRecord[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface PaymentDetailsResponse {
  success: boolean;
  message?: string;
  payment: PaymentRecord;
}
