import { BaseTransformer, TransformResult } from './base';

export interface MongoUser {
  _id: string;
  role: string;
  isMainUser?: boolean;
  image?: string;
  name: string;
  email?: string;
  password?: string;
  phone?: string;
  additional_phone?: string;
  identity_verified?: boolean;
  government_id?: string;
  government_image?: string;
  active?: boolean;
  deleted?: boolean;
  access_restrictions?: any;
  team_options?: any;
  timestamps?: {
    created?: Date;
    updated?: Date;
  };
  warehouse?: {
    _id: string;
    name: string;
    city: string;
    main?: boolean;
    working_cities?: string[];
    bank?: any;
    options?: any;
  };
  client?: any;
  deliverer?: any;
  followup?: any;
  admin?: any;
  payman?: any;
  bot?: any;
  commercial?: any;
  tenant?: any;
  events?: any[];
}

export interface PostgresUser {
  _id: string;
  name: string;
  email?: string;
  password_hash?: string;
  phone?: string;
  additional_phone?: string;
  image?: string;
  role: string;
  active: boolean;
  deleted: boolean;
  identity_verified: boolean;
  government_id?: string;
  government_image?: string;
  is_main_user: boolean;
  access_restrictions?: string; // JSONB
  team_options?: string; // JSONB
  created_at?: string;
  warehouse_id?: string;
  events?: string; // JSONB
}

export class UserTransformer extends BaseTransformer<MongoUser, PostgresUser> {
  transform(source: MongoUser): TransformResult<PostgresUser> {
    try {
      const transformed: PostgresUser = {
        _id: source._id,
        name: source.name,
        email: source.email || undefined,
        password_hash: source.password || undefined,
        phone: source.phone || undefined,
        additional_phone: source.additional_phone || undefined,
        image: source.image || undefined,
        role: source.role,
        active: source.active !== false, // Default to true if not specified
        deleted: source.deleted === true,
        identity_verified: source.identity_verified === true,
        government_id: source.government_id || undefined,
        government_image: source.government_image || undefined,
        is_main_user: source.isMainUser === true,
        access_restrictions: source.access_restrictions ? JSON.stringify(source.access_restrictions) : undefined,
        team_options: source.team_options ? JSON.stringify(source.team_options) : undefined,
        created_at: this.convertTimestamp(source.timestamps?.created),
        warehouse_id: source.warehouse?._id || undefined,
        events: this.ensureRequiredField(source.events ? JSON.stringify(source.events) : undefined, 'events')
      };

      return {
        success: true,
        data: transformed
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to transform user ${source._id}: ${error}`
      };
    }
  }
}
