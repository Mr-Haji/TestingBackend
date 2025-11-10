import { BaseTransformer, TransformResult } from './base';

export interface MongoApiKey {
  _id: string;
  name?: string;
  key?: string;
  user_id?: string;
  permissions?: string[];
  active?: boolean;
  created_at?: Date;
  last_used?: Date;
  expires_at?: Date;
}

export interface PostgresApiKey {
  _id: string;
  name?: string;
  key?: string;
  user_id?: string;
  permissions?: string; // JSONB
  active?: boolean;
  created_at?: string;
  last_used?: string;
  expires_at?: string;
}

export class ApiKeyTransformer extends BaseTransformer<MongoApiKey, PostgresApiKey> {
  transform(source: MongoApiKey): TransformResult<PostgresApiKey> {
    try {
      const transformed: PostgresApiKey = {
        _id: source._id,
        name: source.name,
        key: source.key,
        user_id: source.user_id,
        permissions: source.permissions ? JSON.stringify(source.permissions) : undefined,
        active: source.active,
        created_at: this.convertTimestamp(source.created_at),
        last_used: this.convertTimestamp(source.last_used),
        expires_at: this.convertTimestamp(source.expires_at)
      };

      return {
        success: true,
        data: transformed
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to transform API key ${source._id}: ${error}`
      };
    }
  }
}
