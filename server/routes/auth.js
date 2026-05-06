const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

const router = express.Router();

// Add this middleware function here
const authenticate = (req, res, next) => {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'No token provided' });
    }
    
    const token = authHeader.split(' ')[1];
    
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded;
        next();
    } catch (err) {
        return res.status(401).json({ error: 'Invalid or expired token' });
    }
};

// Register
router.post('/register', async (req, res) => {
    const { username, email, password } = req.body;
    
    // Validation
    if (!username || !email || !password) {
        return res.status(400).json({ error: 'All fields required' });
    }
    
    if (password.length < 6) {
        return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }
    
    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        
        const result = await pool.query(
            `INSERT INTO users (username, email, password_hash) 
             VALUES ($1, $2, $3) 
             RETURNING id, username, email`,
            [username, email, hashedPassword]
        );
        
        const user = result.rows[0];
        const token = jwt.sign(
            { id: user.id, username: user.username },
            process.env.JWT_SECRET,
            { expiresIn: '7d' }
        );
        
        res.status(201).json({ token, user });
    } catch (err) {
        if (err.code === '23505') {
            res.status(400).json({ error: 'Username or email already exists' });
        } else {
            console.error(err);
            res.status(500).json({ error: 'Server error' });
        }
    }
});

// Login
router.post('/login', async (req, res) => {
    const { username, password } = req.body;
    
    try {
        const result = await pool.query(
            'SELECT id, username, email, password_hash FROM users WHERE username = $1',
            [username]
        );
        
        if (result.rows.length === 0) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }
        
        const user = result.rows[0];
        const isValid = await bcrypt.compare(password, user.password_hash);
        
        if (!isValid) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }
        
        // Update last seen
        await pool.query(
            'UPDATE users SET last_seen = CURRENT_TIMESTAMP WHERE id = $1',
            [user.id]
        );
        
        const token = jwt.sign(
            { id: user.id, username: user.username },
            process.env.JWT_SECRET,
            { expiresIn: '7d' }
        );
        
        res.json({
            token,
            user: {
                id: user.id,
                username: user.username,
                email: user.email
            }
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

// Get current user
router.get('/me', authenticate, async (req, res) => {
    try {
        // Update last_seen for online status tracking
        await pool.query(
            'UPDATE users SET last_seen = CURRENT_TIMESTAMP WHERE id = $1',
            [req.user.id]
        );
        
        const result = await pool.query(
            'SELECT id, username, email, created_at FROM users WHERE id = $1',
            [req.user.id]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }
        
        res.json({ user: result.rows[0] });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

// Search users by username (for creating new chats)
router.get('/search', authenticate, async (req, res) => {
    const { q } = req.query;
    const currentUserId = req.user.id;
    
    if (!q || q.trim().length < 1) {
        return res.json([]);
    }
    
    try {
        const result = await pool.query(
            `SELECT id, username, email, last_seen,
                CASE WHEN last_seen > NOW() - INTERVAL '5 minutes' THEN true ELSE false END as is_online
             FROM users
             WHERE username ILIKE $1 AND id != $2
             ORDER BY is_online DESC, last_seen DESC
             LIMIT 20`,
            [`%${q.trim()}%`, currentUserId]
        );
        
        res.json(result.rows.map(u => ({
            id: u.id,
            username: u.username,
            email: u.email,
            is_online: u.is_online,
            last_seen: u.last_seen
        })));
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Search failed' });
    }
});

// Get users from existing conversations (for group member selection)
router.get('/contacts', authenticate, async (req, res) => {
    const currentUserId = req.user.id;
    
    try {
        // Get all users the current user has chatted with
        const result = await pool.query(
            `SELECT DISTINCT u.id, u.username, u.email, u.last_seen,
                CASE WHEN u.last_seen > NOW() - INTERVAL '5 minutes' THEN true ELSE false END as is_online
             FROM users u
             JOIN participants p1 ON u.id = p1.user_id
             JOIN participants p2 ON p1.conversation_id = p2.conversation_id
             WHERE p2.user_id = $1 
               AND u.id != $1
             ORDER BY is_online DESC, u.last_seen DESC`,
            [currentUserId]
        );
        
        res.json(result.rows.map(u => ({
            id: u.id,
            username: u.username,
            email: u.email,
            is_online: u.is_online,
            last_seen: u.last_seen
        })));
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch contacts' });
    }
});

// Get all users except current user (for group member selection - fallback)
router.get('/users', authenticate, async (req, res) => {
    const currentUserId = req.user.id;
    
    try {
        const result = await pool.query(
            `SELECT id, username, email, last_seen,
                CASE WHEN last_seen > NOW() - INTERVAL '5 minutes' THEN true ELSE false END as is_online
             FROM users
             WHERE id != $1
             ORDER BY is_online DESC, last_seen DESC
             LIMIT 100`,
            [currentUserId]
        );
        
        res.json(result.rows.map(u => ({
            id: u.id,
            username: u.username,
            email: u.email,
            is_online: u.is_online,
            last_seen: u.last_seen
        })));
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch users' });
    }
});

module.exports = router;