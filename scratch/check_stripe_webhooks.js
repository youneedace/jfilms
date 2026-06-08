import 'dotenv/config';
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

async function checkWebhooks() {
  try {
    console.log('Fetching webhook endpoints from Stripe...');
    const endpoints = await stripe.webhookEndpoints.list({});

    console.log(`Found ${endpoints.data.length} endpoints:`);
    for (const endpoint of endpoints.data) {
      console.log(`- ID: ${endpoint.id}`);
      console.log(`  URL: ${endpoint.url}`);
      console.log(`  Status: ${endpoint.status}`);
      console.log(`  Enabled Events:`, endpoint.enabled_events);
      console.log('-------------------------------------------');
    }
  } catch (error) {
    console.error('Error fetching Stripe webhooks:', error);
  }
}

checkWebhooks();
