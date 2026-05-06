const express = require('express');
const pool = require('../config/db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// Get all conversations for the logged-in user
router.get('/', authenticate, async (req, res) => {
    const userId = req.user.id;
    
    try {
        const result = await pool.query(
            `SELECT 
                c.id, 
                c.type, 
                c.name,
                c.created_at,
                (
                    SELECT json_agg(json_build_object('id', u.id, 'username', u.username, 'avatar_url', u.avatar_url))
                    FROM participants p
                    JOIN users u ON p.user_id = u.id
                    WHERE p.conversation_id = c.id
                ) as participants,
                (
                    SELECT json_build_object('content', m.content, 'created_at', m.created_at, 'username', u2.username)
                    FROM messages m
                    JOIN users u2 ON m.user_id = u2.id
                    WHERE m.conversation_id = c.id 
                    AND m.deleted_at IS NULL
                    ORDER BY m.created_at DESC 
                    LIMIT 1
                ) as last_message
            FROM conversations c
            JOIN participants p ON c.id = p.conversation_id
            WHERE p.user_id = $1
            ORDER BY (
                SELECT created_at FROM messages 
                WHERE conversation_id = c.id 
                AND deleted_at IS NULL
                ORDER BY created_at DESC 
                LIMIT 1
            ) DESC NULLS LAST`,
            [userId]
        );
        
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch conversations' });
    }
});


// Create a new conversation
router.post('/', authenticate, async (req, res) => {
    const { type, name, participantIds } = req.body;
    const userId = req.user.id;
    
    if (type === 'private') {
        // Private chat: exactly 2 participants (including current user)
        if (!participantIds || participantIds.length !== 1) {
            return res.status(400).json({ error: 'Private chat needs exactly 1 other user' });
        }
        
        // Check if private chat already exists
        const existing = await pool.query(
            `SELECT c.id FROM conversations c
             JOIN participants p1 ON c.id = p1.conversation_id
             JOIN participants p2 ON c.id = p2.conversation_id
             WHERE c.type = 'private' 
             AND p1.user_id = $1 
             AND p2.user_id = $2`,
            [userId, participantIds[0]]
        );
        
        if (existing.rows.length > 0) {
            return res.json({ conversationId: existing.rows[0].id, exists: true });
        }
        
        // Create new private conversation
        const convResult = await pool.query(
            'INSERT INTO conversations (type) VALUES ($1) RETURNING id',
            ['private']
        );
        
        const conversationId = convResult.rows[0].id;
        
        // Add participants
        await pool.query(
            'INSERT INTO participants (conversation_id, user_id) VALUES ($1, $2), ($1, $3)',
            [conversationId, userId, participantIds[0]]
        );
        
        res.status(201).json({ conversationId });
        
    } else if (type === 'group') {
        // Group chat: need name and at least 1 other participant
        if (!name || !participantIds || participantIds.length < 1) {
            return res.status(400).json({ error: 'Group needs name and at least 1 member' });
        }
        
        const convResult = await pool.query(
            'INSERT INTO conversations (type, name, created_by) VALUES ($1, $2, $3) RETURNING id',
            ['group', name, userId]
        );
        
        const conversationId = convResult.rows[0].id;
        
        // Add creator as participant
        await pool.query(
            'INSERT INTO participants (conversation_id, user_id) VALUES ($1, $2)',
            [conversationId, userId]
        );
        
        // Add other participants
        for (const participantId of participantIds) {
            await pool.query(
                'INSERT INTO participants (conversation_id, user_id) VALUES ($1, $2)',
                [conversationId, participantId]
            );
        }
        
        res.status(201).json({ conversationId });
    } else {
        res.status(400).json({ error: 'Invalid conversation type' });
    }
});

// Add user to group
router.post('/:conversationId/add', authenticate, async (req, res) => {
    const { conversationId } = req.params;
    const { userIdToAdd } = req.body;
    const currentUserId = req.user.id;
    
    try {
        // Check if current user is in the group
        const isMember = await pool.query(
            'SELECT 1 FROM participants WHERE conversation_id = $1 AND user_id = $2',
            [conversationId, currentUserId]
        );
        
        if (isMember.rows.length === 0) {
            return res.status(403).json({ error: 'You are not in this group' });
        }
        
        // Add new user
        await pool.query(
            'INSERT INTO participants (conversation_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
            [conversationId, userIdToAdd]
        );
        
        res.json({ message: 'User added to group' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to add user' });
    }
});

module.exports = router;