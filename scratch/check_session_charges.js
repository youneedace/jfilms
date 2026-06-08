import 'dotenv/config';
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

async function checkSessionCharges() {
  try {
    const sessionIds = [
      'cs_live_a1jnubhIXvudo47lVMz0GepdVTxrOjH7FodDQxOmomg9d9X3PqB3Q4KgP4',
      'cs_live_a1SlNekcLi0hgjpSkPZBqJsh3OnVvWyEd98cdoiqfMIWyUTbwyYjcQxlaU'
    ];

    for (const id of sessionIds) {
      console.log(`\nRetrieving checkout session: ${id}...`);
      const session = await stripe.checkout.sessions.retrieve(id, {
        expand: ['payment_intent']
      });

      console.log(`Session ID: ${session.id}`);
      console.log(`Customer Email: ${session.customer_details?.email}`);
      console.log(`Status: ${session.status}`);
      console.log(`Payment Status: ${session.payment_status}`);
      console.log(`Payment Intent ID: ${session.payment_intent?.id}`);
      console.log(`Payment Intent Status: ${session.payment_intent?.status}`);
      console.log(`Amount: $${(session.amount_total / 100).toFixed(2)}`);
      
      if (session.payment_intent?.latest_charge) {
        console.log(`Charge ID: ${session.payment_intent.latest_charge}`);
      }
    }
  } catch (error) {
    console.error('Error:', error);
  }
}

checkSessionCharges();
