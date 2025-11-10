import { BaseTransformer, TransformResult } from './base';

export interface MongoPurge {
  _id: string;
  description?: string;
  client: {
    _id: string;
    brand: {
      name: string;
      image?: string;
    };
    pack: string;
    user: {
      _id: string;
      name: string;
      phone: string;
    };
    upsell?: boolean;
    lock_items?: boolean;
  };
  warehouse: {
    _id: string;
    name: string;
    working_cities: string[];
    city: string;
    main?: boolean;
    bank?: {
      name: string;
      number: string;
    };
    user?: {
      _id: string;
      name: string;
      phone: string;
    };
    options?: {
      pickups?: boolean;
      orders?: boolean;
      returns?: boolean;
      transfer_in?: boolean;
      transfer_out?: boolean;
    };
  };
  deliverer?: {
    _id: string;
    name: string;
    phone: string;
  };
  products?: Array<{
    quantity: number;
    product: {
      _id: string;
      name: string;
      image?: string;
    };
  }>;
  items?: Array<{
    _id: string;
    product: {
      _id: string;
    };
  }>;
  events?: any[];
  timestamps: {
    created: Date;
    started?: Date;
    fulfilled?: Date;
    cancelled?: Date;
    deleted?: Date;
  };
  status?: "pending" | "in progress" | "fulfilled" | "cancelled";
  kind?: "onsite" | "delivered";
  target?: {
    _id: string;
    name: string;
    phone: string;
    address: string;
    city: string;
  };
  deleted?: boolean;
  desired_date?: Date;
  created_by?: "warehouse" | "client";
  api_version?: number;
  show_client?: boolean;
  is_printed?: boolean;
  rating?: {
    support?: string;
  };
  support_requests?: any[];
  __v?: number;
}

export interface PostgresPurge {
  id: string;
  client: string; // JSONB
  created_by?: string;
  description: string;
  desired_date?: number;
  events?: string; // JSONB
  is_printed?: boolean;
  items: string; // JSONB
  kind?: string;
  products: string; // JSONB
  rating_support?: string;
  show_client?: boolean;
  status?: string;
  support_requests?: string; // JSONB
  target: string; // JSONB
  cancelled_at?: string;
  created_at: string;
  fulfilled_at?: string;
  started_at?: string;
  warehouse_id: string;
  warehouse_city: string;
  warehouse_name: string;
  warehouse_main?: boolean;
  warehouse_bank_name?: string;
  warehouse_bank_number?: string;
  warehouse_options: string; // JSONB
  warehouse_user_id?: string;
  warehouse_user_name?: string;
  warehouse_user_phone?: string;
  warehouse_working_cities?: string[];
}

export class PurgeTransformer extends BaseTransformer<MongoPurge, PostgresPurge> {
  transform(source: MongoPurge): TransformResult<PostgresPurge> {
    try {
      const transformed: PostgresPurge = {
        id: source._id,
        client: JSON.stringify(source.client),
        created_by: source.created_by || undefined,
        description: source.description || '',
        desired_date: source.desired_date ? source.desired_date.getTime() / 1000 : undefined,
        events: source.events && source.events.length > 0 ? JSON.stringify(source.events) : undefined,
        is_printed: source.is_printed || undefined,
        items: JSON.stringify(source.items || []),
        kind: source.kind || undefined,
        products: JSON.stringify(source.products || []),
        rating_support: source.rating?.support || undefined,
        show_client: source.show_client || undefined,
        status: source.status || undefined,
        support_requests: source.support_requests && source.support_requests.length > 0 ? JSON.stringify(source.support_requests) : undefined,
        target: source.target ? JSON.stringify(source.target) : JSON.stringify({}),
        cancelled_at: this.convertTimestamp(source.timestamps.cancelled),
        created_at: this.convertTimestamp(source.timestamps.created) || new Date().toISOString(),
        fulfilled_at: this.convertTimestamp(source.timestamps.fulfilled),
        started_at: this.convertTimestamp(source.timestamps.started),
        warehouse_id: source.warehouse._id,
        warehouse_city: source.warehouse.city,
        warehouse_name: source.warehouse.name,
        warehouse_main: source.warehouse.main || undefined,
        warehouse_bank_name: source.warehouse.bank?.name || undefined,
        warehouse_bank_number: source.warehouse.bank?.number || undefined,
        warehouse_options: JSON.stringify(source.warehouse.options || {}),
        warehouse_user_id: source.warehouse.user?._id || undefined,
        warehouse_user_name: source.warehouse.user?.name || undefined,
        warehouse_user_phone: source.warehouse.user?.phone || undefined,
        warehouse_working_cities: source.warehouse.working_cities
      };

      return {
        success: true,
        data: transformed
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to transform purge ${source._id}: ${error}`
      };
    }
  }
}
