import { BaseTransformer, TransformResult } from './base';

export interface MongoSnapshot {
  _id: string;
  name?: string;
  type?: string;
  data?: any;
  metadata?: any;
  created_at?: Date;
  size?: number;
}

export interface PostgresSnapshot {
  _id: string;
  name?: string;
  type?: string;
  data?: string; // JSONB
  metadata?: string; // JSONB
  created_at?: string;
  size?: number;
}

export class SnapshotTransformer extends BaseTransformer<MongoSnapshot, PostgresSnapshot> {
  transform(source: MongoSnapshot): TransformResult<PostgresSnapshot> {
    try {
      const transformed: PostgresSnapshot = {
        _id: source._id,
        name: source.name,
        type: source.type,
        data: source.data ? JSON.stringify(source.data) : undefined,
        metadata: source.metadata ? JSON.stringify(source.metadata) : undefined,
        created_at: this.convertTimestamp(source.created_at),
        size: source.size
      };

      return {
        success: true,
        data: transformed
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to transform snapshot ${source._id}: ${error}`
      };
    }
  }
}
