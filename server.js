// server.js
const express = require('express');
const mysql = require('mysql2');
const bodyParser = require('body-parser');
const cors = require('cors');
const bcrypt = require('bcrypt');

const app = express();
app.use(cors());
app.use(bodyParser.json());

// ------------------------
// MySQL Connection
// ------------------------
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '', // agar password hai to yahan daal dena
    database: 'final_project_web'
});

db.connect(err => {
    if(err) console.log('DB Connection Error:', err);
    else console.log('Database connected!');
});

// ------------------------
// Tables Creation
// ------------------------

// Feedback Table
const createFeedbackTable = `
CREATE TABLE IF NOT EXISTS feedback (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    message TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);`;
db.query(createFeedbackTable, (err) => {
    if(err) console.log('Feedback table error:', err);
    else console.log('Feedback table ready');
});

// Users Table
const createUsersTable = `
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);`;
db.query(createUsersTable, (err) => {
    if(err) console.log('Users table error:', err);
    else console.log('Users table ready');
});

// ------------------------
// Routes
// ------------------------

// 1️⃣ Feedback Submission
app.post('/feedback', (req, res) => {
    const { name, message } = req.body;
    if(!name || !message) return res.status(400).send({error: 'All fields required'});

    const sql = 'INSERT INTO feedback (name, message) VALUES (?, ?)';
    db.query(sql, [name, message], (err, result) => {
        if(err){
            console.log('Feedback Insert Error:', err);
            return res.status(500).send({error: 'Database error'});
        }
        res.send({message: 'Feedback submitted successfully!'});
    });
});

// 2️⃣ User Registration
app.post('/register', async (req, res) => {
    try {
        const { username, password } = req.body;
        if(!username || !password) return res.status(400).send({error: 'All fields required'});

        // Check if username exists
        const [rows] = await db.promise().query('SELECT * FROM users WHERE username = ?', [username]);
        if(rows.length > 0) return res.status(400).send({error: 'Username already exists'});

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Insert user
        await db.promise().query('INSERT INTO users (username, password) VALUES (?, ?)', [username, hashedPassword]);

        res.send({message: 'Registration successful!'});
    } catch(err) {
        console.error('Register Error:', err);
        res.status(500).send({error: 'Server error during registration'});
    }
});

// 3️⃣ User Login
app.post('/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        if(!username || !password) return res.status(400).send({error: 'All fields required'});

        const [rows] = await db.promise().query('SELECT * FROM users WHERE username = ?', [username]);
        if(rows.length === 0) return res.status(400).send({error: 'Invalid username or password'});

        const user = rows[0];
        const match = await bcrypt.compare(password, user.password);

        if(!match) return res.status(400).send({error: 'Invalid username or password'});

        res.send({message: 'Login successful!'});
    } catch(err) {
        console.error('Login Error:', err);
        res.status(500).send({error: 'Server error during login'});
    }
});

// ------------------------
// Start Server
// ------------------------
const PORT = 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
