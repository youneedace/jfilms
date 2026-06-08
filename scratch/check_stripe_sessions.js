import 'dotenv/config';
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

async function checkSessions() {
  try {
    console.log('Fetching recent checkout sessions from Stripe...');
    const sessions = await stripe.checkout.sessions.list({
      limit: 10,
    });

    console.log(`Found ${sessions.data.length} sessions:`);
    for (const session of sessions.data) {
      console.log(`- ID: ${session.id}`);
      console.log(`  Customer Email: ${session.customer_details?.email || session.customer_email}`);
      console.log(`  Amount: $${(session.amount_total / 100).toFixed(2)}`);
      console.log(`  Status: ${session.status}`);
      console.log(`  Payment Status: ${session.payment_status}`);
      console.log(`  Created: ${new Date(session.created * 1000).toLocaleString()}`);
      console.log(`  Metadata:`, session.metadata);
      console.log('-------------------------------------------');
    }
  } catch (error) {
    console.error('Error fetching Stripe sessions:', error);
  }
}

checkSessions();
