import { useState, useEffect, useRef, useCallback } from 'react';
import axios from '../api/axios';

export function useChat() {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [user, setUser] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [currentConversation, setCurrentConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [initializing, setInitializing] = useState(!!localStorage.getItem('token'));
  const messagesEndRef = useRef(null);
  const messagesContainerRef = useRef(null);
  const messagePollingRef = useRef(null);
  const conversationPollingRef = useRef(null);
  const heartbeatRef = useRef(null);
  const isNearBottomRef = useRef(true);
  const currentConversationRef = useRef(null);

  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      fetchCurrentUser();
    } else {
      setInitializing(false);
    }
  }, [token]);

  useEffect(() => {
    currentConversationRef.current = currentConversation;
  }, [currentConversation]);

  const fetchCurrentUser = async () => {
    try {
      const res = await axios.get('/auth/me');
      setUser(res.data.user);
    } catch (err) {
      if (err.response?.status === 401) handleLogout();
    } finally {
      setInitializing(false);
    }
  };

  const fetchConversations = useCallback(async () => {
    if (!token) return [];
    try {
      const res = await axios.get('/conversations');
      setConversations(res.data);
      return res.data;
    } catch (err) {
      console.error('Failed to load conversations', err);
      return [];
    }
  }, [token]);

  const markSeen = useCallback(async (conversationId) => {
    if (!conversationId || !token) return;
    try {
      await axios.post(`/messages/${conversationId}/seen`);
    } catch (_) { }
  }, [token]);

  const fetchMessages = useCallback(async (scrollToBottom = false) => {
    const convId = currentConversationRef.current?.id;
    if (!convId || !token) return;
    
    try {
      const res = await axios.get(`/messages/${convId}`);
      setMessages(res.data);
      markSeen(convId);
      
      if (isNearBottomRef.current || scrollToBottom) {
        setTimeout(() => {
          messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        }, 50);
      }
    } catch (err) {
      console.error('Failed to load messages', err);
    }
  }, [token, markSeen]);

  const sendHeartbeat = useCallback(async () => {
    if (!token) return;
    try {
      await axios.get('/auth/me');
    } catch (_) { }
  }, [token]);

  const handleScroll = useCallback((e) => {
    const container = e.target;
    if (!container) return;
    const { scrollTop, scrollHeight, clientHeight } = container;
    isNearBottomRef.current = scrollHeight - scrollTop - clientHeight < 100;
  }, []);

  const scrollToBottom = useCallback(() => {
    isNearBottomRef.current = true;
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 50);
  }, []);

  // Fetch conversations on login
  useEffect(() => {
    if (user && token) fetchConversations();
  }, [user, token, fetchConversations]);

  // Fetch messages when conversation changes
  useEffect(() => {
    if (currentConversation && token) {
      isNearBottomRef.current = true;
      fetchMessages(true);
    }
  }, [currentConversation?.id, token]);

  // Poll for new messages every 2 seconds
  useEffect(() => {
    if (currentConversation && token) {
      messagePollingRef.current = setInterval(() => fetchMessages(false), 2000);
      return () => {
        if (messagePollingRef.current) clearInterval(messagePollingRef.current);
      };
    }
  }, [currentConversation?.id, token, fetchMessages]);

  // Poll for conversation list updates every 2 seconds (for sidebar)
  useEffect(() => {
    if (token && user) {
      conversationPollingRef.current = setInterval(() => fetchConversations(), 2000);
      return () => {
        if (conversationPollingRef.current) clearInterval(conversationPollingRef.current);
      };
    }
  }, [token, user, fetchConversations]);

  // Heartbeat for last_seen every 60 seconds
  useEffect(() => {
    if (token && user) {
      sendHeartbeat();
      heartbeatRef.current = setInterval(sendHeartbeat, 60000);
      return () => {
        if (heartbeatRef.current) clearInterval(heartbeatRef.current);
      };
    }
  }, [token, user, sendHeartbeat]);

  const handleLogin = (newToken, userData) => {
    setToken(newToken);
    setUser(userData);
    localStorage.setItem('token', newToken);
    axios.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;
  };

  const handleLogout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('token');
    delete axios.defaults.headers.common['Authorization'];
    setConversations([]);
    setCurrentConversation(null);
    setMessages([]);
    if (messagePollingRef.current) clearInterval(messagePollingRef.current);
    if (conversationPollingRef.current) clearInterval(conversationPollingRef.current);
    if (heartbeatRef.current) clearInterval(heartbeatRef.current);
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !currentConversation || !token) return;

    const content = newMessage.trim();
    setNewMessage('');

    const tempMsg = {
      id: Date.now(),
      content,
      created_at: new Date().toISOString(),
      user_id: user.id,
      username: user.username,
      seen_count: 0,
      total_participants: 2,
      temp: true,
    };
    setMessages(prev => [...prev, tempMsg]);
    scrollToBottom();

    try {
      const res = await axios.post('/messages', {
        conversationId: currentConversation.id,
        content,
      });
      setMessages(prev => prev.map(m => (m.temp ? { ...res.data, temp: false } : m)));
      fetchConversations();
    } catch (err) {
      console.error('Failed to send message', err);
      setMessages(prev => prev.filter(m => !m.temp));
    }
  };

  const createConversation = async ({ type, name, participantIds }) => {
    setLoading(true);
    try {
      const res = await axios.post('/conversations', {
        type,
        name: type === 'group' ? name : null,
        participantIds,
      });
      const updatedConvs = await fetchConversations();
      if (res.data.conversationId) {
        const newConv = (updatedConvs || conversations).find(c => c.id === res.data.conversationId);
        if (newConv) setCurrentConversation(newConv);
      }
      return true;
    } catch (err) {
      throw new Error(err.response?.data?.error || 'Failed to create conversation');
    } finally {
      setLoading(false);
    }
  };

  const addMemberToGroup = async (conversationId, userIdToAdd) => {
    try {
      await axios.post(`/conversations/${conversationId}/add`, { userIdToAdd });
      await fetchConversations();
      if (currentConversation?.id === conversationId) {
        const res = await axios.get('/conversations');
        const updated = res.data.find(c => c.id === conversationId);
        if (updated) setCurrentConversation(updated);
      }
      return true;
    } catch (err) {
      throw new Error(err.response?.data?.error || 'Failed to add member');
    }
  };

  const clearChat = async (conversationId) => {
    try {
      await axios.delete(`/messages/conversation/${conversationId}`);
      setMessages([]);
      await fetchConversations();
      return true;
    } catch (err) {
      throw new Error(err.response?.data?.error || 'Failed to clear chat');
    }
  };

  const searchUsers = async (query) => {
    if (!query || query.trim().length < 1) return [];
    try {
      const res = await axios.get(`/auth/search?q=${encodeURIComponent(query.trim())}`);
      return res.data;
    } catch (err) {
      console.error('User search failed', err);
      return [];
    }
  };

  const getContacts = async () => {
    try {
      const res = await axios.get('/auth/contacts');
      return res.data;
    } catch (err) {
      console.error('Failed to fetch contacts', err);
      return [];
    }
  };

  const getAllUsers = async () => {
    try {
      const res = await axios.get('/auth/users');
      return res.data;
    } catch (err) {
      console.error('Failed to fetch users', err);
      return [];
    }
  };

  const getConversationName = (conv) => {
    if (!conv) return 'Chat';
    if (conv.type === 'group') return conv.name;
    if (!conv.participants || !user) return 'Chat';
    const others = conv.participants.filter(p => p.id !== user.id);
    return others[0]?.username || 'Chat';
  };

  const getConversationInitial = (conv) => {
    if (conv.type === 'group') return '👥';
    if (!conv.participants || !user) return '?';
    const others = conv.participants.filter(p => p.id !== user.id);
    if (others.length === 0) return conv.name?.[0] || 'C';
    return others[0]?.username?.[0]?.toUpperCase() || 'U';
  };

  return {
    token, user, conversations, currentConversation, messages,
    newMessage, setNewMessage, loading, initializing, 
    messagesEndRef, messagesContainerRef,
    handleLogin, handleLogout, sendMessage, createConversation,
    setCurrentConversation, getConversationName, getConversationInitial,
    searchUsers, getContacts, getAllUsers,
    addMemberToGroup, clearChat, handleScroll, scrollToBottom,
  };
}
