/**
 * Creates Formatted HTTP Fail Response Object
 */
export default class HttpFail {
  payload: { success: false; data: object };
  status: number;

  constructor(en_message: string, fr_message: string, status: number, type: string, details?: object) {
    this.status = status;
    this.payload = {
      success: false,
      data: { en_message, fr_message, error: en_message, type, details },
    };
  }
}
