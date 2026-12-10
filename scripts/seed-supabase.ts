/**
 * Script to test Supabase connection and seed initial data
 * Usage: SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... npx tsx scripts/seed-supabase.ts
 */

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;

if (!url || !key) {
  console.log('\n❌ Supabase environment variables not detected.');
  console.log('To run this seed script, provide:');
  console.log('  export SUPABASE_URL="https://your-project.supabase.co"');
  console.log('  export SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"');
  console.log('  npx tsx scripts/seed-supabase.ts\n');
  console.log('Alternatively, you can copy and paste the ready-to-run SQL file:');
  console.log('  supabase/schema.sql');
  console.log('directly into your Supabase Dashboard -> SQL Editor (1-click execution).\n');
  process.exit(0);
}

const supabase = createClient(url, key);

async function main() {
  console.log(`\nConnecting to Supabase at: ${url}...`);

  // Test connection to site_content
  const { data: testData, error: testError } = await supabase.from('site_content').select('count', { count: 'exact', head: true });
  if (testError) {
    console.error('❌ Connection error:', testError.message);
    console.log('\nMake sure you have executed "supabase/schema.sql" in your Supabase SQL Editor first to create the tables!');
    process.exit(1);
  }

  console.log('✅ Connected successfully to Supabase!');

  // Seed Admin
  const adminEmail = 'graphic@dronafoundation.edu.in';
  const { error: adminError } = await supabase.from('admins').upsert({
    id: 'admin_root',
    username: adminEmail,
    password_hash: '1524e93fb2ffaa9d0dcaea21ffae10c97828c4601369eb96ea20f01a39d48b11cf746b199e846efb7fe2b9f33b1e3e0e7a2b0051e51b32d56a310a0fc4aeecda',
    salt: '23d463b361bb53a5c711a141bdf0d9ce',
    name: 'Skill School Admin',
    role: 'superadmin'
  }, { onConflict: 'username' });

  if (adminError) {
    console.error('Warning seeding admin:', adminError.message);
  } else {
    console.log(`✅ Administrator ready: ${adminEmail}`);
  }

  console.log('\n🎉 Supabase database is initialized and ready for deployment!\n');
}

main().catch((err) => {
  console.error('Execution failed:', err);
  process.exit(1);
});
