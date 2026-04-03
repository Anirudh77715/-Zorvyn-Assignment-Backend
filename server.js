// ─── Server Entry Point ─────────────────────────────────────────────────────

require('dotenv').config();

const app = require('./src/app');
const { initializeDatabase } = require('./src/config/database');

// Initialize the database (create tables + seed admin)
initializeDatabase();

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`\n🚀 Finance API server running on http://localhost:${PORT}`);
  console.log(`   Health check: http://localhost:${PORT}/api/health\n`);
});
