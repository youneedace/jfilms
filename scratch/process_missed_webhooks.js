import 'dotenv/config';
import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import Stripe from 'stripe';
import nodemailer from 'nodemailer';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
const db = new Database('jflix.db');

// SMTP Transporter configuration
const SMTP_HOST = process.env.SMTP_HOST || 'smtp.gmail.com';
const SMTP_PORT = parseInt(process.env.SMTP_PORT || '465');
const SMTP_SECURE = process.env.SMTP_SECURE !== 'false';
const SMTP_USER = process.env.SMTP_USER || '';
const SMTP_PASS = process.env.SMTP_PASS || '';

const transporter = nodemailer.createTransport({
  host: SMTP_HOST,
  port: SMTP_PORT,
  secure: SMTP_SECURE,
  auth: {
    user: SMTP_USER,
    pass: SMTP_PASS
  }
});

// Admin activity logging helper
const logAdminActivity = (type, detail) => {
  try {
    const now = Math.floor(Date.now() / 1000);
    db.prepare('INSERT INTO activity_log (type, detail, timestamp) VALUES (?, ?, ?)').run(type, detail, now);
    console.log(`[DB Admin Log] Saved activity: ${detail}`);
  } catch (err) {
    console.error('Failed to log admin activity:', err.message);
  }
};

async function sendVipKeyEmail(toEmail, vipKey, days) {
  const mailOptions = {
    from: `"JFilms Support" <support@jfilms.net>`,
    to: toEmail,
    subject: 'Your JFilms VIP Access Key',
    text: `Hello,\n\nThank you for purchasing VIP Access on JFilms!\n\nHere is your VIP Key which acts as your login password:\n\nVIP Key: ${vipKey}\n\nThis key is active for ${days} days.\n\nYou can log in with your email (${toEmail}) and this VIP Key to enjoy VIP benefits like skipping server queues and viewing high-quality streaming.\n\nIf you have any questions, feel free to reply to this email.\n\nBest regards,\nJFilms Support`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #222; background-color: #0c0c0c; color: #fff; border-radius: 10px;">
        <div style="text-align: center; border-bottom: 1px solid #333; padding-bottom: 20px;">
          <h1 style="color: #f59e0b; margin: 0;">JFilms VIP Access</h1>
        </div>
        <div style="padding: 20px 0; line-height: 1.6;">
          <p>Hello,</p>
          <p>Thank you for purchasing VIP Access on <strong>JFilms</strong>!</p>
          <p>Here is your VIP Key which will serve as your login password:</p>
          <div style="background-color: #1a1a1a; border: 1px dashed #f59e0b; padding: 15px; text-align: center; font-size: 20px; font-weight: bold; letter-spacing: 2px; color: #f59e0b; margin: 20px 0; border-radius: 5px;">
            ${vipKey}
          </div>
          <p><strong>Subscription details:</strong></p>
          <ul>
            <li><strong>Username / Email:</strong> ${toEmail}</li>
            <li><strong>Duration:</strong> ${days} days</li>
          </ul>
          <p>To start watching, visit the website, click <strong>Login</strong>, and enter your email and the VIP key above.</p>
          <p>Enjoy your premium benefits, including skipping queue restrictions when servers are full!</p>
        </div>
        <div style="text-align: center; border-top: 1px solid #333; padding-top: 20px; font-size: 12px; color: #666;">
          <p>Sent automatically by JFilms. Need support? Reply to this email or contact <a href="mailto:support@jfilms.net" style="color: #f59e0b;">support@jfilms.net</a>.</p>
        </div>
      </div>
    `,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log(`Email sent successfully to ${toEmail}: ${info.messageId}`);
    return true;
  } catch (error) {
    console.error(`Error sending email to ${toEmail}:`, error);
    logAdminActivity('billing', `Failed to send VIP Key email to ${toEmail}. Error: ${error.message}`);
    return false;
  }
}

async function sendVipExtensionEmail(toEmail, days) {
  const mailOptions = {
    from: `"JFilms Support" <support@jfilms.net>`,
    to: toEmail,
    subject: 'Your JFilms VIP Access Has Been Extended!',
    text: `Hello,\n\nThank you for your purchase!\n\nYour VIP Access on JFilms has been extended by ${days} days.\n\nYou can continue logging in with your email (${toEmail}) and your existing VIP Key.\n\nBest regards,\nJFilms Support`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #222; background-color: #0c0c0c; color: #fff; border-radius: 10px;">
        <div style="text-align: center; border-bottom: 1px solid #333; padding-bottom: 20px;">
          <h1 style="color: #f59e0b; margin: 0;">VIP Access Extended</h1>
        </div>
        <div style="padding: 20px 0; line-height: 1.6;">
          <p>Hello,</p>
          <p>Thank you for your purchase on <strong>JFilms</strong>!</p>
          <p>Your VIP Access has been successfully extended by <strong>${days} days</strong>.</p>
          <p>You can continue using your existing login email and VIP Key to access the website.</p>
        </div>
        <div style="text-align: center; border-top: 1px solid #333; padding-top: 20px; font-size: 12px; color: #666;">
          <p>Sent automatically by JFilms. Need support? Contact <a href="mailto:support@jfilms.net" style="color: #f59e0b;">support@jfilms.net</a>.</p>
        </div>
      </div>
    `,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log(`Extension email sent successfully to ${toEmail}: ${info.messageId}`);
    return true;
  } catch (error) {
    console.error(`Error sending extension email to ${toEmail}:`, error);
    logAdminActivity('billing', `Failed to send VIP Extension email to ${toEmail}. Error: ${error.message}`);
    return false;
  }
}

async function processEvent(eventId) {
  try {
    console.log(`\nRetrieving Stripe event details for ID: ${eventId}...`);
    const event = await stripe.events.retrieve(eventId);
    if (event.type !== 'checkout.session.completed') {
      console.log(`Event type is ${event.type}, skipping.`);
      return;
    }

    const session = event.data.object;
    const userId = session.metadata.userId;
    const days = parseInt(session.metadata.days) || 30;
    const email = session.customer_details?.email?.toLowerCase() || session.customer_email?.toLowerCase();

    if (!email) {
      console.error('No email found in checkout session.');
      return;
    }

    console.log(`Processing checkout.session.completed for ${email}. UserId: ${userId || 'none'}, Days: ${days}`);

    // Check if user exists
    const user = db.prepare('SELECT id, vip_expires_at FROM users WHERE email = ?').get(email);
    
    if (user) {
      // User exists, extend their VIP subscription
      const currentExpiry = user.vip_expires_at ? parseInt(user.vip_expires_at) : Math.floor(Date.now() / 1000);
      const baseTime = Math.max(currentExpiry, Math.floor(Date.now() / 1000));
      const expiresAt = baseTime + (days * 86400);

      db.prepare('UPDATE users SET vip_expires_at = ? WHERE id = ?').run(expiresAt, user.id);
      console.log(`VIP granted to existing user ${email} for ${days} days. New expiry: ${new Date(expiresAt * 1000).toLocaleString()}`);
      logAdminActivity('billing', `VIP extended for existing user ${email} (${days} days) via manually processed Stripe event ${eventId}`);
      
      console.log('Sending extension email...');
      await sendVipExtensionEmail(email, days);
    } else {
      // Create new user account with generated VIP Key / password
      const randomKey = 'JF-' + Math.random().toString(36).substring(2, 10).toUpperCase();
      const hash = await bcrypt.hash(randomKey, 10);
      const expiresAt = Math.floor(Date.now() / 1000) + (days * 86400);

      const result = db.prepare('INSERT INTO users (email, password_hash, vip_expires_at) VALUES (?, ?, ?)')
        .run(email, hash, expiresAt);
      
      console.log(`New VIP user created: ${email} with ID ${result.lastInsertRowid}. Expiry: ${new Date(expiresAt * 1000).toLocaleString()}`);
      logAdminActivity('billing', `New account created for ${email} (${days} days VIP) via manually processed Stripe event ${eventId}. A secure VIP Key was generated: ${randomKey}`);
      
      console.log('Sending VIP Key email...');
      await sendVipKeyEmail(email, randomKey, days);
    }
  } catch (error) {
    console.error(`Error processing event ${eventId}:`, error);
  }
}

async function run() {
  // Process the two events in chronological order:
  // First event: evt_1TfBfGKmGJkBogIDRGN8djGU (completed 11:16:54 PM)
  // Second event: evt_1TfBimKmGJkBogIDUXWPoidq (completed 11:20:32 PM)
  await processEvent('evt_1TfBfGKmGJkBogIDRGN8djGU');
  await processEvent('evt_1TfBimKmGJkBogIDUXWPoidq');
  db.close();
  console.log('\nProcessing complete!');
}

run();
