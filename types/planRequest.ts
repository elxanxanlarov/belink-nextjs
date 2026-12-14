/** "processing": admin təsdiqləyir, paket aktivləşdirilir (qısa ara vəziyyət). */
export const PLAN_REQUEST_STATUSES = ["pending", "processing", "approved", "rejected", "cancelled"] as const;
export type PlanRequestStatus = (typeof PLAN_REQUEST_STATUSES)[number];

/** Müştəri panelində görünən çek sorğusu. */
export interface CustomerPlanRequest {
  id: string;
  plan: string;
  months: number;
  amount: number;
  status: PlanRequestStatus;
  note: string | null;
  createdAt: string;
  reviewedAt: string | null;
}

/** Admin panelində görünən çek sorğusu. */
export interface AdminPlanRequest extends CustomerPlanRequest {
  receiptUrl: string;
  staffEmail: string | null;
  user: {
    id: string;
    name: string | null;
    email: string | null;
    image: string | null;
    username: string | null;
    shopName: string | null;
  };
}
