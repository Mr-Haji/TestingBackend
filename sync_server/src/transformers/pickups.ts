import { BaseTransformer, TransformResult } from './base';

export interface MongoPickup {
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
  timeline?: string[];
  messages?: any[];
  events?: any[];
  desired_date?: Date;
  status: string;
  type: string;
  target?: {
    name?: string;
    phone?: string;
    city?: string;
    address?: string;
  };
  products?: Array<{
    _id: string;
    name: string;
    image?: string;
    refr?: string;
    quantity: number;
  }>;
  items?: Array<{
    _id: string;
    status: string;
  }>;
  items_count?: number;
  needs_packaging?: boolean;
  packaging_type?: string;
  deliverer?: {
    _id: string;
    name: string;
    phone: string;
    image?: string;
  };
  warehouse?: {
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
  rating?: {
    support?: string;
    deliverer?: string;
  };
  support_requests?: any[];
  previous_state?: any;
  deleted?: boolean;
  pinners?: any[];
  tags?: any[];
  timestamps?: {
    created?: Date;
    updated?: Date;
    requested?: Date;
    started?: Date;
    fulfilled?: Date;
    cancelled?: Date;
    deleted?: Date;
    last_client_message?: Date;
    last_staff_message?: Date;
  };
  __v?: number;
}

export interface PostgresPickup {
  id: string;
  client?: string; // JSONB - full client object
  deleted: boolean;
  deliverer?: string; // JSONB - full deliverer object
  desired_date?: string;
  events?: string; // JSONB
  items?: string; // JSONB
  items_count: number;
  needs_packaging: boolean;
  packaging_type?: string;
  previous_state?: string; // JSONB
  products?: string; // JSONB
  rating?: string; // JSONB
  status: string;
  support_requests?: string; // JSONB
  target?: string; // JSONB
  timeline?: string[]; // PostgreSQL text[] array
  cancelled_at?: string;
  created_at?: string;
  deleted_at?: string;
  fulfilled_at?: string;
  last_client_message_at?: string;
  last_staff_message_at?: string;
  requested_at?: string;
  started_at?: string;
  updated_at?: string;
  type: string;
  warehouse?: string; // JSONB
}

export class PickupTransformer extends BaseTransformer<MongoPickup, PostgresPickup> {
  transform(source: MongoPickup): TransformResult<PostgresPickup> {
    try {
      const transformed: PostgresPickup = {
        id: source._id,
        client: JSON.stringify(source.client || {}),
        deleted: source.deleted === true,
        deliverer: source.deliverer ? JSON.stringify(source.deliverer) : undefined,
        desired_date: this.convertTimestamp(source.desired_date),
        events: source.events ? JSON.stringify(source.events) : undefined,
        items: source.items ? JSON.stringify(source.items) : undefined,
        items_count: source.items_count || 0,
        needs_packaging: source.needs_packaging === true,
        packaging_type: source.packaging_type || undefined,
        previous_state: source.previous_state ? JSON.stringify(source.previous_state) : undefined,
        products: source.products ? JSON.stringify(source.products) : undefined,
        rating: source.rating ? JSON.stringify(source.rating) : undefined,
        status: source.status,
        support_requests: source.support_requests ? JSON.stringify(source.support_requests) : undefined,
        target: source.target ? JSON.stringify(source.target) : JSON.stringify({}),
        timeline: source.timeline || undefined,
        cancelled_at: this.convertTimestamp(source.timestamps?.cancelled),
        created_at: this.convertTimestamp(source.timestamps?.created),
        deleted_at: this.convertTimestamp(source.timestamps?.deleted),
        fulfilled_at: this.convertTimestamp(source.timestamps?.fulfilled),
        last_client_message_at: this.convertTimestamp(source.timestamps?.last_client_message),
        last_staff_message_at: this.convertTimestamp(source.timestamps?.last_staff_message),
        requested_at: this.convertTimestamp(source.timestamps?.requested),
        started_at: this.convertTimestamp(source.timestamps?.started),
        updated_at: this.convertTimestamp(source.timestamps?.updated),
        type: source.type,
        warehouse: JSON.stringify(source.warehouse || {})
      };

      return {
        success: true,
        data: transformed
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to transform pickup ${source._id}: ${error}`
      };
    }
  }
}
