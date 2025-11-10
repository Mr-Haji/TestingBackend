import { BaseTransformer, TransformResult } from './base';

export interface MongoEvent {
  _id: string;
  en: string;
  fr: string;
  related?: string;
  related_ids?: string[];
  user?: {
    _id: string;
    role: string;
    name: string;
  };
  date: Date;
}

export interface PostgresEvent {
  _id: string;
  en: string;
  fr: string;
  related?: string;
  related_ids?: string; // JSONB
  user_id?: string;
  user_role?: string;
  user_name?: string;
  date: string;
}

export class EventTransformer extends BaseTransformer<MongoEvent, PostgresEvent> {
  transform(source: MongoEvent): TransformResult<PostgresEvent> {
    try {
      const transformed: PostgresEvent = {
        _id: source._id,
        en: source.en,
        fr: source.fr,
        related: source.related,
        related_ids: source.related_ids && source.related_ids.length > 0 ? JSON.stringify(source.related_ids) : undefined,
        user_id: source.user?._id,
        user_role: source.user?.role,
        user_name: source.user?.name,
        date: this.convertTimestamp(source.date) || new Date().toISOString()
      };

      return {
        success: true,
        data: transformed
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to transform event ${source._id}: ${error}`
      };
    }
  }
}
