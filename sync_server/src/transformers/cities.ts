import { BaseTransformer, TransformResult } from './base';

export interface MongoCity {
  _id: string;
  name: string;
}

export interface PostgresCity {
  _id: string;
  name: string;
}

export class CityTransformer extends BaseTransformer<MongoCity, PostgresCity> {
  transform(source: MongoCity): TransformResult<PostgresCity> {
    try {
      const transformed: PostgresCity = {
        _id: source._id,
        name: source.name
      };

      return {
        success: true,
        data: transformed
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to transform city ${source._id}: ${error}`
      };
    }
  }
}
