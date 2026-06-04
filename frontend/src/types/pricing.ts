// src/types/pricing.ts
// Reusable types for pricing domain
export type PricingList = {
  id: number;
  name: string;
  currency: string;
  description?: string;
  items_count?: number;
};

export type PricingItem = {
  id: number;
  name: string;
  unit?: string | null;
  unit_price: number | string; // backend may return Decimal-as-string
  currency: string;
  tags?: string | null;        // comma-separated
  active: boolean;
};

// ---- Calculator types ----
export type PricingInputPayload = {
  Domain: string;
  Experience_Years: number;
  Projects_Completed: number;
  Avg_Rating: number; // 0..5
  Retention_Rate: number; // 0..100
  Premium_Certified: number; // 0 or 1
  Portfolio_Pieces_Count: number;
  Learning_Hours_Per_Week: number;
  Is_New: number; // 0 or 1
  hours: number;
  margin: number;
  months: number;
  vat?: number | null;
};

export type MoneyQuote = {
  rate_net_inr: number;
  hourly_total_net_inr: number;
  fixed_total_net_inr: number;
  retainer_monthly_net_inr: number;
  rate_gross_inr?: number;
  hourly_total_gross_inr?: number;
  fixed_total_gross_inr?: number;
  retainer_monthly_gross_inr?: number;
};

export type PricingResultPayload = {
  input: Record<string, any>;
  seniority: string;
  pred_hourly_net_inr_raw: number;
  pred_hourly_net_inr_cal: number;
  market_band_net_inr: { low: number; high: number };
  position_vs_market: string;
  recommended_range_net_inr: { min: number; med: number; max: number };
  quotes: { min: MoneyQuote; med: MoneyQuote; max: MoneyQuote };
  assumptions: Record<string, any>;
  model: Record<string, any>;
  snapshot_id?: number | null;
};

export type PricingSnapshot = {
  id: number;
  user_id: number;
  payload_json: PricingInputPayload;
  result_json: PricingResultPayload;
  created_at: string;
};
