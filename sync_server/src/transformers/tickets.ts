import { BaseTransformer, TransformResult } from './base';

export interface MongoTicket {
  _id: string;
  title: string;
  status: "opened" | "closed" | "urgent" | "stalled";
  messages?: any[];
  client: {
    _id: string;
    brand?: { name?: string; image?: string };
    pack?: string;
    upsell?: boolean;
    lock_items?: boolean;
    user?: {
      _id: string;
      name: string;
      phone: string;
    };
  };
  followup?: {
    _id: string;
    name: string;
    phone: string;
    image?: string;
  };
  events?: any[];
  tags?: { color: string; date: Date }[];
  timestamps: {
    created: Date;
    opened?: Date;
    last_staff_message?: Date;
    last_client_message?: Date;
    closed?: Date;
    stalled?: Date;
    updated?: Date;
    affirmed?: Date;
  };
  api_version?: number;
  rating?: { support?: string };
  support_requests?: {
    category: string;
    sub_category?: string;
    created_by?: {
      _id: string;
      role: string;
      name: string;
    };
    date: Date;
  }[];
  __v?: number;
}

export interface PostgresTicket {
  id: string;
  title: string;
  status: string;
  client_id: string;
  client_brand_name?: string;
  client_pack?: string;
  client_upsell?: boolean;
  client_lock_items?: boolean;
  client_user_id?: string;
  client_user_name?: string;
  client_user_phone?: string;
  followup_id: string;
  followup_name: string;
  followup_phone: string;
  followup_image?: string;
  events?: string; // JSONB
  tags?: string; // JSONB
  support_requests?: string; // JSONB
  rating_support?: string;
  // api_version?: number; // Column doesn't exist in Supabase
  created_at: string;
  opened_at?: string;
  last_staff_message_at?: string;
  last_client_message_at?: string;
  closed_at?: string;
  stalled_at?: string;
  updated_at?: string;
  affirmed_at?: string;
}

export class TicketTransformer extends BaseTransformer<MongoTicket, PostgresTicket> {
  transform(source: MongoTicket): TransformResult<PostgresTicket> {
    try {
      const transformed: PostgresTicket = {
        id: source._id,
        title: source.title,
        status: source.status,
        client_id: source.client._id,
        client_brand_name: source.client.brand?.name,
        client_pack: source.client.pack,
        client_upsell: source.client.upsell,
        client_lock_items: source.client.lock_items,
        client_user_id: source.client.user?._id,
        client_user_name: source.client.user?.name,
        client_user_phone: source.client.user?.phone,
        followup_id: source.followup?._id || '',
        followup_name: source.followup?.name || '',
        followup_phone: source.followup?.phone || '',
        followup_image: source.followup?.image,
        events: source.events && source.events.length > 0 ? JSON.stringify(source.events) : undefined,
        tags: source.tags && source.tags.length > 0 ? JSON.stringify(source.tags) : undefined,
        support_requests: source.support_requests && source.support_requests.length > 0 ? JSON.stringify(source.support_requests) : undefined,
        rating_support: source.rating?.support,
        // api_version: source.api_version, // Column doesn't exist in Supabase
        created_at: this.convertTimestamp(source.timestamps.created) || new Date().toISOString(),
        opened_at: this.convertTimestamp(source.timestamps.opened),
        last_staff_message_at: this.convertTimestamp(source.timestamps.last_staff_message),
        last_client_message_at: this.convertTimestamp(source.timestamps.last_client_message),
        closed_at: this.convertTimestamp(source.timestamps.closed),
        stalled_at: this.convertTimestamp(source.timestamps.stalled),
        updated_at: this.convertTimestamp(source.timestamps.updated),
        affirmed_at: this.convertTimestamp(source.timestamps.affirmed)
      };

      return {
        success: true,
        data: transformed
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to transform ticket ${source._id}: ${error}`
      };
    }
  }
}
