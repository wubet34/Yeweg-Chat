import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useChat } from './hooks/useChat';
import Sidebar from './components/Sidebar';
import ChatArea from './components/ChatArea';
import ProfileModal from './components/ProfileModal';
import CreateChatModal from './components/CreateChatModal';
import LoadingScreen from './components/LoadingScreen';
import Login from './components/Login';
import Register from './components/Register';

export default function App() {
    const [showRegister, setShowRegister] = useState(false);
    const [showSidebar, setShowSidebar] = useState(false);
    const [showProfile, setShowProfile] = useState(false);
    const [showCreateChat, setShowCreateChat] = useState(false);
    const [dark, setDark] = useState(() => localStorage.getItem('theme') !== 'light');

    const toggleDark = () => setDark(prev => {
        localStorage.setItem('theme', !prev ? 'dark' : 'light');
        return !prev;
    });

    const chat = useChat();

    if (chat.initializing) return <LoadingScreen dark={dark} />;

    if (!chat.token) {
        return showRegister
            ? <Register onRegister={chat.handleLogin} onSwitchToLogin={() => setShowRegister(false)} dark={dark} onToggleDark={toggleDark} />
            : <Login onLogin={chat.handleLogin} onSwitchToRegister={() => setShowRegister(true)} dark={dark} onToggleDark={toggleDark} />;
    }

    return (
        <div className={dark ? 'dark' : ''}>
            <div className="flex h-screen bg-app overflow-hidden">

                {/* Mobile backdrop */}
                {showSidebar && (
                    <div className="lg:hidden fixed inset-0 bg-black/50 z-30 backdrop-blur-sm" onClick={() => setShowSidebar(false)} />
                )}

                {/* Mobile menu button */}
                <button
                    onClick={() => setShowSidebar(v => !v)}
                    className="lg:hidden fixed top-3 left-3 z-50 w-10 h-10 flex items-center justify-center rounded-xl bg-surface shadow-lg border border-slate-200 dark:border-white/8 text-slate-600 dark:text-slate-300"
                    aria-label="Menu"
                >
                    {showSidebar ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                </button>

                {/* Sidebar */}
                <div className={`
                    fixed inset-y-0 left-0 z-40 w-72 sm:w-80 transform transition-transform duration-300 ease-in-out
                    lg:relative lg:translate-x-0 lg:flex lg:flex-shrink-0
                    ${showSidebar ? 'translate-x-0' : '-translate-x-full'}
                `}>
                    <Sidebar
                        user={chat.user}
                        conversations={chat.conversations}
                        currentConversation={chat.currentConversation}
                        dark={dark}
                        onToggleDark={toggleDark}
                        onSelectConversation={conv => { chat.setCurrentConversation(conv); setShowSidebar(false); }}
                        onLogout={chat.handleLogout}
                        onCreateChat={() => setShowCreateChat(true)}
                        onShowProfile={() => setShowProfile(true)}
                        getConversationName={chat.getConversationName}
                    />
                </div>

                {/* Chat */}
                <ChatArea
                    currentConversation={chat.currentConversation}
                    messages={chat.messages}
                    user={chat.user}
                    newMessage={chat.newMessage}
                    setNewMessage={chat.setNewMessage}
                    onSendMessage={chat.sendMessage}
                    messagesEndRef={chat.messagesEndRef}
                    messagesContainerRef={chat.messagesContainerRef}
                    getConversationName={chat.getConversationName}
                    onScroll={chat.handleScroll}
                    onClearChat={chat.clearChat}
                    addMemberToGroup={chat.addMemberToGroup}
                />

                {showProfile && <ProfileModal user={chat.user} onClose={() => setShowProfile(false)} />}
                {showCreateChat && (
                    <CreateChatModal
                        onClose={() => setShowCreateChat(false)}
                        onCreate={chat.createConversation}
                        loading={chat.loading}
                        searchUsers={chat.searchUsers}
                        getContacts={chat.getContacts}
                        getAllUsers={chat.getAllUsers}
                    />
                )}
            </div>
        </div>
    );
}
