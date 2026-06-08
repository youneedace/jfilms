import 'dotenv/config';
import nodemailer from 'nodemailer';

const SMTP_HOST = process.env.SMTP_HOST || 'smtp.gmail.com';
const SMTP_PORT = parseInt(process.env.SMTP_PORT || '465');
const SMTP_SECURE = process.env.SMTP_SECURE !== 'false';
const SMTP_USER = process.env.SMTP_USER || 'aydenguerraa@gmail.com';
const SMTP_PASS = process.env.SMTP_PASS || '';

console.log('Testing SMTP connection with settings:');
console.log({ SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS: SMTP_PASS ? '********' : '(empty)' });

const transporter = nodemailer.createTransport({
  host: SMTP_HOST,
  port: SMTP_PORT,
  secure: SMTP_SECURE,
  auth: {
    user: SMTP_USER,
    pass: SMTP_PASS
  }
});

const mailOptions = {
  from: `"JFilms Support" <support@jfilms.net>`,
  to: 'aydenguerraa@gmail.com',
  subject: 'JFilms SMTP Connection Test',
  text: 'Hello! This is a test email from your JFilms website server confirming that automatic email delivery is active.',
  html: '<p>Hello! This is a test email from your <strong>JFilms website server</strong> confirming that automatic email delivery is active.</p>'
};

transporter.sendMail(mailOptions, (error, info) => {
  if (error) {
    console.error('SMTP test failed:', error);
    process.exit(1);
  } else {
    console.log('SMTP test succeeded!');
    console.log('Email sent: ' + info.response);
    process.exit(0);
  }
});
