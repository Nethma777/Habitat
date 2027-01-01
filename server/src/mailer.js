import nodemailer from 'nodemailer';

export function createMailer({ smtpUrl, from }) {
  const transport = nodemailer.createTransport(smtpUrl);
  return { send: (mail) => transport.sendMail({ from, ...mail }) };
}
