import { BaseTransformer, TransformResult } from './base';

export interface MongoPayment {
  _id: string;
  status: "draft" | "pending" | "fulfilled" | "cancelled";
  type: "order" | "transfer" | "pickup" | "warehousing" | "other" | "sms";
  amount: number;
  description: string;
  details?: { [key: string]: number };
  created_by?: {
    _id: string;
    role: string;
    name: string;
  };
  order?: { _id: string };
  purge?: { _id: string };
  transfer?: { _id: string };
  pickup?: { _id: string };
  bonus?: boolean;
  bonusable?: boolean;
  timestamps: {
    created: Date;
    fulfilled?: Date;
    cancelled?: Date;
  };
}

export interface PostgresPayment {
  _id: string;
  status: string;
  type: string;
  amount: number;
  description: string;
  details?: string; // JSONB
  created_by_id?: string;
  created_by_role?: string;
  created_by_name?: string;
  order_id?: string;
  purge_id?: string;
  transfer_id?: string;
  pickup_id?: string;
  bonus?: boolean;
  bonusable?: boolean;
  created_at: string;
  fulfilled_at?: string;
  cancelled_at?: string;
}

export class PaymentTransformer extends BaseTransformer<MongoPayment, PostgresPayment> {
  transform(source: MongoPayment): TransformResult<PostgresPayment> {
    try {
      const transformed: PostgresPayment = {
        _id: source._id,
        status: source.status,
        type: source.type,
        amount: source.amount,
        description: source.description,
        details: source.details ? JSON.stringify(source.details) : undefined,
        created_by_id: source.created_by?._id,
        created_by_role: source.created_by?.role,
        created_by_name: source.created_by?.name,
        order_id: source.order?._id,
        purge_id: source.purge?._id,
        transfer_id: source.transfer?._id,
        pickup_id: source.pickup?._id,
        bonus: source.bonus,
        bonusable: source.bonusable,
        created_at: this.convertTimestamp(source.timestamps.created) || new Date().toISOString(),
        fulfilled_at: this.convertTimestamp(source.timestamps.fulfilled),
        cancelled_at: this.convertTimestamp(source.timestamps.cancelled)
      };

      return {
        success: true,
        data: transformed
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to transform payment ${source._id}: ${error}`
      };
    }
  }
}
