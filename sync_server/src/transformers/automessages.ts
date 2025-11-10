import { BaseTransformer, TransformResult } from './base';

export interface MongoAutoMessage {
  _id: string;
  text: string;
  media?: {
    kind: "image" | "audio";
    link: string;
  } | null;
  target: {
    status?: string;
    pages?: string[];
    category?: string;
    subcategories?: string[];
  };
  active: boolean;
  date_created: Date;
  __v?: number;
}

export interface PostgresAutoMessage {
  _id: string;
  text: string;
  active: boolean;
  created_at: string;
  target_category: string;
  target_pages: string[];
  target_status?: string;
  target_subcategories: string[];
}

export class AutoMessageTransformer extends BaseTransformer<MongoAutoMessage, PostgresAutoMessage> {
  transform(source: MongoAutoMessage): TransformResult<PostgresAutoMessage> {
    try {
      const transformed: PostgresAutoMessage = {
        _id: source._id,
        text: source.text,
        active: source.active,
        created_at: this.convertTimestamp(source.date_created) || new Date().toISOString(),
        target_category: source.target.category || '',
        target_pages: source.target.pages || [],
        target_status: source.target.status || undefined,
        target_subcategories: source.target.subcategories || []
      };

      return {
        success: true,
        data: transformed
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to transform auto message ${source._id}: ${error}`
      };
    }
  }
}
