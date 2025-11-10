import { BaseTransformer, TransformResult } from './base';

export interface MongoIncident {
  _id: string;
  message?: string;
  full_error: string;
  user_agent?: string;
  url?: string;
  user?: {
    _id: string;
    email: string;
    role: string;
  };
  date: Date;
}

export interface PostgresIncident {
  _id: string;
  message?: string;
  full_error: string;
  user_agent?: string;
  url?: string;
  user_id?: string;
  user_email?: string;
  user_role?: string;
  date: string;
}

export class IncidentTransformer extends BaseTransformer<MongoIncident, PostgresIncident> {
  transform(source: MongoIncident): TransformResult<PostgresIncident> {
    try {
      const transformed: PostgresIncident = {
        _id: source._id,
        message: source.message,
        full_error: source.full_error,
        user_agent: source.user_agent,
        url: source.url,
        user_id: source.user?._id,
        user_email: source.user?.email,
        user_role: source.user?.role,
        date: this.convertTimestamp(source.date) || new Date().toISOString()
      };

      return {
        success: true,
        data: transformed
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to transform incident ${source._id}: ${error}`
      };
    }
  }
}
