// server.js - Persistent Fintech Backend v3.0
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = 'fintech-super-secret-key';

app.use(cors());
app.use(express.json());

// --- Helper Functions ---

const seedDatabase = () => {
    const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get();
    if (userCount.count === 0) {
        console.log('🌱 Seeding database with demo data...');
        const hashedPassword = bcrypt.hashSync('demo123', 10);
        
        const insertUser = db.prepare('INSERT INTO users (name, email, password, avatar) VALUES (?, ?, ?, ?)');
        const result = insertUser.run('Demo User', 'demo@example.com', hashedPassword, 'https://ui-avatars.com/api/?name=Demo+User&background=6366f1&color=fff');
        const userId = result.lastInsertRowid;

        const insertAcc = db.prepare('INSERT INTO accounts (userId, type, balance, color, icon) VALUES (?, ?, ?, ?, ?)');
        insertAcc.run(userId, 'Savings Account', 25000.75, '#6366f1', '💰');
        insertAcc.run(userId, 'Investment Porfolio', 12400.00, '#10b981', '📈');

        const insertTx = db.prepare('INSERT INTO transactions (userId, accId, merchant, category, amount, date) VALUES (?, ?, ?, ?, ?, ?)');
        const now = new Date();
        insertTx.run(userId, 1, 'Coffee Shop', 'Food', -12.50, new Date(now - 10000000).toISOString());
        insertTx.run(userId, 1, 'Tech Store', 'Shopping', -850.00, new Date(now - 80000000).toISOString());
        insertTx.run(userId, 1, 'Salary Credit', 'Income', 5000.00, new Date(now - 200000000).toISOString());

        const insertGoal = db.prepare('INSERT INTO goals (userId, name, target, current, deadline) VALUES (?, ?, ?, ?, ?)');
        insertGoal.run(userId, 'New MacBook Pro', 2500, 850, '2026-10-15');
        insertGoal.run(userId, 'Europe Trip', 5000, 1200, '2027-04-20');
    }
};

seedDatabase();

// --- Auth Routes ---

app.post('/api/register', async (req, res) => {
    const { name, email, password } = req.body;
    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const avatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=random`;
        
        const info = db.prepare('INSERT INTO users (name, email, password, avatar) VALUES (?, ?, ?, ?)').run(name, email, hashedPassword, avatar);
        const userId = info.lastInsertRowid;
        
        // Auto create primary account
        db.prepare('INSERT INTO accounts (userId, type, balance, color, icon) VALUES (?, ?, ?, ?, ?)').run(userId, 'Main Savings', 1000, '#6366f1', '💰');
        
        res.status(201).json({ success: true, userId });
    } catch (err) {
        res.status(400).json({ error: 'Email already exists or invalid data' });
    }
});

app.post('/api/login', async (req, res) => {
    const { email, password } = req.body;
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!user || !(await bcrypt.compare(password, user.password))) {
        return res.status(401).json({ error: 'Invalid credentials' });
    }
    const token = jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: '1d' });
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, avatar: user.avatar } });
});

// --- Dashboard Summary ---

app.get('/api/summary/:userId', (req, res) => {
    const userId = req.params.userId;
    
    const accounts = db.prepare('SELECT * FROM accounts WHERE userId = ?').all(userId);
    const transactions = db.prepare('SELECT * FROM transactions WHERE userId = ? ORDER BY date DESC LIMIT 5').all(userId);
    const goals = db.prepare('SELECT * FROM goals WHERE userId = ?').all(userId);
    
    const totalBalance = accounts.reduce((sum, acc) => sum + acc.balance, 0);
    
    res.json({ accounts, totalBalance, recentTransactions: transactions, goals });
});

// --- Transactions & Transfers ---

app.get('/api/transactions/:userId', (req, res) => {
    const txs = db.prepare('SELECT * FROM transactions WHERE userId = ? ORDER BY date DESC').all(req.params.userId);
    res.json({ transactions: txs });
});

app.post('/api/transfer', (req, res) => {
    const { userId, fromAccountId, to, category, amount } = req.body;
    
    const acc = db.prepare('SELECT * FROM accounts WHERE id = ? AND userId = ?').get(fromAccountId, userId);
    if (!acc || acc.balance < amount) return res.status(400).json({ error: 'Insufficient funds' });

    // Transactional Update (Simple)
    const updateBalance = db.prepare('UPDATE accounts SET balance = balance - ? WHERE id = ?');
    const recordTx = db.prepare('INSERT INTO transactions (userId, accId, merchant, category, amount) VALUES (?, ?, ?, ?, ?)');
    
    const runTransaction = db.transaction(() => {
        updateBalance.run(amount, fromAccountId);
        recordTx.run(userId, fromAccountId, to, category, -amount);
    });
    
    runTransaction();
    res.json({ success: true });
});

app.post('/api/goals', (req, res) => {
    const { userId, name, target, deadline } = req.body;
    try {
        db.prepare('INSERT INTO goals (userId, name, target, current, deadline) VALUES (?, ?, ?, ?, ?)').run(userId, name, target, 0, deadline);
        res.status(201).json({ success: true });
    } catch (err) {
        res.status(500).json({ error: 'Failed to create goal' });
    }
});

// --- Maintenance ---
app.listen(PORT, () => console.log(`Smart Banking API 3.0 (SQLite) running on port ${PORT}`));
