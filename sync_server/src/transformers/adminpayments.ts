import { BaseTransformer, TransformResult } from './base';

export interface MongoAdminPayment {
  _id: string;
  amount: number;
  type: "admin";
  status: "draft" | "fulfilled";
  description: string;
  created_by: {
    _id: string;
    role: string;
    name: string;
  };
  file: string;
  medium: "cash" | "bank";
  timestamps: {
    created: Date;
  };
  __v?: number;
}

export interface PostgresAdminPayment {
  _id: string;
  amount: number;
  type: string;
  status: string;
  description: string;
  created_by_id: string;
  created_by_role: string;
  created_by_name: string;
  file?: string;
  medium: string;
  created_at: string;
}

export class AdminPaymentTransformer extends BaseTransformer<MongoAdminPayment, PostgresAdminPayment> {
  transform(source: MongoAdminPayment): TransformResult<PostgresAdminPayment> {
    try {
      const transformed: PostgresAdminPayment = {
        _id: source._id,
        amount: source.amount,
        type: source.type,
        status: source.status,
        description: source.description,
        created_by_id: source.created_by._id,
        created_by_role: source.created_by.role,
        created_by_name: source.created_by.name,
        // file: source.file, // Commented out - column doesn't exist in Supabase table
        medium: source.medium,
        created_at: this.convertTimestamp(source.timestamps.created) || new Date().toISOString()
      };

      return {
        success: true,
        data: transformed
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to transform admin payment ${source._id}: ${error}`
      };
    }
  }
}
