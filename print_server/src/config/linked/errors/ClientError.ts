/**
 * Client Error
 */
export default class ClientError extends Error {
  en: string;
  fr: string;
  field?: string;
  type: "client";
  constructor(en: string, fr?: string, field?: string, ...params: any) {
    super(...params);

    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, ClientError);
    }

    this.en = en;
    this.fr = fr || en;
    this.field = field;
    this.type = "client";
  }
}
