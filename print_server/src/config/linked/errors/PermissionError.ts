/**
 * Permission Error
 */
export default class PermissionError extends Error {
  status: number;
  en: string;
  fr: string;
  type: "permission";
  constructor(en: string, fr?: string, status?: number, ...params: any) {
    super(...params);

    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, PermissionError);
    }

    this.status = status || 401;
    this.en = en;
    this.fr = fr || en;
    this.type = "permission";
  }
}
