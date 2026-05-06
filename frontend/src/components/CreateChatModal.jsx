import { useState, useEffect, useRef, useCallback } from 'react';
import { X, Users, User, Search, Check, Clock, MessageSquare } from 'lucide-react';
import { Avatar } from '../utils/avatar';

export default function CreateChatModal({ onClose, onCreate, loading, searchUsers, getContacts, getAllUsers }) {
    const [type, setType] = useState('private');
    const [name, setName] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [availableUsers, setAvailableUsers] = useState([]);
    const [selectedUsers, setSelectedUsers] = useState([]);
    const [searching, setSearching] = useState(false);
    const [loadingUsers, setLoadingUsers] = useState(false);
    const [error, setError] = useState('');
    const searchTimeout = useRef(null);

    // Load contacts (users you've chatted with) for group, fallback to all users
    const loadAvailableUsers = useCallback(async () => {
        if (type !== 'group') return;
        setLoadingUsers(true);
        try {
            const contacts = await getContacts();
            if (contacts.length === 0) {
                // No contacts yet, load all users
                const allUsers = await getAllUsers();
                setAvailableUsers(allUsers);
            } else {
                setAvailableUsers(contacts);
            }
        } catch (err) {
            console.error('Failed to load users', err);
            setAvailableUsers([]);
        } finally {
            setLoadingUsers(false);
        }
    }, [type, getContacts, getAllUsers]);

    useEffect(() => {
        loadAvailableUsers();
    }, [loadAvailableUsers]);

    // Debounced search for private chat
    useEffect(() => {
        if (type !== 'private') return;
        if (searchTimeout.current) clearTimeout(searchTimeout.current);

        if (searchQuery.trim().length < 1) {
            setSearchResults([]);
            return;
        }

        setSearching(true);
        searchTimeout.current = setTimeout(async () => {
            const results = await searchUsers(searchQuery);
            setSearchResults(results);
            setSearching(false);
        }, 300);
    }, [searchQuery, type]);

    const toggleUser = (user) => {
        setSelectedUsers(prev => {
            const exists = prev.find(u => u.id === user.id);
            if (exists) {
                return prev.filter(u => u.id !== user.id);
            }
            // For private chat, only one user
            if (type === 'private') {
                return [user];
            }
            return [...prev, user];
        });
    };

    const handleCreate = async () => {
        if (selectedUsers.length === 0) {
            setError(type === 'private' ? 'Select a user to chat with' : 'Select at least one member');
            return;
        }
        if (type === 'group' && !name.trim()) {
            setError('Enter a group name');
            return;
        }
        setError('');
        try {
            await onCreate({
                type,
                name: type === 'group' ? name.trim() : null,
                participantIds: selectedUsers.map(u => u.id),
            });
            onClose();
        } catch (err) {
            setError(err.message);
        }
    };

    const formatLastSeen = (user) => {
        if (user.is_online) return 'Online';
        if (!user.last_seen) return 'Offline';
        const date = new Date(user.last_seen);
        const now = new Date();
        const diff = now - date;
        if (diff < 60000) return 'Just now';
        if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
        if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
        return date.toLocaleDateString();
    };

    const UserItem = ({ user, selected, onClick }) => (
        <button
            onClick={onClick}
            className={`w-full flex items-center gap-3 p-3 rounded-xl transition text-left ${selected
                ? 'bg-blue-50 dark:bg-blue-500/15 border border-blue-200 dark:border-blue-500/30'
                : 'hover:bg-slate-50 dark:hover:bg-white/4 border border-transparent'
                }`}
        >
            <div className="relative flex-shrink-0">
                <Avatar name={user.username} size={10} />
                {user.is_online && (
                    <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-500 rounded-full border-2 border-white dark:border-[#111827] pulse-dot" />
                )}
            </div>
            <div className="flex-1 min-w-0">
                <p className="text-slate-900 dark:text-white text-sm font-semibold truncate">{user.username}</p>
                <p className={`text-xs flex items-center gap-1 ${user.is_online ? 'text-emerald-500' : 'text-slate-400'}`}>
                    {user.is_online ? (
                        <>
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 pulse-dot" />
                            Online
                        </>
                    ) : (
                        <>
                            <Clock className="w-3 h-3" />
                            {formatLastSeen(user)}
                        </>
                    )}
                </p>
            </div>
            {selected && (
                <div className="w-5 h-5 rounded-full bg-blue-500 flex items-center justify-center flex-shrink-0">
                    <Check className="w-3 h-3 text-white" />
                </div>
            )}
        </button>
    );

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-end sm:items-center justify-center z-50 p-0 sm:p-4" onClick={onClose}>
            <div
                className="bg-surface w-full sm:max-w-md sm:rounded-2xl rounded-t-2xl shadow-2xl border border-slate-100 dark:border-white/6 flex flex-col max-h-[85vh]"
                onClick={e => e.stopPropagation()}
            >
                {/* Header */}
                <div className="flex-shrink-0 flex items-center justify-between p-5 border-b border-slate-100 dark:border-white/6">
                    <h3 className="text-slate-900 dark:text-white font-bold text-lg">
                        {type === 'private' ? 'New Conversation' : 'Create Group'}
                    </h3>
                    <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-white/6 transition">
                        <X className="w-4 h-4 text-slate-400" />
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto scroll-thin p-5 space-y-4">
                    {/* Type selector */}
                    <div className="grid grid-cols-2 gap-2">
                        {[
                            { val: 'private', icon: User, label: 'Direct' },
                            { val: 'group', icon: Users, label: 'Group' },
                        ].map(({ val, icon: Icon, label }) => (
                            <button
                                key={val}
                                onClick={() => { setType(val); setSelectedUsers([]); setSearchQuery(''); setError(''); }}
                                className={`flex items-center justify-center gap-2 py-3 rounded-xl border text-sm font-medium transition ${type === val
                                    ? 'bg-blue-500 border-blue-500 text-white shadow-md shadow-blue-500/20'
                                    : 'bg-slate-50 dark:bg-white/4 border-slate-200 dark:border-white/8 text-slate-600 dark:text-slate-400 hover:border-blue-300'
                                    }`}
                            >
                                <Icon className="w-4 h-4" />
                                {label}
                            </button>
                        ))}
                    </div>

                    {error && (
                        <div className="px-4 py-3 bg-red-50 dark:bg-red-500/10 border border-red-100 dark:border-red-500/20 rounded-xl text-red-500 text-sm">{error}</div>
                    )}

                    {/* Group name */}
                    {type === 'group' && (
                        <input
                            type="text"
                            value={name}
                            onChange={e => setName(e.target.value)}
                            placeholder="Group name"
                            className="w-full px-4 py-3 bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/8 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40 transition"
                        />
                    )}

                    {/* Selected users */}
                    {selectedUsers.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                            {selectedUsers.map(u => (
                                <div key={u.id} className="flex items-center gap-1.5 px-2.5 py-1.5 bg-blue-50 dark:bg-blue-500/15 rounded-lg">
                                    <Avatar name={u.username} size={6} />
                                    <span className="text-blue-600 dark:text-blue-400 text-xs font-medium">{u.username}</span>
                                    <button onClick={() => toggleUser(u)} className="w-4 h-4 flex items-center justify-center rounded-full hover:bg-blue-200 dark:hover:bg-blue-500/30 text-blue-500">
                                        <X className="w-3 h-3" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Search (private) or User list (group) */}
                    {type === 'private' ? (
                        <div>
                            <div className="relative">
                                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={e => setSearchQuery(e.target.value)}
                                    placeholder="Search by username..."
                                    className="w-full pl-10 pr-4 py-3 bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/8 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40 transition"
                                    autoFocus
                                />
                                {searching && (
                                    <div className="absolute right-3.5 top-1/2 -translate-y-1/2">
                                        <svg className="spinner w-4 h-4 text-slate-400" viewBox="0 0 24 24" fill="none">
                                            <circle className="opacity-20" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
                                            <path className="opacity-80" fill="currentColor" d="M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z" />
                                        </svg>
                                    </div>
                                )}
                            </div>

                            {searchResults.length > 0 && (
                                <div className="mt-3 space-y-1">
                                    {searchResults.map(user => (
                                        <UserItem
                                            key={user.id}
                                            user={user}
                                            selected={selectedUsers[0]?.id === user.id}
                                            onClick={() => toggleUser(user)}
                                        />
                                    ))}
                                </div>
                            )}

                            {searchQuery.trim().length > 0 && !searching && searchResults.length === 0 && (
                                <p className="text-slate-400 text-sm text-center py-6">No users found</p>
                            )}
                        </div>
                    ) : (
                        <div>
                            <p className="text-slate-500 dark:text-slate-400 text-xs font-medium uppercase tracking-wider mb-2">
                                Select Members
                            </p>
                            {loadingUsers ? (
                                <div className="flex items-center justify-center py-6">
                                    <svg className="spinner w-5 h-5 text-slate-400" viewBox="0 0 24 24" fill="none">
                                        <circle className="opacity-20" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
                                        <path className="opacity-80" fill="currentColor" d="M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z" />
                                    </svg>
                                </div>
                            ) : availableUsers.length === 0 ? (
                                <p className="text-slate-400 text-sm text-center py-6">No users available</p>
                            ) : (
                                <div className="space-y-1 max-h-64 overflow-y-auto scroll-thin">
                                    {availableUsers.map(user => (
                                        <UserItem
                                            key={user.id}
                                            user={user}
                                            selected={selectedUsers.some(u => u.id === user.id)}
                                            onClick={() => toggleUser(user)}
                                        />
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="flex-shrink-0 flex gap-2 p-5 border-t border-slate-100 dark:border-white/6">
                    <button onClick={onClose} className="flex-1 py-3 rounded-xl bg-slate-100 dark:bg-white/6 text-slate-700 dark:text-slate-300 text-sm font-medium hover:bg-slate-200 dark:hover:bg-white/10 transition">
                        Cancel
                    </button>
                    <button
                        onClick={handleCreate}
                        disabled={loading || selectedUsers.length === 0 || (type === 'group' && !name.trim())}
                        className="flex-1 py-3 rounded-xl accent-btn text-sm font-semibold disabled:opacity-40 transition shadow-md shadow-blue-500/20"
                    >
                        {loading ? 'Creating…' : type === 'private' ? 'Start Chat' : 'Create Group'}
                    </button>
                </div>
            </div>
        </div>
    );
}
