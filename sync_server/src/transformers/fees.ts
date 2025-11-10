import { BaseTransformer, TransformResult } from './base';

export interface MongoFees {
  _id: string;
  name: string;
  active: boolean;
  packs: string[];
  refusal: {
    _default: number;
    conditions: Array<{
      _id: string;
      pack?: string;
      fee: number;
      target_city: string;
    }>;
  };
  pickup: {
    _default: number;
    conditions: Array<{
      _id: string;
      pack?: string;
      fee: number;
      warehouse_city?: string;
      target_city?: string;
      min_items?: number;
      max_items?: number;
    }>;
  };
  order: {
    _default: number;
    conditions: Array<{
      _id: string;
      pack?: string;
      fee: number;
      warehouse_city?: string;
      target_city: string;
    }>;
  };
  transfer: {
    _default: number;
    conditions: Array<{
      _id: string;
      pack?: string;
      fee: number;
      from_city?: string;
      to_city?: string;
      min_items?: number;
      max_items?: number;
      per_item?: boolean;
    }>;
  };
  warehousing: {
    _default: number;
    conditions: Array<{
      _id: string;
      pack?: string;
      fee: number;
      warehouse_city?: string;
      min_days?: number;
      max_days?: number;
      final?: boolean;
    }>;
  };
  timestamps?: { created?: Date };
}

export interface PostgresFees {
  condition_id?: string;
  sheet_id?: string;
  condition_type?: string;
  fee?: number;
  pack_name?: string;
  sheet_name?: string;
  is_active?: boolean;
  available_packs?: string[]; // _text array type
  warehousing_default_fee?: number;
  order_default_fee?: number;
  pickup_default_fee?: number;
  transfer_default_fee?: number;
  refusal_default_fee?: number;
  target_city?: string;
  created_at?: string;
}

export class FeesTransformer extends BaseTransformer<MongoFees, PostgresFees[]> {
  transform(source: MongoFees): TransformResult<PostgresFees[]> {
    try {
      const results: PostgresFees[] = [];
      const createdAt = this.convertTimestamp(source.timestamps?.created);

      // Create a base record with default fees
      const baseRecord: PostgresFees = {
        condition_id: `${source._id}_defaults`,
        sheet_id: source._id,
        sheet_name: source.name,
        is_active: source.active,
        available_packs: source.packs,
        warehousing_default_fee: source.warehousing._default,
        order_default_fee: source.order._default,
        pickup_default_fee: source.pickup._default,
        transfer_default_fee: source.transfer._default,
        refusal_default_fee: source.refusal._default,
        created_at: createdAt
      };
      results.push(baseRecord);

      // Add refusal conditions
      source.refusal.conditions.forEach(condition => {
        results.push({
          condition_id: condition._id,
          sheet_id: source._id,
          condition_type: 'refusal',
          fee: condition.fee,
          pack_name: condition.pack,
          sheet_name: source.name,
          is_active: source.active,
          target_city: condition.target_city,
          created_at: createdAt
        });
      });

      // Add pickup conditions
      source.pickup.conditions.forEach(condition => {
        results.push({
          condition_id: condition._id,
          sheet_id: source._id,
          condition_type: 'pickup',
          fee: condition.fee,
          pack_name: condition.pack,
          sheet_name: source.name,
          is_active: source.active,
          target_city: condition.target_city,
          created_at: createdAt
        });
      });

      // Add order conditions
      source.order.conditions.forEach(condition => {
        results.push({
          condition_id: condition._id,
          sheet_id: source._id,
          condition_type: 'order',
          fee: condition.fee,
          pack_name: condition.pack,
          sheet_name: source.name,
          is_active: source.active,
          target_city: condition.target_city,
          created_at: createdAt
        });
      });

      // Add transfer conditions
      source.transfer.conditions.forEach(condition => {
        results.push({
          condition_id: condition._id,
          sheet_id: source._id,
          condition_type: 'transfer',
          fee: condition.fee,
          pack_name: condition.pack,
          sheet_name: source.name,
          is_active: source.active,
          target_city: condition.to_city,
          created_at: createdAt
        });
      });

      // Add warehousing conditions
      source.warehousing.conditions.forEach(condition => {
        results.push({
          condition_id: condition._id,
          sheet_id: source._id,
          condition_type: 'warehousing',
          fee: condition.fee,
          pack_name: condition.pack,
          sheet_name: source.name,
          is_active: source.active,
          created_at: createdAt
        });
      });

      return {
        success: true,
        data: results
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to transform fees ${source._id}: ${error}`
      };
    }
  }
}
