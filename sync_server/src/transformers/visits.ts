import { BaseTransformer, TransformResult } from './base';

export interface MongoVisit {
  _id: string;
  client_id: string;
  last_visit_ip: string;
  last_visit_device: string;
  visits: number;
}

export interface PostgresVisit {
  _id: string;
  client_id: string;
  last_visit_ip: string;
  last_visit_device: string;
  visits: number;
}

export class VisitTransformer extends BaseTransformer<MongoVisit, PostgresVisit> {
  transform(source: MongoVisit): TransformResult<PostgresVisit> {
    try {
      const transformed: PostgresVisit = {
        _id: source._id,
        client_id: source.client_id,
        last_visit_ip: source.last_visit_ip,
        last_visit_device: source.last_visit_device,
        visits: source.visits
      };

      return {
        success: true,
        data: transformed
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to transform visit ${source._id}: ${error}`
      };
    }
  }
}
