import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';

const dbPath = '/Users/nic/Desktop/jfilms/jflix.db';
const db = new Database(dbPath);

async function run() {
  const newPassword = 'adminpassword123';
  const hash = await bcrypt.hash(newPassword, 10);
  
  const result = db.prepare("UPDATE users SET password_hash = ? WHERE email = 'aydensatx210@gmail.com'").run(hash);
  console.log('Update result:', result);
  console.log('Admin password reset to: ' + newPassword);
}

run().catch(console.error);
