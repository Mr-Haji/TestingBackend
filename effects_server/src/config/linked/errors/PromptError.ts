/**
 * Prompt Error
 */
export default class PromptError extends Error {
  en: string;
  fr: string;
  confirm_text: string;
  type: "prompt";
  constructor(en: string, fr: string, confirm_text: string, ...params: any) {
    super(...params);

    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, PromptError);
    }

    this.en = en;
    this.fr = fr;
    this.confirm_text = confirm_text;
    this.type = "prompt";
  }
}
