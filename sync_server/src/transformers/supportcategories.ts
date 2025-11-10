import { BaseTransformer, TransformResult } from './base';

export interface MongoSupportCategory {
  _id: string;
  category: string;
  sub_categories: string[];
  target: {
    user_roles: string[];
    pages: string[];
  };
  active: boolean;
  date_created: Date;
}

export interface PostgresSupportCategory {
  id: string;
  active: boolean;
  category: string;
  date_created: string;
  sub_categories: string[];
  target_pages: string[];
  target_user_roles: string; // JSONB
}

export class SupportCategoryTransformer extends BaseTransformer<MongoSupportCategory, PostgresSupportCategory> {
  transform(source: MongoSupportCategory): TransformResult<PostgresSupportCategory> {
    try {
      const transformed: PostgresSupportCategory = {
        id: source._id,
        active: source.active,
        category: source.category,
        date_created: this.convertTimestamp(source.date_created) || new Date().toISOString(),
        sub_categories: source.sub_categories,
        target_pages: source.target.pages,
        target_user_roles: JSON.stringify(source.target.user_roles)
      };

      return {
        success: true,
        data: transformed
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to transform support category ${source._id}: ${error}`
      };
    }
  }
}
