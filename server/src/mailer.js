import nodemailer from 'nodemailer';

// "Habitat <hello@habitat.test>" or only the address.
function readSender(from) {
  const [, name, email] = from.match(/^(.*?)\s*<(.+)>$/) ?? [];
  return email ? { name, email } : { email: from };
}

// Some free hosting blocks the usual way to send email, so Brevo is asked over HTTPS instead.
function createBrevoMailer({ brevoKey, from }) {
  const sender = readSender(from);
  return {
    async send({ to, subject, text }) {
      const answer = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: { 'api-key': brevoKey, 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ sender, to: [{ email: to }], subject, textContent: text }),
        signal: AbortSignal.timeout(15_000),
      });
      // Brevo's own words may name the person, so they stay out of the error.
      if (!answer.ok) throw Object.assign(new Error('The email service refused the message.'), { code: `BREVO_${answer.status}` });
    },
  };
}

export function createMailer({ smtpUrl, brevoKey, from }) {
  if (brevoKey) return createBrevoMailer({ brevoKey, from });
  if (!smtpUrl) return { send: async () => { throw Object.assign(new Error('No email service is set up.'), { code: 'NO_EMAIL_SERVICE' }); } };
  const transport = nodemailer.createTransport(smtpUrl);
  return { send: (mail) => transport.sendMail({ from, ...mail }) };
}
