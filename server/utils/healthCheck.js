const config = require('../config/env');
const db = require('../services/dbService');

async function runHealthCheck() {
  console.log('--- CertifyFlow System Health Check ---');
  console.log(`Environment: ${config.env}`);
  console.log(`Port: ${config.port}`);
  console.log(`App Name: ${config.appName}`);

  try {
    const settings = await db.getSettings();
    console.log('✔ JSON Database Connection: PASSED');
    console.log(`  Organization Name: ${settings.orgName}`);
  } catch (err) {
    console.error('❌ JSON Database Connection: FAILED', err.message);
    process.exit(1);
  }

  console.log('--- Health Check Complete: OK ---');
}

if (require.main === module) {
  runHealthCheck();
}

module.exports = runHealthCheck;
