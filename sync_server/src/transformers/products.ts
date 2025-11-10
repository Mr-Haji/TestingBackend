import { BaseTransformer, TransformResult } from './base';

export interface MongoProduct {
  _id: string;
  id_name: string;
  image?: string;
  name: string;
  refr?: string;
  sku?: string;
  client: {
    _id: string;
    brand?: { name?: string; image?: string };
    pack?: string;
    bank?: {
      name?: string;
      number?: string;
    };
    options?: {
      can_refer?: boolean;
      minimum_payout?: number;
      pack?: string;
      priority?: string;
      referral_rate?: number;
    };
    user?: {
      _id: string;
      name: string;
      phone: string;
    };
  };
  transfer_back?: boolean;
  deleted?: boolean;
  timestamps?: {
    created?: Date;
  };
  api_version?: number;
  __v?: number;
}

export interface PostgresProduct {
  id: string;
  id_name: string;
  deleted: boolean;
  name: string;
  refr?: string;
  sku?: string;
  transfer_back: boolean;
  client_id: string;
  client_bank_name?: string;
  client_bank_number?: string;
  client_brand_name?: string;
  client_options_can_refer?: boolean;
  client_options_minimum_payout?: number;
  client_options_pack?: string;
  client_options_priority?: string;
  client_options_referral_rate?: number;
  client_user_id?: string;
  client_user_name?: string;
  client_user_phone?: string;
  created_at?: string;
}

export class ProductTransformer extends BaseTransformer<MongoProduct, PostgresProduct> {
  transform(source: MongoProduct): TransformResult<PostgresProduct> {
    try {
      const transformed: PostgresProduct = {
        id: source._id,
        id_name: source.id_name,
        deleted: source.deleted === true,
        name: source.name,
        refr: source.refr || undefined,
        sku: source.sku || undefined,
        transfer_back: source.transfer_back !== false, // Default to true
        client_id: source.client._id,
        client_bank_name: source.client.bank?.name || '',
        client_bank_number: source.client.bank?.number || '',
        client_brand_name: source.client.brand?.name || '',
        client_options_can_refer: source.client.options?.can_refer || undefined,
        client_options_minimum_payout: source.client.options?.minimum_payout || undefined,
        client_options_pack: source.client.options?.pack || '',
        client_options_priority: source.client.options?.priority || undefined,
        client_options_referral_rate: source.client.options?.referral_rate || undefined,
        client_user_id: source.client.user?._id || '',
        client_user_name: source.client.user?.name || '',
        client_user_phone: source.client.user?.phone || '',
        created_at: this.convertTimestamp(source.timestamps?.created)
      };

      return {
        success: true,
        data: transformed
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to transform product ${source._id}: ${error}`
      };
    }
  }
}
