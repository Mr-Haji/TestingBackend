import { BaseTransformer, TransformResult } from './base';

export interface MongoRun {
  _id: string;
  job_name: string;
  date_executed: Date;
  trigger: "auto" | "manual";
  success: boolean;
  logs?: string;
}

export interface PostgresRun {
  _id: string;
  job_name: string;
  date_executed: string;
  trigger: string;
  success: boolean;
  logs?: string;
}

export class RunTransformer extends BaseTransformer<MongoRun, PostgresRun> {
  transform(source: MongoRun): TransformResult<PostgresRun> {
    try {
      const transformed: PostgresRun = {
        _id: source._id,
        job_name: source.job_name,
        date_executed: this.convertTimestamp(source.date_executed) || new Date().toISOString(),
        trigger: source.trigger,
        success: source.success,
        logs: source.logs
      };

      return {
        success: true,
        data: transformed
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to transform run ${source._id}: ${error}`
      };
    }
  }
}
