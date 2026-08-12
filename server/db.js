const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');

const dataDirectory = path.join(__dirname, '../data');
if (!fs.existsSync(dataDirectory)) {
  fs.mkdirSync(dataDirectory, { recursive: true });
}

const dbPath = path.join(dataDirectory, 'property-transactions.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Failed to open SQLite database:', err);
    process.exit(1);
  }
});

db.serialize(() => {
  db.run('PRAGMA foreign_keys = ON');

  db.run(`
    CREATE TABLE IF NOT EXISTS Property (
      PropertyID INTEGER PRIMARY KEY AUTOINCREMENT,
      Address TEXT NOT NULL,
      OwnerName TEXT NOT NULL
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS YearTable (
      YearID INTEGER PRIMARY KEY AUTOINCREMENT,
      PropertyID INTEGER NOT NULL,
      CalendarYear INTEGER NOT NULL,
      FOREIGN KEY(PropertyID) REFERENCES Property(PropertyID) ON DELETE CASCADE
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS MonthTable (
      MonthID INTEGER PRIMARY KEY AUTOINCREMENT,
      YearID INTEGER NOT NULL,
      MonthNumber INTEGER NOT NULL CHECK(MonthNumber >= 1 AND MonthNumber <= 12),
      FOREIGN KEY(YearID) REFERENCES YearTable(YearID) ON DELETE CASCADE
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS TransactionTable (
      TransactionID INTEGER PRIMARY KEY AUTOINCREMENT,
      MonthID INTEGER NOT NULL,
      Amount REAL NOT NULL,
      TransactionDate TEXT NOT NULL,
      Description TEXT,
      Attachments TEXT,
      FOREIGN KEY(MonthID) REFERENCES MonthTable(MonthID) ON DELETE CASCADE
    )
  `);
});

module.exports = db;
