import { BaseTransformer, TransformResult } from './base';

export interface MongoMessage {
  _id: string;
  text: string;
  internal?: boolean;
  markAsDone?: boolean;
  thumbs?: string;
  category?: string;
  sub_category?: string;
  user: {
    _id: string;
    role: string;
    name: string;
    image?: string;
  };
  media?: { kind: "image" | "audio"; link: string };
  seen?: Array<{ user: { _id: string }; date: Date }>;
  timestamps: { created: Date };
}

export interface PostgresMessage {
  _id: string;
  text: string;
  internal?: boolean;
  mark_as_done?: boolean;
  thumbs?: string;
  category?: string;
  sub_category?: string;
  user_id: string;
  user_role: string;
  user_name: string;
  user_image?: string;
  media?: string; // JSONB
  seen?: string; // JSONB
  created_at: string;
}

export class MessageTransformer extends BaseTransformer<MongoMessage, PostgresMessage> {
  transform(source: MongoMessage): TransformResult<PostgresMessage> {
    try {
      const transformed: PostgresMessage = {
        _id: source._id,
        text: source.text,
        internal: source.internal,
        mark_as_done: source.markAsDone,
        thumbs: source.thumbs,
        category: source.category,
        sub_category: source.sub_category,
        user_id: source.user._id,
        user_role: source.user.role,
        user_name: source.user.name,
        user_image: source.user.image,
        media: source.media ? JSON.stringify(source.media) : undefined,
        seen: source.seen && source.seen.length > 0 ? JSON.stringify(source.seen) : undefined,
        created_at: this.convertTimestamp(source.timestamps.created) || new Date().toISOString()
      };

      return {
        success: true,
        data: transformed
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to transform message ${source._id}: ${error}`
      };
    }
  }
}
