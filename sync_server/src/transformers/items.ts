import { BaseTransformer, TransformResult } from './base';

export interface MongoItem {
  _id: string;
  status: string;
  timeline?: string[];
  product: {
    _id: string;
    name: string;
    image?: string;
    refr?: string;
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
  events?: any[];
  previous_state?: any;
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
  deliverer?: {
    _id: string;
    name: string;
    phone: string;
  };
  order?: {
    _id: string;
    target_city?: string;
  };
  transfer?: {
    _id: string;
    from_city?: string;
    to_city?: string;
  };
  reserved_order?: {
    _id: string;
  };
  reserved_transfer?: {
    _id: string;
    from_city?: string;
    to_city?: string;
  };
  pickup?: {
    _id: string;
  };
  purge?: {
    _id: string;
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
  expected_warehouse?: {
    _id: string;
    city: string;
  };
  last_inventory_scan?: {
    timestamp?: Date;
    user?: {
      _id: string;
      name: string;
    };
  };
  locked_order?: {
    _id: string;
  };
  previous_status?: string;
  previous_transfer?: {
    _id: string;
    from_city?: string;
    to_city?: string;
  };
  previous_warehouse?: {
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
  timestamps?: {
    created?: Date;
    entered?: Date;
  };
  api_version?: number;
  __v?: number;
}

export interface PostgresItem {
  id: string;
  timeline?: string; // JSONB
  events?: string; // JSONB
  client_id: string;
  container_id?: string;
  container_from_warehouse_id?: string;
  container_from_warehouse_city?: string;
  container_to_warehouse_id?: string;
  container_to_warehouse_city?: string;
  expected_warehouse_id?: string;
  expected_warehouse_city?: string;
  last_inventory_scan_timestamp?: string;
  last_inventory_scan_user_id?: string;
  last_inventory_scan_user_name?: string;
  locked_order_id?: string;
  order_id?: string;
  order_target_city?: string;
  pickup_id?: string;
  product_id: string;
  product_image?: string;
  product_name: string;
  product_refr?: string;
  purge_id?: string;
  reserved_transfer_id?: string;
  reserved_transfer_from_city?: string;
  reserved_transfer_to_city?: string;
  status: string;
  created_at?: string;
  entered_at?: string;
  transfer_id?: string;
  transfer_from_city?: string;
  transfer_to_city?: string;
  warehouse_id?: string;
  warehouse_city?: string;
  warehouse_name?: string;
  warehouse_main?: boolean;
  warehouse_user_id?: string;
  warehouse_user_name?: string;
  warehouse_user_phone?: string;
  previous_status?: string;
  previous_transfer_id?: string;
  previous_transfer_from_city?: string;
  previous_transfer_to_city?: string;
  previous_warehouse_id?: string;
  previous_warehouse_city?: string;
  previous_warehouse_name?: string;
  previous_warehouse_main?: boolean;
  previous_warehouse_user_id?: string;
  previous_warehouse_user_name?: string;
  previous_warehouse_user_phone?: string;
}

export class ItemTransformer extends BaseTransformer<MongoItem, PostgresItem> {
  transform(source: MongoItem): TransformResult<PostgresItem> {
    try {
      const transformed: PostgresItem = {
        id: source._id,
        timeline: source.timeline ? JSON.stringify(source.timeline) : undefined,
        events: source.events ? JSON.stringify(source.events) : undefined,
        client_id: source.client._id,
        container_id: source.container?._id || undefined,
        container_from_warehouse_id: source.container?.from_warehouse?._id || undefined,
        container_from_warehouse_city: source.container?.from_warehouse?.city || undefined,
        container_to_warehouse_id: source.container?.to_warehouse?._id || undefined,
        container_to_warehouse_city: source.container?.to_warehouse?.city || undefined,
        expected_warehouse_id: source.expected_warehouse?._id || undefined,
        expected_warehouse_city: source.expected_warehouse?.city || undefined,
        last_inventory_scan_timestamp: this.convertTimestamp(source.last_inventory_scan?.timestamp),
        last_inventory_scan_user_id: source.last_inventory_scan?.user?._id || undefined,
        last_inventory_scan_user_name: source.last_inventory_scan?.user?.name || undefined,
        locked_order_id: source.locked_order?._id || undefined,
        order_id: source.order?._id || undefined,
        order_target_city: source.order?.target_city || undefined,
        pickup_id: source.pickup?._id || undefined,
        product_id: source.product._id,
        product_image: source.product.image || undefined,
        product_name: source.product.name,
        product_refr: source.product.refr || undefined,
        purge_id: source.purge?._id || undefined,
        reserved_transfer_id: source.reserved_transfer?._id || undefined,
        reserved_transfer_from_city: source.reserved_transfer?.from_city || undefined,
        reserved_transfer_to_city: source.reserved_transfer?.to_city || undefined,
        status: source.status,
        created_at: this.convertTimestamp(source.timestamps?.created),
        entered_at: this.convertTimestamp(source.timestamps?.entered),
        transfer_id: source.transfer?._id || undefined,
        transfer_from_city: source.transfer?.from_city || undefined,
        transfer_to_city: source.transfer?.to_city || undefined,
        warehouse_id: source.warehouse?._id || undefined,
        warehouse_city: source.warehouse?.city || undefined,
        warehouse_name: source.warehouse?.name || undefined,
        warehouse_main: source.warehouse?.main || undefined,
        warehouse_user_id: source.warehouse?.user?._id || undefined,
        warehouse_user_name: source.warehouse?.user?.name || undefined,
        warehouse_user_phone: source.warehouse?.user?.phone || undefined,
        previous_status: source.previous_status || undefined,
        previous_transfer_id: source.previous_transfer?._id || undefined,
        previous_transfer_from_city: source.previous_transfer?.from_city || undefined,
        previous_transfer_to_city: source.previous_transfer?.to_city || undefined,
        previous_warehouse_id: source.previous_warehouse?._id || undefined,
        previous_warehouse_city: source.previous_warehouse?.city || undefined,
        previous_warehouse_name: source.previous_warehouse?.name || undefined,
        previous_warehouse_main: source.previous_warehouse?.main || undefined,
        previous_warehouse_user_id: source.previous_warehouse?.user?._id || undefined,
        previous_warehouse_user_name: source.previous_warehouse?.user?.name || undefined,
        previous_warehouse_user_phone: source.previous_warehouse?.user?.phone || undefined
      };

      return {
        success: true,
        data: transformed
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to transform item ${source._id}: ${error}`
      };
    }
  }
}
