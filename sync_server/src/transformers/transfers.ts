import { BaseTransformer, TransformResult } from './base';

export interface MongoTransfer {
  _id: string;
  from_city: string;
  to_city: string;
  products: Array<{
    _id: string;
    name: string;
    image?: string;
    refr?: string;
    quantity: number;
  }>;
  timeline?: string[];
  items?: Array<{
    _id: string;
    status: string;
  }>;
  status: string;
  from_warehouse: {
    _id: string;
    name: string;
    city: string;
    main?: boolean;
    user?: {
      _id: string;
      name: string;
      phone: string;
    };
  };
  to_warehouse: {
    _id: string;
    name: string;
    city: string;
    main?: boolean;
    user?: {
      _id: string;
      name: string;
      phone: string;
    };
  };
  container?: {
    _id: string;
    from_warehouse?: {
      _id: string;
      city: string;
    };
    to_warehouse?: {
      _id: string;
      city: string;
    };
  };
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
  created_by: string;
  order?: {
    _id: string;
  };
  messages?: any[];
  events?: any[];
  timestamps?: {
    created?: Date;
    updated?: Date;
    requested?: Date;
    fulfilled?: Date;
    cancelled?: Date;
    started?: Date;
    last_client_message?: Date;
    last_staff_message?: Date;
  };
  reserved?: boolean;
  integral?: boolean;
  locked_items?: boolean;
  tainted?: boolean;
  api_version?: number;
  pinners?: any[];
  tags?: any[];
  __v?: number;
}

export interface PostgresTransfer {
  id: string;
  client_id: string;
  client_brand_name?: string;
  client_pack?: string;
  client_upsell?: string;
  client_lock_items: boolean;
  client_user_id?: string;
  client_user_name?: string;
  client_user_phone?: string;
  from_city: string;
  to_city: string;
  from_warehouse_id: string;
  from_warehouse_name: string;
  from_warehouse_city: string;
  to_warehouse_id: string;
  to_warehouse_name: string;
  to_warehouse_city: string;
  container_id?: string;
  container_from_warehouse_id?: string;
  container_from_warehouse_city?: string;
  container_to_warehouse_id?: string;
  container_to_warehouse_city?: string;
  created_by: string;
  status: string;
  integral: boolean;
  locked_items: boolean;
  tainted: boolean;
  events?: string; // JSONB
  timeline?: string[]; // PostgreSQL text[] array
  items?: string; // JSONB
  products?: string; // JSONB
  order_id?: string;
  created_at?: string;
  updated_at?: string;
  requested_at?: string;
  fulfilled_at?: string;
  cancelled_at?: string;
  started_at?: string;
  last_client_message_at?: string;
  last_staff_message_at?: string;
}

export class TransferTransformer extends BaseTransformer<MongoTransfer, PostgresTransfer> {
  transform(source: MongoTransfer): TransformResult<PostgresTransfer> {
    try {
      const transformed: PostgresTransfer = {
        id: source._id,
        client_id: source.client._id,
        client_brand_name: source.client.brand?.name || undefined,
        client_pack: source.client.pack || undefined,
        client_upsell: source.client.upsell ? 'true' : undefined,
        client_lock_items: source.client.lock_items === true,
        client_user_id: source.client.user?._id || undefined,
        client_user_name: source.client.user?.name || undefined,
        client_user_phone: source.client.user?.phone || undefined,
        from_city: source.from_city,
        to_city: source.to_city,
        from_warehouse_id: source.from_warehouse._id,
        from_warehouse_name: source.from_warehouse.name,
        from_warehouse_city: source.from_warehouse.city,
        to_warehouse_id: source.to_warehouse._id,
        to_warehouse_name: source.to_warehouse.name,
        to_warehouse_city: source.to_warehouse.city,
        container_id: source.container?._id || undefined,
        container_from_warehouse_id: source.container?.from_warehouse?._id || undefined,
        container_from_warehouse_city: source.container?.from_warehouse?.city || undefined,
        container_to_warehouse_id: source.container?.to_warehouse?._id || undefined,
        container_to_warehouse_city: source.container?.to_warehouse?.city || undefined,
        created_by: source.created_by,
        status: source.status,
        integral: source.integral === true,
        locked_items: source.locked_items === true,
        tainted: source.tainted === true,
        events: source.events ? JSON.stringify(source.events) : undefined,
        timeline: source.timeline || undefined,
        items: source.items ? JSON.stringify(source.items) : undefined,
        products: source.products ? JSON.stringify(source.products) : undefined,
        order_id: source.order?._id || undefined,
        created_at: this.convertTimestamp(source.timestamps?.created),
        updated_at: this.convertTimestamp(source.timestamps?.updated),
        requested_at: this.convertTimestamp(source.timestamps?.requested),
        fulfilled_at: this.convertTimestamp(source.timestamps?.fulfilled),
        cancelled_at: this.convertTimestamp(source.timestamps?.cancelled),
        started_at: this.convertTimestamp(source.timestamps?.started),
        last_client_message_at: this.convertTimestamp(source.timestamps?.last_client_message),
        last_staff_message_at: this.convertTimestamp(source.timestamps?.last_staff_message)
      };

      return {
        success: true,
        data: transformed
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to transform transfer ${source._id}: ${error}`
      };
    }
  }
}
