import { BaseTransformer, TransformResult } from './base';

export interface MongoReferrerStats {
  _id: string;
  referrer_id?: string;
  referred_id?: string;
  commission?: number;
  status?: string;
  date_created?: Date;
  date_paid?: Date;
  metadata?: any;
}

export interface PostgresReferrerStats {
  _id: string;
  referrer_id?: string;
  referred_id?: string;
  commission?: number;
  status?: string;
  date_created?: string;
  date_paid?: string;
  metadata?: string; // JSONB
}

export class ReferrerStatsTransformer extends BaseTransformer<MongoReferrerStats, PostgresReferrerStats> {
  transform(source: MongoReferrerStats): TransformResult<PostgresReferrerStats> {
    try {
      const transformed: PostgresReferrerStats = {
        _id: source._id,
        referrer_id: source.referrer_id,
        referred_id: source.referred_id,
        commission: source.commission,
        status: source.status,
        date_created: this.convertTimestamp(source.date_created),
        date_paid: this.convertTimestamp(source.date_paid),
        metadata: source.metadata ? JSON.stringify(source.metadata) : undefined
      };

      return {
        success: true,
        data: transformed
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to transform referrer stats ${source._id}: ${error}`
      };
    }
  }
}
