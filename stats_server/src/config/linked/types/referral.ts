import { IClient } from "./client";

export interface IReferral {
  client: Pick<IClient, "_id" | "date_created">;
  fulfilled_orders: number;
  total_earned: number;
}

export interface IReferrerSummary {
  clicks: number;
  referrals: number;
  conversion_rate: number; // float
  earning: number;
}
// CLICKS --> the times the referral link is visited this /register?r=clientID
// REFERRALS --> the total Referees count
// CONVERSION RATE --> Referees you got a reward from / total Referees
// EARNING --> total rewards from all Referees
