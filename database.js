// database.js - Persistent SQLite configuration
const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, 'banking.db'));

// Initialize Schemas
const initDb = () => {
    // Users table
    db.prepare(`
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            avatar TEXT
        )
    `).run();

    // Accounts table
    db.prepare(`
        CREATE TABLE IF NOT EXISTS accounts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            userId INTEGER NOT NULL,
            type TEXT NOT NULL,
            balance REAL DEFAULT 0,
            color TEXT,
            icon TEXT,
            FOREIGN KEY (userId) REFERENCES users(id)
        )
    `).run();

    // Transactions table
    db.prepare(`
        CREATE TABLE IF NOT EXISTS transactions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            userId INTEGER NOT NULL,
            accId INTEGER NOT NULL,
            merchant TEXT,
            category TEXT,
            amount REAL NOT NULL,
            date TEXT DEFAULT CURRENT_TIMESTAMP,
            status TEXT DEFAULT 'Completed',
            FOREIGN KEY (userId) REFERENCES users(id),
            FOREIGN KEY (accId) REFERENCES accounts(id)
        )
    `).run();

    // Goals table
    db.prepare(`
        CREATE TABLE IF NOT EXISTS goals (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            userId INTEGER NOT NULL,
            name TEXT NOT NULL,
            target REAL NOT NULL,
            current REAL DEFAULT 0,
            deadline TEXT,
            FOREIGN KEY (userId) REFERENCES users(id)
        )
    `).run();
};

initDb();

module.exports = db;
