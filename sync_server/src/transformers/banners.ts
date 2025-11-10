import { BaseTransformer, TransformResult } from './base';

export interface MongoBanner {
  _id: string;
  title?: string;
  content?: string;
  type?: string;
  active?: boolean;
  target?: any;
  created_at?: Date;
}

export interface PostgresBanner {
  _id: string;
  title?: string;
  content?: string;
  type?: string;
  active?: boolean;
  target?: string; // JSONB
  created_at?: string;
}

export class BannerTransformer extends BaseTransformer<MongoBanner, PostgresBanner> {
  transform(source: MongoBanner): TransformResult<PostgresBanner> {
    try {
      const transformed: PostgresBanner = {
        _id: source._id,
        title: source.title,
        content: source.content,
        type: source.type,
        active: source.active,
        target: source.target ? JSON.stringify(source.target) : undefined,
        created_at: this.convertTimestamp(source.created_at)
      };

      return {
        success: true,
        data: transformed
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to transform banner ${source._id}: ${error}`
      };
    }
  }
}
