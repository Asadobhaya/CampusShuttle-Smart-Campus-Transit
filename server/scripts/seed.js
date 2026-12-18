import { env } from '../config/env.js';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { seedDatabase } from './seedData.js';

async function runSeed() {
  const reset = process.argv.includes('--reset');

  if (!env.mongodbUri) {
    console.error('[SEED ERROR] MONGODB_URI is not set in server/.env. Cannot seed database.');
    process.exit(1);
  }

  const conn = await connectDatabase();
  if (!conn.connected) {
    console.error('[SEED ERROR] Failed to connect to MongoDB:', conn.error);
    process.exit(1);
  }

  try {
    const result = await seedDatabase({ reset });
    console.log('\n=== CampusShuttle Seed Completed ===');
    console.log(
      `Stops: ${result.stopsCount} | Routes: ${result.routesCount} | Shuttles: ${result.shuttlesCount}`
    );
    console.log('\nDevelopment Demo Credentials:');
    result.credentials.forEach((c) => {
      console.log(`  - [${c.role}] ${c.email} / ${c.password}`);
    });
    console.log('');
  } finally {
    await disconnectDatabase();
  }
}

runSeed().catch((err) => {
  console.error('[SEED ERROR]', err);
  process.exit(1);
});
