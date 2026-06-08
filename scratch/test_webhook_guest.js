import 'dotenv/config';
import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import nodemailer from 'nodemailer';

const db = new Database('jflix.db');

// SMTP configuration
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
    db.prepare('INSERT INTO activity_log (type, detail) VALUES (?, ?)').run(type, detail);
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

async function simulateWebhookGuestPurchase(email, days) {
  try {
    console.log(`Simulating guest purchase webhook for email: ${email} (${days} days)`);
    
    // 1. Check if user already exists
    const existingUser = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    const expiresAt = Math.floor(Date.now() / 1000) + (days * 86400);

    if (existingUser) {
      console.log(`User ${email} already exists. Extending VIP...`);
      db.prepare('UPDATE users SET vip_expires_at = ? WHERE id = ?').run(expiresAt, existingUser.id);
      
      logAdminActivity('billing', `VIP extended for existing user ${email} (${days} days) via simulated webhook`);
      console.log('Done.');
    } else {
      console.log(`User ${email} does not exist. Creating new account...`);
      
      // 2. Generate random VIP Key
      const randomKey = 'JF-' + Math.random().toString(36).substring(2, 10).toUpperCase();
      console.log(`Generated VIP Key (password): ${randomKey}`);
      
      // 3. Hash password
      const hash = await bcrypt.hash(randomKey, 10);
      
      // 4. Insert user
      db.prepare('INSERT INTO users (email, password_hash, vip_expires_at) VALUES (?, ?, ?)')
        .run(email, hash, expiresAt);
      
      console.log(`New user inserted in database: ${email}`);
      logAdminActivity('billing', `New account created for ${email} (${days} days VIP) via simulated webhook. Generated VIP Key (password): ${randomKey}`);
      
      // 5. Send Email
      console.log('Sending email...');
      await sendVipKeyEmail(email, randomKey, days);
      console.log('Simulation complete!');
    }
  } catch (error) {
    console.error('Simulation failed:', error);
  } finally {
    db.close();
  }
}

// Clean up existing test user so we trigger the "New VIP Key" email rather than extension
db.prepare('DELETE FROM users WHERE email = ?').run('jayndsel@gmail.com');
db.prepare('DELETE FROM activity_log WHERE detail LIKE ?').run('%jayndsel@gmail.com%');

// Run simulation
simulateWebhookGuestPurchase('jayndsel@gmail.com', 30);
