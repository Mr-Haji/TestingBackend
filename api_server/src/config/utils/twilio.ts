import twilio from "twilio";
import { fmtPhone } from "../../api/side/auth/utils/misc";

export let twilioClient: twilio.Twilio;

export function getTwilioClient() {
  twilioClient ||= twilio();
  return twilioClient;
}

const twilioNumber = "+18564741865";

export const sendSendSms = async ({ to, body }: Record<string, string>) => {
  const client = getTwilioClient();

  console.log("executing send sms code");

  if (process.env.APP_ENV === "development") {
    body += ` (message intended for ${to})`;
    to = "+221773806664";
    console.log(`sending sms to '${to}'; containing '${body}'`);
    client.messages
      .create({ from: twilioNumber, body, to })
      .then(message => console.log(message.sid))
      .catch(console.error);
  }

  if (process.env.APP_ENV === "staging") {
    body += ` (message intended for ${to})`;
    to = "+212670912151";
    console.log(`sending sms to '${to}'; containing '${body}'`);
    client.messages
      .create({ from: twilioNumber, body, to })
      .then(message => console.log(message.sid))
      .catch(console.error);
  }

  if (process.env.APP_ENV === "production") {
    console.log(`sending sms to '${to}'`);
    client.messages
      .create({ from: twilioNumber, body, to: fmtPhone(to) })
      .then(message => console.log(message.sid))
      .catch(console.error);
    return;
  }
};
