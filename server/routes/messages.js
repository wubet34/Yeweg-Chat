const express = require('express');
const pool = require('../config/db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// GET messages for a conversation — includes seen_count + total_participants
router.get('/:conversationId', authenticate, async (req, res) => {
    const { conversationId } = req.params;
    const userId = req.user.id;

    try {
        const isMember = await pool.query(
            'SELECT 1 FROM participants WHERE conversation_id = $1 AND user_id = $2',
            [conversationId, userId]
        );
        if (isMember.rows.length === 0) {
            return res.status(403).json({ error: 'You are not in this conversation' });
        }

        const result = await pool.query(
            `SELECT
                m.id,
                m.content,
                m.created_at,
                m.user_id,
                u.username,
                -- how many OTHER participants have read this message
                (
                    SELECT COUNT(*)::int
                    FROM message_reads mr
                    WHERE mr.message_id = m.id
                      AND mr.user_id != m.user_id
                ) AS seen_count,
                -- total participants minus the sender
                (
                    SELECT COUNT(*)::int - 1
                    FROM participants p2
                    WHERE p2.conversation_id = m.conversation_id
                ) AS total_participants
             FROM messages m
             JOIN users u ON m.user_id = u.id
             WHERE m.conversation_id = $1
               AND m.deleted_at IS NULL
             ORDER BY m.created_at ASC
             LIMIT 200`,
            [conversationId]
        );

        res.json(result.rows);
    } catch (err) {
        console.error('GET MESSAGES ERROR:', err);
        res.status(500).json({ error: 'Failed to fetch messages' });
    }
});

// POST mark all messages in a conversation as seen by the current user
router.post('/:conversationId/seen', authenticate, async (req, res) => {
    const { conversationId } = req.params;
    const userId = req.user.id;

    try {
        const isMember = await pool.query(
            'SELECT 1 FROM participants WHERE conversation_id = $1 AND user_id = $2',
            [conversationId, userId]
        );
        if (isMember.rows.length === 0) {
            return res.status(403).json({ error: 'Not a member' });
        }

        // Insert a read record for every message in this conversation
        // that was NOT sent by the current user and not already read
        await pool.query(
            `INSERT INTO message_reads (message_id, user_id)
             SELECT m.id, $2
             FROM messages m
             WHERE m.conversation_id = $1
               AND m.user_id != $2
               AND m.deleted_at IS NULL
               AND NOT EXISTS (
                   SELECT 1 FROM message_reads mr
                   WHERE mr.message_id = m.id AND mr.user_id = $2
               )
             ON CONFLICT DO NOTHING`,
            [conversationId, userId]
        );

        res.json({ ok: true });
    } catch (err) {
        console.error('MARK SEEN ERROR:', err);
        res.status(500).json({ error: 'Failed to mark as seen' });
    }
});

// POST send a message
router.post('/', authenticate, async (req, res) => {
    const { conversationId, content } = req.body;
    const userId = req.user.id;

    if (!content || content.trim() === '') {
        return res.status(400).json({ error: 'Message cannot be empty' });
    }
    if (content.length > 2000) {
        return res.status(400).json({ error: 'Message too long (max 2000 characters)' });
    }

    try {
        const isMember = await pool.query(
            'SELECT 1 FROM participants WHERE conversation_id = $1 AND user_id = $2',
            [conversationId, userId]
        );
        if (isMember.rows.length === 0) {
            return res.status(403).json({ error: 'You are not in this conversation' });
        }

        const result = await pool.query(
            `INSERT INTO messages (conversation_id, user_id, content)
             VALUES ($1, $2, $3)
             RETURNING id, content, created_at`,
            [conversationId, userId, content]
        );

        // Sender auto-reads their own message
        await pool.query(
            `INSERT INTO message_reads (message_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
            [result.rows[0].id, userId]
        );

        res.status(201).json({
            id: result.rows[0].id,
            content: result.rows[0].content,
            created_at: result.rows[0].created_at,
            user_id: userId,
            username: req.user.username,
            seen_count: 0,
            total_participants: 1, // will be refreshed by polling
        });
    } catch (err) {
        console.error('SEND MESSAGE ERROR:', err);
        res.status(500).json({ error: 'Failed to send message' });
    }
});

// DELETE message (soft delete)
router.delete('/:messageId', authenticate, async (req, res) => {
    const { messageId } = req.params;
    const userId = req.user.id;

    try {
        const result = await pool.query(
            `UPDATE messages SET deleted_at = CURRENT_TIMESTAMP
             WHERE id = $1 AND user_id = $2 RETURNING id`,
            [messageId, userId]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Message not found or not yours' });
        }
        res.json({ message: 'Message deleted' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to delete message' });
    }
});

// DELETE all messages in a conversation (clear chat)
router.delete('/conversation/:conversationId', authenticate, async (req, res) => {
    const { conversationId } = req.params;
    const userId = req.user.id;

    try {
        // Check if user is a member of this conversation
        const isMember = await pool.query(
            'SELECT 1 FROM participants WHERE conversation_id = $1 AND user_id = $2',
            [conversationId, userId]
        );
        
        if (isMember.rows.length === 0) {
            return res.status(403).json({ error: 'You are not in this conversation' });
        }

        // Soft delete all messages in this conversation
        await pool.query(
            `UPDATE messages SET deleted_at = CURRENT_TIMESTAMP
             WHERE conversation_id = $1 AND deleted_at IS NULL`,
            [conversationId]
        );

        res.json({ message: 'Chat cleared successfully' });
    } catch (err) {
        console.error('CLEAR CHAT ERROR:', err);
        res.status(500).json({ error: 'Failed to clear chat' });
    }
});

module.exports = router;
