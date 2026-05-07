import { useState, useEffect, useRef } from 'react';
import { Search, SquarePen, Sun, Moon, LogOut, MessageSquare, Trash2 } from 'lucide-react';
import { Avatar } from '../utils/avatar.jsx';
import logo from '../assets/logo.png'
import axios from '../api/axios';

export default function Sidebar({
  user, conversations, currentConversation, dark, onToggleDark,
  onSelectConversation, onLogout, onCreateChat, onShowProfile, getConversationName,
}) {
  const [search, setSearch] = useState('');
  const [onlineUsers, setOnlineUsers] = useState(new Set());
  const prevConversationsRef = useRef([]);

  // Fetch online status
  useEffect(() => {
    const fetchOnlineUsers = async () => {
      try {
        const res = await axios.get('/auth/contacts');
        const online = new Set(res.data.filter(u => u.is_online).map(u => u.id));
        setOnlineUsers(online);
      } catch (err) {
        console.error('Failed to fetch online users', err);
      }
    };

    fetchOnlineUsers();
    const interval = setInterval(fetchOnlineUsers, 5000);
    return () => clearInterval(interval);
  }, []);

  const filtered = conversations.filter(c =>
    getConversationName(c).toLowerCase().includes(search.toLowerCase())
  );

  // Sort: with messages first, cleared chats at bottom
  const sorted = [...filtered].sort((a, b) => {
    const aHasMessage = a.last_message?.content;
    const bHasMessage = b.last_message?.content;
    if (aHasMessage && !bHasMessage) return -1;
    if (!aHasMessage && bHasMessage) return 1;
    const aTime = a.last_message?.created_at ? new Date(a.last_message.created_at).getTime() : 0;
    const bTime = b.last_message?.created_at ? new Date(b.last_message.created_at).getTime() : 0;
    return bTime - aTime;
  });

  const isUserOnline = (conv) => {
    if (conv.type === 'group') return false;
    const otherUser = conv.participants?.find(p => p.id !== user?.id);
    return otherUser ? onlineUsers.has(otherUser.id) : false;
  };

  // Check if conversation has new message (not from current user and not currently selected)
  const hasNewMessage = (conv) => {
    if (currentConversation?.id === conv.id) return false;
    if (!conv.last_message?.content) return false;
    if (conv.last_message?.username === user?.username) return false;

    // Check if this is a new message compared to previous render
    const prevConv = prevConversationsRef.current.find(c => c.id === conv.id);
    if (!prevConv) return true;

    const prevTime = prevConv.last_message?.created_at;
    const currTime = conv.last_message?.created_at;

    return prevTime !== currTime;
  };

  // Update ref for next comparison
  useEffect(() => {
    prevConversationsRef.current = conversations;
  }, [conversations]);

  return (
    <div className="bg-sidebar flex flex-col h-full w-full overflow-hidden">
      {/* Header */}
      <div className="flex-shrink-0 px-3 sm:px-4 pt-4 pb-3">
        <div className="flex items-center justify-between mb-3 sm:mb-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg  flex items-center justify-center">
              
              <img src={logo} alt="" />
            </div>
            <span className="text-slate-900 dark:text-white font-bold text-base tracking-tight">Yewegbcha</span>
          </div>
          <div className="flex items-center gap-1">
            <button onClick={onToggleDark} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-white/6 transition">
              {dark ? <Sun className="w-4 h-4 text-slate-400" /> : <Moon className="w-4 h-4 text-slate-500" />}
            </button>
            <button onClick={onCreateChat} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-white/6 transition">
              <SquarePen className="w-4 h-4 text-slate-500 dark:text-slate-400" />
            </button>
          </div>
        </div>
        <div className="flex items-center gap-2.5 bg-slate-100 dark:bg-white/5 rounded-xl px-3 py-2 sm:py-2.5">
          <Search className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
          <input type="text" placeholder="Search conversations..." value={search} onChange={e => setSearch(e.target.value)} className="flex-1 bg-transparent text-slate-900 dark:text-white placeholder-slate-400 text-sm focus:outline-none" />
        </div>
      </div>

      {/* Conversation list */}
      <div className="flex-1 overflow-y-auto scroll-thin min-h-0 px-1.5 sm:px-2 pb-2">
        {sorted.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3 select-none">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-white/5 flex items-center justify-center">
              <MessageSquare className="w-6 h-6 text-slate-300 dark:text-slate-600" />
            </div>
            <p className="text-slate-400 dark:text-slate-500 text-sm text-center">{search ? 'No results found' : 'No conversations yet'}</p>
          </div>
        ) : (
          sorted.map(conv => {
            const isActive = currentConversation?.id === conv.id;
            const name = getConversationName(conv);
            const isCleared = !conv.last_message?.content;
            const isOnline = isUserOnline(conv);
            const time = conv.last_message?.created_at && !isCleared
              ? new Date(conv.last_message.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
              : null;

            return (
              <button key={conv.id} onClick={() => onSelectConversation(conv)} className={`w-full flex items-center gap-2.5 sm:gap-3 px-2.5 sm:px-3 py-2.5 sm:py-3 rounded-xl transition-all text-left group relative ${isActive ? 'bg-blue-50 dark:bg-blue-500/10' : 'hover:bg-slate-50 dark:hover:bg-white/4'}`}>
                {/* New message indicator */}
                {hasNewMessage(conv) && (
                  <span className="absolute left-1 top-1/2 -translate-y-1/2 w-2 h-2 bg-blue-500 rounded-full animate-pulse" />
                )}
                <div className="relative flex-shrink-0">
                  <Avatar name={name} size={10} />
                  {conv.type !== 'group' && (
                    <span className={`absolute -bottom-0.5 -right-0.5 w-2.5 sm:w-3 h-2.5 sm:h-3 rounded-full border-2 border-white dark:border-[#0b1220] ${isOnline ? 'bg-emerald-500 pulse-dot' : 'bg-slate-400'}`} />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1 mb-0.5">
                    <p className={`text-sm font-semibold truncate ${isActive ? 'text-blue-600 dark:text-blue-400' : 'text-slate-900 dark:text-slate-100'}`}>{name}</p>
                    {time && <span className={`text-[10px] flex-shrink-0 ${isActive ? 'text-blue-400' : 'text-slate-400'}`}>{time}</span>}
                  </div>
                  <p className={`text-xs truncate flex items-center gap-1 ${hasNewMessage(conv) ? 'text-slate-700 dark:text-slate-200 font-medium' : 'text-slate-400 dark:text-slate-500'}`}>
                    {isCleared ? (<><Trash2 className="w-3 h-3" /><span className="italic">Chat cleared</span></>) : (conv.last_message?.content || 'Start a conversation')}
                  </p>
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* Bottom profile */}
      <div className="flex-shrink-0 px-2 sm:px-3 py-2.5 sm:py-3 border-t border-slate-100 dark:border-white/6">
        <div className="flex items-center gap-2 sm:gap-3">
          <button onClick={onShowProfile} className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0 p-1.5 sm:p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-white/5 transition text-left">
            <div className="relative flex-shrink-0">
              <Avatar name={user?.username} size={9} />
              <span className="absolute -bottom-0.5 -right-0.5 w-2 sm:w-2.5 h-2 sm:h-2.5 bg-emerald-500 rounded-full border-2 border-white dark:border-[#0b1220]" />
            </div>
            <div className="min-w-0">
              <p className="text-slate-900 dark:text-white text-sm font-semibold truncate leading-tight">{user?.username}</p>
              <p className="text-emerald-500 text-xs">Online</p>
            </div>
          </button>
          <button onClick={onLogout} className="w-7 sm:w-8 h-7 sm:h-8 flex items-center justify-center rounded-lg hover:bg-red-50 dark:hover:bg-red-500/10 transition group flex-shrink-0">
            <LogOut className="w-4 h-4 text-slate-400 group-hover:text-red-500 transition" />
          </button>
        </div>
      </div>
    </div>
  );
}
