import { BaseTransformer, TransformResult } from './base';

export interface MongoWarehouse {
  _id: string;
  name: string;
  city: string;
  working_cities?: string[];
  city_metadata?: any;
  main?: boolean;
  deleted?: boolean;
  active?: boolean;
  options?: {
    pickups?: boolean;
    orders?: boolean;
    returns?: boolean;
    transfer_in?: boolean;
    transfer_out?: boolean;
    lock_items?: boolean;
    display_warehouse_deliverer_contact?: boolean;
    display_client_team_member_contact?: boolean;
    disable_connect_as_client_from_commercial?: boolean;
  };
  bank?: {
    name?: string;
    number?: string;
  };
  fees?: any;
  dispatching?: any;
  integration?: any;
  user?: {
    _id: string;
    name: string;
    phone: string;
  };
  timestamps?: {
    created?: Date;
  };
}

export interface PostgresWarehouse {
  id: string;
  name: string;
  active: boolean;
  deleted: boolean;
  main: boolean;
  city: string;
  working_cities?: string; // JSONB
  bank?: string; // JSONB
  fees?: string; // JSONB
  options?: string; // JSONB
  city_metadata?: string; // JSONB
  dispatching?: string; // JSONB
  integration?: string; // JSONB
  created_at?: string;
}

export class WarehouseTransformer extends BaseTransformer<MongoWarehouse, PostgresWarehouse> {
  transform(source: MongoWarehouse): TransformResult<PostgresWarehouse> {
    try {
      const transformed: PostgresWarehouse = {
        id: source._id,
        name: source.name,
        active: source.active !== false, // Default to true
        deleted: source.deleted === true,
        main: source.main === true,
        city: source.city,
        working_cities: source.working_cities ? JSON.stringify(source.working_cities) : undefined,
        bank: source.bank ? JSON.stringify(source.bank) : undefined,
        fees: source.fees ? JSON.stringify(source.fees) : undefined,
        options: source.options ? JSON.stringify(source.options) : undefined,
        city_metadata: source.city_metadata ? JSON.stringify(source.city_metadata) : undefined,
        dispatching: source.dispatching ? JSON.stringify(source.dispatching) : undefined,
        integration: source.integration ? JSON.stringify(source.integration) : undefined,
        created_at: this.convertTimestamp(source.timestamps?.created)
      };

      return {
        success: true,
        data: transformed
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to transform warehouse ${source._id}: ${error}`
      };
    }
  }
}
