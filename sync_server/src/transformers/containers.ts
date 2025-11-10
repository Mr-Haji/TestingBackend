import { BaseTransformer, TransformResult } from './base';

export interface MongoContainer {
  _id: string;
  from_warehouse: {
    _id: string;
    name: string;
    city: string;
    main?: boolean;
    working_cities?: string[];
    bank?: {
      name?: string;
      number?: string;
    };
    user?: {
      _id: string;
      name: string;
      phone: string;
    };
    options?: {
      orders?: boolean;
      pickups?: boolean;
      returns?: boolean;
      transfer_in?: boolean;
      transfer_out?: boolean;
    };
  };
  to_warehouse: {
    _id: string;
    name: string;
    city: string;
    main?: boolean;
    working_cities?: string[];
    bank?: {
      name?: string;
      number?: string;
    };
    user?: {
      _id: string;
      name: string;
      phone: string;
    };
    options?: {
      orders?: boolean;
      pickups?: boolean;
      returns?: boolean;
      transfer_in?: boolean;
      transfer_out?: boolean;
    };
  };
  timeline?: string[];
  pinners?: Array<{
    user_id: string;
    date: Date;
  }>;
  transfers?: Array<{
    _id: string;
    to_city: string;
    from_city: string;
    items: Array<{
      _id: string;
      status: string;
    }>;
  }>;
  status: string;
  messages?: any[];
  events?: any[];
  timestamps?: {
    created?: Date;
    updated?: Date;
    sent?: Date;
    arrived?: Date;
    resolved?: Date;
    resolved_with_problems?: Date;
    discarded?: Date;
    last_staff_message?: Date;
    last_client_message?: Date;
  };
  __v?: number;
}

export interface PostgresContainer {
  _id: string;
  status: string;
  timeline: string[]; // PostgreSQL text[] array
  events?: string; // JSONB
  created_at?: string;
  updated_at?: string;
  resolved_at?: string;
  resolved_with_problems_at?: string;
  last_client_message_at?: string;
  last_staff_message_at?: string;
  sent_at?: string;
  arrived_at?: string;
  from_warehouse_id: string;
  from_warehouse_name: string;
  from_warehouse_city: string;
  from_warehouse_main: boolean;
  from_warehouse_working_cities: string[]; // PostgreSQL text[] array
  from_warehouse_bank_name?: string;
  from_warehouse_bank_number?: string;
  from_warehouse_user_id?: string;
  from_warehouse_user_name?: string;
  from_warehouse_user_phone?: string;
  from_warehouse_option_orders: boolean;
  from_warehouse_option_pickups: boolean;
  from_warehouse_option_returns: boolean;
  from_warehouse_option_transfer_in: boolean;
  from_warehouse_option_transfer_out: boolean;
  to_warehouse_id: string;
  to_warehouse_name: string;
  to_warehouse_city: string;
  to_warehouse_main: boolean;
  to_warehouse_working_cities: string[]; // PostgreSQL text[] array
  to_warehouse_bank_name?: string;
  to_warehouse_bank_number?: string;
  to_warehouse_user_id?: string;
  to_warehouse_user_name?: string;
  to_warehouse_user_phone?: string;
  to_warehouse_option_orders: boolean;
  to_warehouse_option_pickups: boolean;
  to_warehouse_option_returns: boolean;
  to_warehouse_option_transfer_in: boolean;
  to_warehouse_option_transfer_out: boolean;
  transfers: string; // JSONB
}

export class ContainerTransformer extends BaseTransformer<MongoContainer, PostgresContainer> {
  transform(source: MongoContainer): TransformResult<PostgresContainer> {
    try {
      const transformed: PostgresContainer = {
        _id: source._id,
        status: source.status,
        timeline: source.timeline || [],
        events: source.events ? JSON.stringify(source.events) : undefined,
        created_at: this.convertTimestamp(source.timestamps?.created),
        updated_at: this.convertTimestamp(source.timestamps?.updated),
        resolved_at: this.convertTimestamp(source.timestamps?.resolved),
        resolved_with_problems_at: this.convertTimestamp(source.timestamps?.resolved_with_problems),
        last_client_message_at: this.convertTimestamp(source.timestamps?.last_client_message),
        last_staff_message_at: this.convertTimestamp(source.timestamps?.last_staff_message),
        sent_at: this.convertTimestamp(source.timestamps?.sent),
        arrived_at: this.convertTimestamp(source.timestamps?.arrived),
        
        // From warehouse fields
        from_warehouse_id: source.from_warehouse._id,
        from_warehouse_name: source.from_warehouse.name,
        from_warehouse_city: source.from_warehouse.city,
        from_warehouse_main: source.from_warehouse.main === true,
        from_warehouse_working_cities: source.from_warehouse.working_cities || [],
        from_warehouse_bank_name: source.from_warehouse.bank?.name || undefined,
        from_warehouse_bank_number: source.from_warehouse.bank?.number || undefined,
        from_warehouse_user_id: source.from_warehouse.user?._id || undefined,
        from_warehouse_user_name: source.from_warehouse.user?.name || undefined,
        from_warehouse_user_phone: source.from_warehouse.user?.phone || undefined,
        from_warehouse_option_orders: source.from_warehouse.options?.orders !== false,
        from_warehouse_option_pickups: source.from_warehouse.options?.pickups === true,
        from_warehouse_option_returns: source.from_warehouse.options?.returns === true,
        from_warehouse_option_transfer_in: source.from_warehouse.options?.transfer_in === true,
        from_warehouse_option_transfer_out: source.from_warehouse.options?.transfer_out === true,
        
        // To warehouse fields
        to_warehouse_id: source.to_warehouse._id,
        to_warehouse_name: source.to_warehouse.name,
        to_warehouse_city: source.to_warehouse.city,
        to_warehouse_main: source.to_warehouse.main === true,
        to_warehouse_working_cities: source.to_warehouse.working_cities || [],
        to_warehouse_bank_name: source.to_warehouse.bank?.name || undefined,
        to_warehouse_bank_number: source.to_warehouse.bank?.number || undefined,
        to_warehouse_user_id: source.to_warehouse.user?._id || undefined,
        to_warehouse_user_name: source.to_warehouse.user?.name || undefined,
        to_warehouse_user_phone: source.to_warehouse.user?.phone || undefined,
        to_warehouse_option_orders: source.to_warehouse.options?.orders !== false,
        to_warehouse_option_pickups: source.to_warehouse.options?.pickups === true,
        to_warehouse_option_returns: source.to_warehouse.options?.returns === true,
        to_warehouse_option_transfer_in: source.to_warehouse.options?.transfer_in === true,
        to_warehouse_option_transfer_out: source.to_warehouse.options?.transfer_out === true,
        
        transfers: JSON.stringify(source.transfers || [])
      };

      return {
        success: true,
        data: transformed
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to transform container ${source._id}: ${error}`
      };
    }
  }
}
