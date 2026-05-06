import { useRef, useState, useEffect } from 'react';
import { Send, Phone, Video, MoreHorizontal, Smile, Paperclip, Users, ChevronDown, ChevronUp, Trash2, UserPlus, X, Search } from 'lucide-react';
import MessageBubble from './MessageBubble';
import GroupMembersPanel from './GroupMembersPanel';
import { Avatar } from '../utils/avatar';
import axios from '../api/axios';

export default function ChatArea({
    currentConversation, messages, user, newMessage, setNewMessage,
    onSendMessage, messagesEndRef, messagesContainerRef, getConversationName,
    onScroll, onClearChat, addMemberToGroup,
}) {
    const inputRef = useRef(null);
    const [showMembers, setShowMembers] = useState(false);
    const [showMenu, setShowMenu] = useState(false);
    const [showClearConfirm, setShowClearConfirm] = useState(false);
    const [showAddMemberModal, setShowAddMemberModal] = useState(false);
    const [otherUserOnline, setOtherUserOnline] = useState(false);

    // Check online status for private chats
    useEffect(() => {
        if (!currentConversation || currentConversation.type === 'group') {
            setOtherUserOnline(false);
            return;
        }

        const checkOnlineStatus = async () => {
            try {
                const res = await axios.get('/auth/contacts');
                const otherUserId = currentConversation.participants?.find(p => p.id !== user?.id)?.id;
                if (otherUserId) {
                    const contact = res.data.find(c => c.id === otherUserId);
                    setOtherUserOnline(contact?.is_online || false);
                }
            } catch (err) {
                console.error('Failed to check online status', err);
            }
        };

        checkOnlineStatus();
        const interval = setInterval(checkOnlineStatus, 5000);
        return () => clearInterval(interval);
    }, [currentConversation, user]);

    if (!currentConversation) {
        return (
            <div className="flex-1 flex items-center justify-center bg-chat select-none px-4">
                <div className="text-center px-4 sm:px-6">
                    <div className="w-16 h-16 sm:w-20 sm:h-20 mx-auto mb-4 sm:mb-5 rounded-2xl sm:rounded-3xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-2xl shadow-blue-500/20">
                        <svg className="w-8 h-8 sm:w-10 sm:h-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                        </svg>
                    </div>
                    <h3 className="text-slate-700 dark:text-slate-200 text-lg sm:text-xl font-semibold mb-2">Your Messages</h3>
                    <p className="text-slate-400 dark:text-slate-500 text-sm max-w-xs mx-auto leading-relaxed">
                        Select a conversation from the sidebar or start a new one
                    </p>
                </div>
            </div>
        );
    }

    const name = getConversationName(currentConversation);
    const isGroup = currentConversation.type === 'group';

    const handleKey = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            onSendMessage(e);
        }
    };

    const handleClearChat = async () => {
        if (onClearChat) {
            await onClearChat(currentConversation.id);
            setShowClearConfirm(false);
            setShowMenu(false);
        }
    };

    return (
        <div className="flex-1 flex min-w-0 overflow-hidden">
            <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-chat">

                {/* Header */}
                <div className="flex-shrink-0 flex items-center gap-2 sm:gap-3 pl-14 sm:pl-14 lg:pl-5 pr-2 sm:pr-4 h-14 sm:h-16 bg-surface border-b border-slate-100 dark:border-white/6 shadow-sm relative">
                    <div className="relative flex-shrink-0">
                        <Avatar name={name} size={9} />
                        <span className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full border-2 border-white dark:border-[#111827] ${otherUserOnline ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="text-slate-900 dark:text-white font-semibold text-sm truncate">{name}</p>
                        {isGroup ? (
                            <button
                                onClick={() => setShowMembers(!showMembers)}
                                className="flex items-center gap-1 text-blue-500 text-xs font-medium hover:text-blue-400 transition"
                            >
                                <Users className="w-3 h-3" />
                                <span className="hidden sm:inline">{currentConversation.participants?.length || 0} members</span>
                                <span className="sm:hidden">{currentConversation.participants?.length || 0}</span>
                                {showMembers ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                            </button>
                        ) : (
                            <p className={`text-xs font-medium ${otherUserOnline ? 'text-emerald-500' : 'text-slate-400'}`}>
                                {otherUserOnline ? 'Online' : 'Offline'}
                            </p>
                        )}
                    </div>
                    <div className="flex items-center gap-0.5 sm:gap-1">
                        <button className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-lg sm:rounded-xl hover:bg-slate-100 dark:hover:bg-white/6 transition text-slate-400 hover:text-blue-500">
                            <Phone className="w-4 h-4" />
                        </button>
                        <button className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-lg sm:rounded-xl hover:bg-slate-100 dark:hover:bg-white/6 transition text-slate-400 hover:text-blue-500">
                            <Video className="w-4 h-4" />
                        </button>
                        <div className="relative">
                            <button
                                onClick={() => setShowMenu(!showMenu)}
                                className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-lg sm:rounded-xl hover:bg-slate-100 dark:hover:bg-white/6 transition text-slate-400 hover:text-blue-500"
                            >
                                <MoreHorizontal className="w-4 h-4" />
                            </button>
                            {showMenu && (
                                <>
                                    <div className="fixed inset-0 z-40" onClick={() => setShowMenu(false)} />
                                    <div className="absolute right-0 top-full mt-1 w-44 sm:w-48 bg-surface border border-slate-200 dark:border-white/10 rounded-xl shadow-xl z-50 py-1 overflow-hidden">
                                        {isGroup && (
                                            <button
                                                onClick={() => { setShowMenu(false); setShowAddMemberModal(true); }}
                                                className="w-full flex items-center gap-3 px-3 sm:px-4 py-2 sm:py-2.5 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/6 transition"
                                            >
                                                <UserPlus className="w-4 h-4 text-blue-500" />
                                                Add Member
                                            </button>
                                        )}
                                        <button
                                            onClick={() => { setShowClearConfirm(true); setShowMenu(false); }}
                                            className="w-full flex items-center gap-3 px-3 sm:px-4 py-2 sm:py-2.5 text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                            Clear Chat
                                        </button>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </div>

                {/* Messages */}
                <div ref={messagesContainerRef} onScroll={onScroll} className="flex-1 overflow-y-auto scroll-thin min-h-0 px-3 sm:px-4 py-4 sm:py-5 space-y-1">
                    {messages.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full gap-3 sm:gap-4 select-none">
                            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-slate-100 dark:bg-white/5 flex items-center justify-center">
                                <svg className="w-7 h-7 sm:w-8 sm:h-8 text-slate-300 dark:text-slate-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                                </svg>
                            </div>
                            <div className="text-center">
                                <p className="text-slate-500 dark:text-slate-400 font-medium text-sm">No messages yet</p>
                                <p className="text-slate-400 dark:text-slate-600 text-xs mt-1">Be the first to say something!</p>
                            </div>
                        </div>
                    ) : (
                        messages.map((msg, i) => {
                            const prev = messages[i - 1];
                            const showDate = !prev || new Date(msg.created_at).toDateString() !== new Date(prev.created_at).toDateString();
                            return (
                                <div key={msg.id || i}>
                                    {showDate && (
                                        <div className="flex items-center gap-2 sm:gap-3 my-3 sm:my-4">
                                            <div className="flex-1 h-px bg-slate-200 dark:bg-white/6" />
                                            <span className="text-[10px] sm:text-[11px] text-slate-400 dark:text-slate-500 font-medium px-2 bg-chat">
                                                {new Date(msg.created_at).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                                            </span>
                                            <div className="flex-1 h-px bg-slate-200 dark:bg-white/6" />
                                        </div>
                                    )}
                                    <MessageBubble msg={msg} currentUser={user} prevMsg={prev} />
                                </div>
                            );
                        })
                    )}
                    <div ref={messagesEndRef} />
                </div>

                {/* Input */}
                <div className="flex-shrink-0 px-2 sm:px-4 py-2 sm:py-3 bg-surface border-t border-slate-100 dark:border-white/6">
                    <div className="flex items-end gap-1.5 sm:gap-2 bg-input rounded-xl sm:rounded-2xl px-2.5 sm:px-3 py-2 sm:py-2.5 shadow-sm">
                        <button className="w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center rounded-lg hover:bg-slate-200 dark:hover:bg-white/8 transition text-slate-400 hover:text-blue-500 flex-shrink-0 mb-0.5">
                            <Paperclip className="w-4 h-4" />
                        </button>
                        <textarea
                            ref={inputRef}
                            value={newMessage}
                            onChange={e => { setNewMessage(e.target.value); e.target.style.height = 'auto'; e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px'; }}
                            onKeyDown={handleKey}
                            placeholder="Write a message..."
                            rows={1}
                            className="flex-1 bg-transparent text-slate-900 dark:text-white placeholder-slate-400 text-sm focus:outline-none resize-none leading-relaxed py-0.5 max-h-[120px] overflow-y-auto"
                            autoFocus
                        />
                        <button className="w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center rounded-lg hover:bg-slate-200 dark:hover:bg-white/8 transition text-slate-400 hover:text-blue-500 flex-shrink-0 mb-0.5">
                            <Smile className="w-4 h-4" />
                        </button>
                        <button
                            onClick={onSendMessage}
                            disabled={!newMessage.trim()}
                            className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-lg sm:rounded-xl accent-btn disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 transition flex-shrink-0 shadow-md shadow-blue-500/25 mb-0.5"
                        >
                            <Send className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            </div>

            {isGroup && showMembers && (
                <GroupMembersPanel
                    conversation={currentConversation}
                    onClose={() => setShowMembers(false)}
                    addMemberToGroup={addMemberToGroup}
                    onAddMemberClick={() => setShowAddMemberModal(true)}
                />
            )}

            {showAddMemberModal && isGroup && (
                <AddMemberModal
                    conversation={currentConversation}
                    existingMembers={currentConversation.participants || []}
                    onClose={() => setShowAddMemberModal(false)}
                    onAddMember={addMemberToGroup}
                />
            )}

            {showClearConfirm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
                    <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowClearConfirm(false)} />
                    <div className="relative bg-surface rounded-xl sm:rounded-2xl p-5 sm:p-6 max-w-sm w-full shadow-2xl border border-slate-200 dark:border-white/10 animate-in">
                        <div className="text-center">
                            <div className="w-12 h-12 sm:w-14 sm:h-14 mx-auto mb-3 sm:mb-4 rounded-xl sm:rounded-2xl bg-red-500/10 flex items-center justify-center">
                                <Trash2 className="w-6 h-6 sm:w-7 sm:h-7 text-red-500" />
                            </div>
                            <h3 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white mb-2">Clear Chat?</h3>
                            <p className="text-slate-500 dark:text-slate-400 text-sm mb-5 sm:mb-6">This will delete all messages in this chat. This action cannot be undone.</p>
                            <div className="flex gap-2 sm:gap-3">
                                <button onClick={() => setShowClearConfirm(false)} className="flex-1 px-3 sm:px-4 py-2 sm:py-2.5 rounded-lg sm:rounded-xl bg-slate-100 dark:bg-white/6 text-slate-700 dark:text-slate-200 font-medium text-sm hover:bg-slate-200 dark:hover:bg-white/10 transition">Cancel</button>
                                <button onClick={handleClearChat} className="flex-1 px-3 sm:px-4 py-2 sm:py-2.5 rounded-lg sm:rounded-xl bg-red-500 text-white font-medium text-sm hover:bg-red-600 transition">Clear Chat</button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

function AddMemberModal({ conversation, existingMembers, onClose, onAddMember }) {
    const [search, setSearch] = useState('');
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(false);
    const [adding, setAdding] = useState(null);
    const existingIds = new Set(existingMembers.map(m => m.id));

    useEffect(() => {
        const searchUsers = async () => {
            if (!search.trim()) { setUsers([]); return; }
            setLoading(true);
            try {
                const res = await axios.get(`/auth/search?q=${encodeURIComponent(search.trim())}`);
                setUsers((res.data || []).filter(u => !existingIds.has(u.id)));
            } catch (err) { setUsers([]); }
            finally { setLoading(false); }
        };
        const debounce = setTimeout(searchUsers, 300);
        return () => clearTimeout(debounce);
    }, [search]);

    const handleAddMember = async (userId) => {
        setAdding(userId);
        try {
            await onAddMember(conversation.id, userId);
            onClose();
        } catch (err) {
            alert(err.message || 'Failed to add member');
        } finally {
            setAdding(null);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
            <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
            <div className="relative bg-surface rounded-xl sm:rounded-2xl w-full max-w-md shadow-2xl border border-slate-200 dark:border-white/10 overflow-hidden">
                <div className="flex items-center justify-between p-3 sm:p-4 border-b border-slate-100 dark:border-white/6">
                    <h3 className="text-slate-900 dark:text-white font-semibold text-sm sm:text-base">Add Member</h3>
                    <button onClick={onClose} className="w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-white/6 transition">
                        <X className="w-4 h-4 text-slate-400" />
                    </button>
                </div>
                <div className="p-3 sm:p-4 border-b border-slate-100 dark:border-white/6">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by username..." className="w-full pl-10 pr-4 py-2 sm:py-2.5 bg-input rounded-lg sm:rounded-xl text-slate-900 dark:text-white placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20" autoFocus />
                    </div>
                </div>
                <div className="max-h-64 sm:max-h-80 overflow-y-auto scroll-thin">
                    {loading ? (
                        <div className="flex items-center justify-center py-8">
                            <svg className="spinner w-5 h-5 text-slate-400" viewBox="0 0 24 24" fill="none">
                                <circle className="opacity-20" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
                                <path className="opacity-80" fill="currentColor" d="M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z" />
                            </svg>
                        </div>
                    ) : users.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-8 text-slate-400">
                            <Users className="w-7 h-7 sm:w-8 sm:h-8 mb-2 opacity-50" />
                            <p className="text-xs sm:text-sm">{search.trim() ? 'No users found' : 'Type to search users'}</p>
                        </div>
                    ) : (
                        <div className="p-1.5 sm:p-2 space-y-1">
                            {users.map(user => (
                                <div key={user.id} className="flex items-center gap-2 sm:gap-3 p-2 sm:p-2.5 rounded-lg sm:rounded-xl hover:bg-slate-50 dark:hover:bg-white/4 transition">
                                    <Avatar name={user.username} size={9} />
                                    <div className="flex-1 min-w-0">
                                        <p className="text-slate-900 dark:text-white text-sm font-medium truncate">{user.username}</p>
                                        <p className="text-xs text-slate-400">{user.is_online ? 'Online' : 'Offline'}</p>
                                    </div>
                                    <button onClick={() => handleAddMember(user.id)} disabled={adding === user.id} className="px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg bg-blue-500 text-white text-xs font-medium hover:bg-blue-600 disabled:opacity-50 transition flex items-center gap-1 sm:gap-1.5">
                                        {adding === user.id ? (
                                            <svg className="spinner w-3 h-3" viewBox="0 0 24 24" fill="none"><circle className="opacity-20" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" /><path className="opacity-80" fill="currentColor" d="M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z" /></svg>
                                        ) : (<><UserPlus className="w-3 h-3" /><span className="hidden sm:inline">Add</span></>)}
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
