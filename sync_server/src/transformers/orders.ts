import { BaseTransformer, TransformResult } from './base';

export interface MongoOrder {
  _id: string;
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
  deliverer?: {
    _id: string;
    name: string;
    phone: string;
    image?: string;
    deliverer?: any;
  };
  status: string;
  cost: number;
  timeline?: string[];
  messages?: any[];
  events?: any[];
  items?: any[];
  tracked_items?: any[];
  pinners?: any[];
  printers?: any[];
  tags?: any[];
  support_requests?: any[];
  locked_items?: boolean;
  variableProducts?: boolean; // Note: MongoDB uses camelCase
  openable?: boolean;
  deleted?: boolean;
  reserved?: boolean;
  target?: {
    name?: string;
    phone?: string;
    city?: string;
    address?: string;
  };
  warehouse?: {
    _id: string;
    name: string;
    city: string;
  };
  timestamps?: {
    created?: Date;
    updated?: Date;
    last_staff_message?: Date;
    last_client_message?: Date;
    awaiting_transfer?: Date;
    requested?: Date;
  };
  api_version?: number;
  __v?: number;
  products?: Array<{
    product: {
      _id: string;
      name: string;
      image?: string;
    };
    quantity: number;
  }>;
}

export interface PostgresOrder {
  id: string;
  created?: string;
  last_staff_message?: string;
  last_client_message?: string;
  updated?: string;
  awaiting_transfer?: string;
  requested?: string;
  variable_products: boolean;
  openable: boolean;
  deleted: boolean;
  cost: number;
  status: string;
  reserved: boolean;
  target_name?: string;
  target_phone?: string;
  target_city?: string;
  target_address?: string;
  client_id: string;
  client_brand_name?: string;
  client_brand_image?: string;
  client_user_id?: string;
  client_user_name?: string;
  client_user_phone?: string;
  client_pack?: string;
  client_upsell: boolean;
  client_lock_items: boolean;
  warehouse_id?: string;
  warehouse_name?: string;
  warehouse_city?: string;
  api_version?: number;
  events?: string; // JSONB
  items?: string; // JSONB
  tracked_items?: string; // JSONB
  pinners?: string; // JSONB
  printers?: string; // JSONB
  tags?: string; // JSONB
  support_requests?: string; // JSONB
  locked_items: boolean;
  timeline?: string; // JSONB
  __v?: number;
}

export class OrderTransformer extends BaseTransformer<MongoOrder, PostgresOrder> {
  transform(source: MongoOrder): TransformResult<PostgresOrder> {
    try {
      const transformed: PostgresOrder = {
        id: source._id,
        created: this.convertTimestamp(source.timestamps?.created),
        last_staff_message: this.convertTimestamp(source.timestamps?.last_staff_message),
        last_client_message: this.convertTimestamp(source.timestamps?.last_client_message),
        updated: this.convertTimestamp(source.timestamps?.updated),
        awaiting_transfer: this.convertTimestamp(source.timestamps?.awaiting_transfer),
        requested: this.convertTimestamp(source.timestamps?.requested),
        variable_products: this.ensureRequiredField(source.variableProducts, 'variable_products'),
        openable: this.ensureRequiredField(source.openable, 'openable'),
        deleted: this.ensureRequiredField(source.deleted, 'deleted'),
        cost: source.cost || 0,
        status: source.status,
        reserved: this.ensureRequiredField(source.reserved, 'reserved'),
        target_name: source.target?.name || undefined,
        target_phone: source.target?.phone || undefined,
        target_city: source.target?.city || undefined,
        target_address: source.target?.address || undefined,
        client_id: source.client._id,
        client_brand_name: source.client.brand?.name || undefined,
        client_brand_image: source.client.brand?.image || undefined,
        client_user_id: source.client.user?._id || undefined,
        client_user_name: source.client.user?.name || undefined,
        client_user_phone: source.client.user?.phone || undefined,
        client_pack: source.client.pack || undefined,
        client_upsell: source.client.upsell === true,
        client_lock_items: source.client.lock_items === true,
        warehouse_id: source.warehouse?._id || undefined,
        warehouse_name: source.warehouse?.name || undefined,
        warehouse_city: source.warehouse?.city || undefined,
        api_version: source.api_version || undefined,
        events: source.events ? JSON.stringify(source.events) : undefined,
        items: source.items ? JSON.stringify(source.items) : undefined,
        tracked_items: source.tracked_items ? JSON.stringify(source.tracked_items) : undefined,
        pinners: source.pinners ? JSON.stringify(source.pinners) : undefined,
        printers: source.printers ? JSON.stringify(source.printers) : undefined,
        tags: source.tags ? JSON.stringify(source.tags) : undefined,
        support_requests: source.support_requests ? JSON.stringify(source.support_requests) : undefined,
        locked_items: source.locked_items === true,
        timeline: source.timeline ? JSON.stringify(source.timeline) : undefined,
        __v: source.__v || undefined
      };

      return {
        success: true,
        data: transformed
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to transform order ${source._id}: ${error}`
      };
    }
  }
}
