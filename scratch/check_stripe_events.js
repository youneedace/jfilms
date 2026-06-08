import 'dotenv/config';
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

async function checkEvents() {
  try {
    console.log('Fetching recent Stripe events...');
    const events = await stripe.events.list({
      limit: 20,
      type: 'checkout.session.completed',
    });

    console.log(`Found ${events.data.length} checkout.session.completed events:`);
    for (const event of events.data) {
      const session = event.data.object;
      console.log(`- Event ID: ${event.id}`);
      console.log(`  Session ID: ${session.id}`);
      console.log(`  Customer Email: ${session.customer_details?.email || session.customer_email}`);
      console.log(`  Amount: $${(session.amount_total / 100).toFixed(2)}`);
      console.log(`  Created: ${new Date(event.created * 1000).toLocaleString()}`);
      console.log(`  Livemode: ${event.livemode}`);
      console.log('-------------------------------------------');
    }
  } catch (error) {
    console.error('Error fetching Stripe events:', error);
  }
}

checkEvents();
