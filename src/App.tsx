import React, { useState, useEffect, useRef } from 'react';
import {
    Send,
    Camera,
    Mic,
    Image as ImageIcon,
    Heart,
    Info,
    ChevronLeft,
    MoreHorizontal,
    Settings,
    User,
    Moon,
    Sun,
    Check,
    CheckCheck
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Message {
    id: string;
    role: 'user' | 'ai';
    content: string;
    timestamp: Date;
    status: 'sending' | 'sent' | 'seen';
}

interface UserSettings {
    userName: string;
    partnerName: string;
    partnerImage: string;
    mode: 'boyfriend' | 'girlfriend';
    theme: 'light' | 'dark';
}

export default function App() {
    const [messages, setMessages] = useState<Message[]>([
        {
            id: '1',
            role: 'ai',
            content: 'Hey! Aaj ka din kaisa raha? 😊',
            timestamp: new Date(),
            status: 'seen'
        }
    ]);
    const [input, setInput] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const [settings, setSettings] = useState<UserSettings>({
        userName: 'User',
        partnerName: 'My Love',
        partnerImage: 'https://picsum.photos/seed/partner/200',
        mode: 'girlfriend',
        theme: 'dark'
    });
    const [showSettings, setShowSettings] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, isTyping]);

    useEffect(() => {
        document.documentElement.classList.toggle('dark', settings.theme === 'dark');
    }, [settings.theme]);

    const handleSend = async () => {
        if (!input.trim()) return;

        const userMessage: Message = {
            id: Date.now().toString(),
            role: 'user',
            content: input,
            timestamp: new Date(),
            status: 'sent'
        };

        setMessages(prev => [...prev, userMessage]);
        setInput('');
        setIsTyping(true);

        try {
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    messages: [...messages, { role: 'user', content: input }].map(m => ({
                        role: m.role,
                        content: m.content
                    })),
                    mode: settings.mode,
                    partnerName: settings.partnerName,
                    userName: settings.userName
                })
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.error || 'Failed to connect to AI');
            }

            const reader = response.body?.getReader();
            const decoder = new TextDecoder();
            let aiContent = '';

            const aiMessageId = (Date.now() + 1).toString();
            setMessages(prev => [...prev, {
                id: aiMessageId,
                role: 'ai',
                content: '',
                timestamp: new Date(),
                status: 'sending'
            }]);

            while (true) {
                const { done, value } = await reader!.read();
                if (done) break;

                const chunk = decoder.decode(value);
                aiContent += chunk;

                setMessages(prev => prev.map(m =>
                    m.id === aiMessageId ? { ...m, content: aiContent } : m
                ));
            }

            setMessages(prev => prev.map(m =>
                m.id === aiMessageId ? { ...m, status: 'seen' } : m
            ));
        } catch (error) {
            console.error('Chat error:', error);
        } finally {
            setIsTyping(false);
        }
    };

    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setSettings(prev => ({ ...prev, partnerImage: reader.result as string }));
            };
            reader.readAsDataURL(file);
        }
    };

    return (
        <div className={`flex flex-col h-screen max-w-2xl mx-auto shadow-2xl relative overflow-hidden ${settings.theme === 'dark' ? 'bg-black' : 'bg-white'}`}>
            {/* Header */}
            <header className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-800 sticky top-0 z-10 glass-morphism">
                <div className="flex items-center gap-3">
                    <button className="p-1 hover:bg-gray-100 dark:hover:bg-gray-900 rounded-full">
                        <ChevronLeft size={24} />
                    </button>
                    <div className="flex items-center gap-3 cursor-pointer" onClick={() => setShowSettings(true)}>
                        <div className="relative">
                            <img
                                src={settings.partnerImage}
                                alt="Profile"
                                className="w-10 h-10 rounded-full object-cover border border-gray-200 dark:border-gray-700"
                                referrerPolicy="no-referrer"
                            />
                            <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white dark:border-black rounded-full"></div>
                        </div>
                        <div>
                            <h1 className="font-semibold text-sm leading-tight">{settings.partnerName}</h1>
                            <p className="text-xs text-gray-500 dark:text-gray-400">Active now</p>
                        </div>
                    </div>
                </div>
                <div className="flex items-center gap-4">
                    <button className="p-1 hover:bg-gray-100 dark:hover:bg-gray-900 rounded-full">
                        <Camera size={22} />
                    </button>
                    <button className="p-1 hover:bg-gray-100 dark:hover:bg-gray-900 rounded-full">
                        <Info size={22} />
                    </button>
                </div>
            </header>

            {/* Messages */}
            <main className="flex-1 overflow-y-auto p-4 space-y-4 flex flex-col">
                <div className="flex flex-col items-center py-8 space-y-2">
                    <img
                        src={settings.partnerImage}
                        alt="Profile Large"
                        className="w-24 h-24 rounded-full object-cover shadow-lg"
                        referrerPolicy="no-referrer"
                    />
                    <h2 className="text-xl font-bold">{settings.partnerName}</h2>
                    <p className="text-sm text-gray-500">Instagram • {settings.mode === 'boyfriend' ? 'Boyfriend' : 'Girlfriend'}</p>
                    <button className="px-4 py-1.5 bg-gray-100 dark:bg-[#262626] rounded-lg text-sm font-semibold hover:opacity-80 transition-opacity">
                        View Profile
                    </button>
                </div>

                <AnimatePresence initial={false}>
                    {messages.map((msg, index) => (
                        <motion.div
                            key={msg.id}
                            initial={{ opacity: 0, scale: 0.95, y: 10 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                        >
                            <div className={`flex items-end gap-2 max-w-[85%] ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                                {msg.role === 'ai' && (
                                    <img
                                        src={settings.partnerImage}
                                        alt="AI Avatar"
                                        className="w-7 h-7 rounded-full object-cover mb-1"
                                        referrerPolicy="no-referrer"
                                    />
                                )}
                                <div className={`
                  px-4 py-2.5 rounded-2xl text-sm leading-relaxed
                  ${msg.role === 'user'
                                        ? 'bg-[#3797f0] text-white rounded-br-sm'
                                        : 'bg-[#efefef] dark:bg-[#262626] text-black dark:text-white rounded-bl-sm'}
                `}>
                                    {msg.content}
                                </div>
                            </div>
                            {index === messages.length - 1 && msg.role === 'user' && (
                                <div className="text-[10px] text-gray-400 mt-1 flex items-center gap-1">
                                    {msg.status === 'seen' ? 'Seen' : 'Sent'}
                                    {msg.status === 'seen' ? <CheckCheck size={12} className="text-blue-500" /> : <Check size={12} />}
                                </div>
                            )}
                        </motion.div>
                    ))}
                </AnimatePresence>

                {isTyping && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="flex items-center gap-2"
                    >
                        <img
                            src={settings.partnerImage}
                            alt="AI Avatar"
                            className="w-7 h-7 rounded-full object-cover"
                            referrerPolicy="no-referrer"
                        />
                        <div className="bg-[#efefef] dark:bg-[#262626] px-4 py-3 rounded-2xl rounded-bl-sm flex gap-1">
                            <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                            <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                            <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"></div>
                        </div>
                    </motion.div>
                )}
                <div ref={messagesEndRef} />
            </main>

            {/* Input Area */}
            <footer className="p-4 glass-morphism border-t border-gray-200 dark:border-gray-800">
                <div className="flex items-center gap-3 bg-gray-100 dark:bg-[#262626] rounded-full px-4 py-2">
                    <button className="p-1 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">
                        <Camera size={22} />
                    </button>
                    <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                        placeholder="Message..."
                        className="flex-1 bg-transparent border-none outline-none text-sm py-1"
                    />
                    {input ? (
                        <button
                            onClick={handleSend}
                            className="text-[#3797f0] font-bold text-sm px-2 hover:opacity-80"
                        >
                            Send
                        </button>
                    ) : (
                        <div className="flex items-center gap-3 text-gray-500">
                            <Mic size={22} className="cursor-pointer" />
                            <ImageIcon size={22} className="cursor-pointer" />
                            <Heart size={22} className="cursor-pointer" />
                        </div>
                    )}
                </div>
            </footer>

            {/* Settings Modal */}
            <AnimatePresence>
                {showSettings && (
                    <motion.div
                        initial={{ opacity: 0, y: '100%' }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: '100%' }}
                        className="absolute inset-0 z-50 bg-white dark:bg-black flex flex-col"
                    >
                        <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-800">
                            <button onClick={() => setShowSettings(false)} className="p-1">
                                <ChevronLeft size={24} />
                            </button>
                            <h2 className="font-bold">Settings</h2>
                            <div className="w-6"></div>
                        </div>

                        <div className="flex-1 overflow-y-auto p-6 space-y-8">
                            {/* Profile Section */}
                            <div className="flex flex-col items-center space-y-4">
                                <div className="relative group">
                                    <img
                                        src={settings.partnerImage}
                                        alt="Partner"
                                        className="w-24 h-24 rounded-full object-cover border-2 border-[#3797f0]"
                                        referrerPolicy="no-referrer"
                                    />
                                    <label className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-full opacity-0 group-hover:opacity-100 cursor-pointer transition-opacity">
                                        <Camera className="text-white" />
                                        <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload} />
                                    </label>
                                </div>
                                <p className="text-sm text-[#3797f0] font-semibold">Change Profile Photo</p>
                            </div>

                            {/* Form Fields */}
                            <div className="space-y-6">
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-gray-500 uppercase">Partner Name</label>
                                    <input
                                        type="text"
                                        value={settings.partnerName}
                                        onChange={(e) => setSettings(prev => ({ ...prev, partnerName: e.target.value }))}
                                        className="w-full bg-gray-100 dark:bg-[#262626] rounded-lg px-4 py-3 outline-none focus:ring-2 ring-[#3797f0]"
                                    />
                                </div>

                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-gray-500 uppercase">Your Name</label>
                                    <input
                                        type="text"
                                        value={settings.userName}
                                        onChange={(e) => setSettings(prev => ({ ...prev, userName: e.target.value }))}
                                        className="w-full bg-gray-100 dark:bg-[#262626] rounded-lg px-4 py-3 outline-none focus:ring-2 ring-[#3797f0]"
                                    />
                                </div>

                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-gray-500 uppercase">AI Mode</label>
                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => setSettings(prev => ({ ...prev, mode: 'boyfriend' }))}
                                            className={`flex-1 py-3 rounded-lg font-semibold transition-colors ${settings.mode === 'boyfriend' ? 'bg-[#3797f0] text-white' : 'bg-gray-100 dark:bg-[#262626]'}`}
                                        >
                                            Boyfriend
                                        </button>
                                        <button
                                            onClick={() => setSettings(prev => ({ ...prev, mode: 'girlfriend' }))}
                                            className={`flex-1 py-3 rounded-lg font-semibold transition-colors ${settings.mode === 'girlfriend' ? 'bg-[#3797f0] text-white' : 'bg-gray-100 dark:bg-[#262626]'}`}
                                        >
                                            Girlfriend
                                        </button>
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-gray-500 uppercase">Theme</label>
                                    <button
                                        onClick={() => setSettings(prev => ({ ...prev, theme: settings.theme === 'dark' ? 'light' : 'dark' }))}
                                        className="w-full flex items-center justify-between bg-gray-100 dark:bg-[#262626] rounded-lg px-4 py-3"
                                    >
                                        <span className="flex items-center gap-2">
                                            {settings.theme === 'dark' ? <Moon size={20} /> : <Sun size={20} />}
                                            {settings.theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
                                        </span>
                                        <div className={`w-10 h-6 rounded-full relative transition-colors ${settings.theme === 'dark' ? 'bg-[#3797f0]' : 'bg-gray-300'}`}>
                                            <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${settings.theme === 'dark' ? 'left-5' : 'left-1'}`}></div>
                                        </div>
                                    </button>
                                </div>
                            </div>

                            <button
                                onClick={() => setShowSettings(false)}
                                className="w-full bg-[#3797f0] text-white font-bold py-4 rounded-xl shadow-lg hover:opacity-90 transition-opacity"
                            >
                                Save Changes
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
