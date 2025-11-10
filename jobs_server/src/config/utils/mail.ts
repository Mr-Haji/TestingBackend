import { createTransport, Transporter } from "nodemailer";

let transporter: Transporter | undefined;

export function createMailerTransport() {
  return createTransport({
    host: "smtp.gmail.com",
    port: 587,
    secure: false,
    auth: { user: process.env.SMTP_EMAIL, pass: process.env.SMTP_PASSWORD },
  });
}

export async function sendMail(text: string, recipients = process.env.EMAIL_RECIPIENTS) {
  transporter ||= createMailerTransport();

  const res = await transporter.sendMail({
    from: `"Livo Dev" <${process.env.SMTP_EMAIL}>`,
    to: recipients,
    subject: `LIVO Info`,
    text,
  });

  console.log(res.messageId);
}
