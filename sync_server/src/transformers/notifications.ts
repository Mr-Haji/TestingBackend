import { BaseTransformer, TransformResult } from './base';

export interface MongoNotification {
  _id: string;
  type: "message" | "event";
  en: string;
  fr: string;
  link?: string;
  user: {
    _id: string;
    name: string;
    role: string;
  };
  seen: boolean;
  push?: boolean;
  timestamps: {
    created: Date;
    seen?: Date;
  };
}

export interface PostgresNotification {
  _id: string;
  type: string;
  en: string;
  fr: string;
  link?: string;
  user_id: string;
  user_name: string;
  user_role: string;
  seen: boolean;
  push?: boolean;
  created_at: string;
  seen_at?: string;
}

export class NotificationTransformer extends BaseTransformer<MongoNotification, PostgresNotification> {
  transform(source: MongoNotification): TransformResult<PostgresNotification> {
    try {
      const transformed: PostgresNotification = {
        _id: source._id,
        type: source.type,
        en: source.en,
        fr: source.fr,
        link: source.link,
        user_id: source.user._id,
        user_name: source.user.name,
        user_role: source.user.role,
        seen: source.seen,
        push: source.push,
        created_at: this.convertTimestamp(source.timestamps.created) || new Date().toISOString(),
        seen_at: this.convertTimestamp(source.timestamps.seen)
      };

      return {
        success: true,
        data: transformed
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to transform notification ${source._id}: ${error}`
      };
    }
  }
}
