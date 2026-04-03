// ─── Seed Script ────────────────────────────────────────────────────────────
// Populates the database with sample users and financial records for testing.
// Run: npm run seed

require('dotenv').config();

const bcrypt = require('bcryptjs');
const { db, initializeDatabase } = require('./src/config/database');

initializeDatabase();

console.log('🌱 Seeding database...\n');

// ── Create sample users ─────────────────────────────────────────────────────
const users = [
  { username: 'analyst1', email: 'analyst@example.com', password: bcrypt.hashSync('analyst123', 10), role: 'analyst' },
  { username: 'viewer1',  email: 'viewer@example.com',  password: bcrypt.hashSync('viewer123', 10),  role: 'viewer' },
];

const insertUser = db.prepare('INSERT OR IGNORE INTO users (username, email, password, role) VALUES (?, ?, ?, ?)');

for (const u of users) {
  insertUser.run(u.username, u.email, u.password, u.role);
}

console.log('✔ Sample users created:');
console.log('  admin    / admin123    (role: admin)');
console.log('  analyst1 / analyst123  (role: analyst)');
console.log('  viewer1  / viewer123   (role: viewer)\n');

// ── Create sample financial records ─────────────────────────────────────────
const categories = {
  income:  ['Salary', 'Freelance', 'Investment', 'Bonus', 'Refund'],
  expense: ['Rent', 'Groceries', 'Utilities', 'Transport', 'Entertainment', 'Healthcare', 'Education']
};

const records = [];

// Generate 30 sample records across the last 6 months
for (let i = 0; i < 30; i++) {
  const type = Math.random() > 0.4 ? 'income' : 'expense';
  const cats = categories[type];
  const category = cats[Math.floor(Math.random() * cats.length)];

  // Random date in last 6 months
  const daysAgo = Math.floor(Math.random() * 180);
  const date = new Date(Date.now() - daysAgo * 86400000);
  const dateStr = date.toISOString().split('T')[0];

  // Random amount
  const amount = type === 'income'
    ? Math.round((Math.random() * 5000 + 500) * 100) / 100
    : Math.round((Math.random() * 2000 + 50) * 100) / 100;

  const descriptions = {
    Salary: 'Monthly salary payment',
    Freelance: 'Freelance project payment',
    Investment: 'Stock dividend payout',
    Bonus: 'Quarterly performance bonus',
    Refund: 'Product return refund',
    Rent: 'Monthly apartment rent',
    Groceries: 'Weekly grocery shopping',
    Utilities: 'Electricity and water bill',
    Transport: 'Monthly transit pass',
    Entertainment: 'Movie tickets and subscriptions',
    Healthcare: 'Doctor visit and medication',
    Education: 'Online course subscription'
  };

  records.push({
    user_id: 1, // admin created them
    amount,
    type,
    category,
    date: dateStr,
    description: descriptions[category] || `${type} - ${category}`
  });
}

const insertRecord = db.prepare(
  'INSERT INTO records (user_id, amount, type, category, date, description) VALUES (?, ?, ?, ?, ?, ?)'
);

const insertMany = db.transaction((records) => {
  for (const r of records) {
    insertRecord.run(r.user_id, r.amount, r.type, r.category, r.date, r.description);
  }
});

insertMany(records);

console.log(`✔ ${records.length} sample financial records created.\n`);
console.log('🎉 Seeding complete! Start the server with: npm run dev');
