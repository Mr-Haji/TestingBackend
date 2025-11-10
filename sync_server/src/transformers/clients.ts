import { BaseTransformer, TransformResult } from './base';

export interface MongoClient {
  _id: string;
  brand: { name: string; image?: string };
  location: { city: string; address?: string };
  bank: { 
    number?: string; 
    name?: string; 
    minimum_payout?: number; 
    last_updated?: Date; 
    update_acknowledged?: boolean 
  };
  pending_bank?: { number?: string; name?: string };
  pack: string;
  lock_items?: boolean;
  display_warehouse_deliverer_contact?: boolean;
  display_client_team_member_contact?: boolean;
  disable_connect_as_client_from_commercial?: boolean;
  upsell?: boolean;
  referral?: {
    enabled?: boolean;
    rate?: number;
  };
  sms?: {
    enabled?: boolean;
    rate?: number;
  };
  referrer_client?: { _id: string };
  assigned_commercial?: { _id: string; name: string; phone: string };
  assigned_followup?: { _id: string; name: string; phone: string };
  date_created?: Date;
  tags?: { color: string; date: Date }[];
  tenant?: { _id: string; domain: string };
  api_version?: number;
  minimum_payout?: number; // Legacy field
}

export interface PostgresClient {
  id: string;
  brand_name: string;
  brand_image?: string;
  location_city: string;
  location_address?: string;
  bank_number?: string;
  bank_name?: string;
  bank_minimum_payout?: number;
  bank_last_updated?: string;
  bank_update_acknowledged?: boolean;
  pending_bank?: string; // JSONB
  pack: string;
  lock_items?: boolean;
  display_warehouse_deliverer_contact?: boolean;
  display_client_team_member_contact?: boolean;
  disable_connect_as_client_from_commercial?: boolean;
  upsell?: boolean;
  referral_enabled?: boolean;
  referral_rate?: number;
  sms_enabled?: boolean;
  sms_rate?: number;
  referrer_client_id?: string;
  assigned_commercial_id?: string;
  assigned_commercial_name?: string;
  assigned_commercial_phone?: string;
  assigned_followup_id?: string;
  assigned_followup_name?: string;
  assigned_followup_phone?: string;
  tags?: string; // JSONB
  tenant_id?: string;
  tenant_domain?: string;
  api_version?: number;
  minimum_payout?: number;
  created_at?: string;
}

export class ClientTransformer extends BaseTransformer<MongoClient, PostgresClient> {
  transform(source: MongoClient): TransformResult<PostgresClient> {
    try {
      const transformed: PostgresClient = {
        id: source._id,
        brand_name: source.brand.name,
        brand_image: source.brand.image,
        location_city: source.location.city,
        location_address: source.location.address,
        bank_number: source.bank?.number,
        bank_name: source.bank?.name,
        bank_minimum_payout: source.bank?.minimum_payout,
        bank_last_updated: this.convertTimestamp(source.bank?.last_updated),
        bank_update_acknowledged: source.bank?.update_acknowledged,
        pending_bank: source.pending_bank ? JSON.stringify(source.pending_bank) : undefined,
        pack: source.pack,
        lock_items: source.lock_items,
        display_warehouse_deliverer_contact: source.display_warehouse_deliverer_contact,
        display_client_team_member_contact: source.display_client_team_member_contact,
        disable_connect_as_client_from_commercial: source.disable_connect_as_client_from_commercial,
        upsell: source.upsell,
        referral_enabled: source.referral?.enabled,
        referral_rate: source.referral?.rate,
        sms_enabled: source.sms?.enabled,
        sms_rate: source.sms?.rate,
        referrer_client_id: source.referrer_client?._id,
        assigned_commercial_id: source.assigned_commercial?._id,
        assigned_commercial_name: source.assigned_commercial?.name,
        assigned_commercial_phone: source.assigned_commercial?.phone,
        assigned_followup_id: source.assigned_followup?._id,
        assigned_followup_name: source.assigned_followup?.name,
        assigned_followup_phone: source.assigned_followup?.phone,
        tags: source.tags && source.tags.length > 0 ? JSON.stringify(source.tags) : undefined,
        tenant_id: source.tenant?._id,
        tenant_domain: source.tenant?.domain,
        api_version: source.api_version,
        minimum_payout: source.minimum_payout,
        created_at: this.convertTimestamp(source.date_created)
      };

      return {
        success: true,
        data: transformed
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to transform client ${source._id}: ${error}`
      };
    }
  }
}
