// Simple script to clear email template cache
const { clearEmailCache, clearEmailRedisCache } = require('./src/processors/renderEmailTemplate');

async function clearCache() {
  try {
    console.log('Clearing in-memory template cache...');
    clearEmailCache();
    
    console.log('Clearing Redis template cache...');
    await clearEmailRedisCache();
    
    console.log('✅ Template cache cleared successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error clearing cache:', error);
    process.exit(1);
  }
}

clearCache();
