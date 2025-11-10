import { BaseTransformer, TransformResult } from './base';

export interface MongoCycle {
  _id: string;
  status: "active" | "sent" | "paid";
  total: number;
  pending: number;
  bonus: number;
  timeline: string[];
  from: {
    account: "deliverer" | "warehouse" | "admin";
    warehouse?: { _id: string };
    deliverer?: { _id: string };
  };
  to: {
    account: "warehouse" | "admin" | "client" | "tenant";
    warehouse?: { _id: string };
    client?: {
      _id: string;
      brand: { name: string };
      bank: { minimum_payout?: number };
    };
    tenant?: { _id: string };
  };
  payments: any[];
  timestamps: {
    started: Date;
    sent?: Date;
    paid?: Date;
  };
  ready?: boolean;
  payment_info?: string;
  api_version?: number;
}

export interface PostgresCycle {
  _id: string;
  status: string;
  total: number;
  pending: number;
  bonus: number;
  timeline: string; // JSONB
  from_account: string;
  from_warehouse_id?: string;
  from_deliverer_id?: string;
  to_account: string;
  to_warehouse_id?: string;
  to_client_id?: string;
  to_client_brand_name?: string;
  to_client_minimum_payout?: number;
  to_tenant_id?: string;
  payments: string; // JSONB
  ready?: boolean;
  payment_info?: string;
  api_version?: number;
  started_at: string;
  sent_at?: string;
  paid_at?: string;
}

export class CycleTransformer extends BaseTransformer<MongoCycle, PostgresCycle> {
  transform(source: MongoCycle): TransformResult<PostgresCycle> {
    try {
      const transformed: PostgresCycle = {
        _id: source._id,
        status: source.status,
        total: source.total,
        pending: source.pending,
        bonus: source.bonus,
        timeline: JSON.stringify(source.timeline),
        from_account: source.from.account,
        from_warehouse_id: source.from.warehouse?._id,
        from_deliverer_id: source.from.deliverer?._id,
        to_account: source.to.account,
        to_warehouse_id: source.to.warehouse?._id,
        to_client_id: source.to.client?._id,
        to_client_brand_name: source.to.client?.brand?.name,
        to_client_minimum_payout: source.to.client?.bank?.minimum_payout,
        to_tenant_id: source.to.tenant?._id,
        payments: JSON.stringify(source.payments),
        ready: source.ready,
        payment_info: source.payment_info,
        api_version: source.api_version,
        started_at: this.convertTimestamp(source.timestamps.started) || new Date().toISOString(),
        sent_at: this.convertTimestamp(source.timestamps.sent),
        paid_at: this.convertTimestamp(source.timestamps.paid)
      };

      return {
        success: true,
        data: transformed
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to transform cycle ${source._id}: ${error}`
      };
    }
  }
}
