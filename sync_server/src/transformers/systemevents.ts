import { BaseTransformer, TransformResult } from './base';

export interface MongoSystemEvent {
  _id: string;
  event_type?: string;
  description?: string;
  data?: any;
  user_id?: string;
  timestamp?: Date;
  severity?: string;
  source?: string;
}

export interface PostgresSystemEvent {
  _id: string;
  event_type?: string;
  description?: string;
  data?: string; // JSONB
  user_id?: string;
  timestamp?: string;
  severity?: string;
  source?: string;
}

export class SystemEventTransformer extends BaseTransformer<MongoSystemEvent, PostgresSystemEvent> {
  transform(source: MongoSystemEvent): TransformResult<PostgresSystemEvent> {
    try {
      const transformed: PostgresSystemEvent = {
        _id: source._id,
        event_type: source.event_type,
        description: source.description,
        data: source.data ? JSON.stringify(source.data) : undefined,
        user_id: source.user_id,
        timestamp: this.convertTimestamp(source.timestamp),
        severity: source.severity,
        source: source.source
      };

      return {
        success: true,
        data: transformed
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to transform system event ${source._id}: ${error}`
      };
    }
  }
}
