import { BaseTransformer, TransformResult } from './base';

export interface MongoAutoSMS {
  _id: string;
  model: "orders";
  status: string;
  content: string;
  active: boolean;
  client?: {
    _id: string;
    brand: { name: string };
    location: { city: string };
  };
}

export interface PostgresAutoSMS {
  _id: string;
  model: string;
  status: string;
  content: string;
  active: boolean;
  client_id?: string;
  client_brand_name?: string;
  client_city?: string;
}

export class AutoSMSTransformer extends BaseTransformer<MongoAutoSMS, PostgresAutoSMS> {
  transform(source: MongoAutoSMS): TransformResult<PostgresAutoSMS> {
    try {
      const transformed: PostgresAutoSMS = {
        _id: source._id,
        model: source.model,
        status: source.status,
        content: source.content,
        active: source.active,
        client_id: source.client?._id,
        client_brand_name: source.client?.brand?.name,
        client_city: source.client?.location?.city
      };

      return {
        success: true,
        data: transformed
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to transform auto SMS ${source._id}: ${error}`
      };
    }
  }
}
