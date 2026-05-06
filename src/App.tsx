/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, createContext, useContext, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  MessageSquare, 
  Users, 
  Settings, 
  LogOut, 
  Search, 
  Plus, 
  MoreVertical, 
  Send, 
  Paperclip, 
  Mic, 
  Play,
  Pause,
  Image as ImageIcon, 
  Video, 
  Phone, 
  Video as VideoCall,
  X,
  ShieldCheck,
  Clock,
  User,
  LayoutDashboard,
  Bell,
  Check,
  CheckCheck,
  Palette,
  Timer,
  Smile,
  ChevronDown,
  CornerUpLeft,
  Forward,
  Trash2,
  ArrowLeft,
  Users as UsersIcon,
  Image as Image
} from 'lucide-react';
import { format } from 'date-fns';

// --- Types ---
interface User {
  id: string;
  chatId: string;
  username: string;
  avatar: string | null;
  isAdmin: boolean;
  isBlocked: boolean;
  isOnline?: boolean;
  lastSeen?: string;
  unreadCount?: number;
  chatColor?: string;
  isBlockedByMe?: boolean;
}

interface Message {
  id: string;
  from: string;
  to: string;
  content: string;
  mediaUrl?: string;
  mediaType?: string;
  timestamp: string;
  disappearingAfter: number;
  reactions?: { [emoji: string]: string[] };
  status: 'sent' | 'delivered' | 'seen';
  replyToId?: string;
  replyToContent?: string;
  replyToUser?: string;
  isForwarded?: boolean;
}

interface Status {
  id: string;
  userId: string;
  username: string;
  avatar: string | null;
  mediaUrl: string;
  mediaType: string;
  createdAt: string;
}

// --- Contexts ---
const AuthContext = createContext<{
  user: User | null;
  token: string | null;
  login: (data: { user: User; token: string }) => void;
  logout: () => void;
  updateUser: (user: User) => void;
} | null>(null);

// --- Auth Provider ---
export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('mna_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('mna_token'));

  const login = (data: { user: User; token: string }) => {
    setUser(data.user);
    setToken(data.token);
    localStorage.setItem('mna_user', JSON.stringify(data.user));
    localStorage.setItem('mna_token', data.token);
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('mna_user');
    localStorage.removeItem('mna_token');
  };

  const updateUser = (updatedUser: User) => {
    setUser(updatedUser);
    localStorage.setItem('mna_user', JSON.stringify(updatedUser));
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
};

// --- API Helpers ---
const api = {
  get: async (url: string, token: string | null) => {
    try {
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return await res.json();
    } catch (err) {
      return { error: 'Network error' };
    }
  },
  post: async (url: string, body: any, token?: string | null) => {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify(body)
      });
      
      let data;
      const contentType = res.headers.get("content-type");
      if (contentType && contentType.indexOf("application/json") !== -1) {
        data = await res.json();
      } else {
        const text = await res.text();
        return { error: `Server error (${res.status}): ${text.substring(0, 50)}...` };
      }

      if (!res.ok) {
        return { error: data.error || `Server error: ${res.status}` };
      }
      return data;
    } catch (err) {
      console.error('API Post Error:', err);
      return { error: 'Connection error. The server might be restarting. Please try again in a moment.' };
    }
  },
  upload: async (url: string, formData: FormData, token: string | null) => {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });
      return await res.json();
    } catch (err) {
      return { error: 'Upload failed' };
    }
  }
};

// --- Components ---

const Login = () => {
  const { login } = useContext(AuthContext)!;
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const endpoint = isLogin ? '/api/auth/login' : '/api/auth/signup';
    const data = await api.post(endpoint, { username, password });
    if (data.error) setError(data.error);
    else login(data);
  };

  return (
    <div className="min-h-screen bg-[#f0f2f5] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-white p-8 rounded-2xl shadow-xl border border-gray-200"
      >
        <div className="flex flex-col items-center mb-8">
          <div className="bg-[#00a884] p-4 rounded-full mb-4 shadow-lg">
            <MessageSquare className="text-white w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-[#41525d]">MNA Messenger</h1>
          <p className="text-[#667781] text-sm mt-2 font-medium">Geometric Balance Design</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[#667781] text-sm mb-1 font-semibold">Username</label>
            <input 
              type="text" 
              value={username}
              onChange={e => setUsername(e.target.value)}
              className="w-full bg-[#f0f2f5] text-[#111b21] rounded-lg p-3 outline-none border border-transparent focus:border-[#00a884] transition-all"
              placeholder="Enter username"
              required
            />
          </div>
          <div>
            <label className="block text-[#667781] text-sm mb-1 font-semibold">Password</label>
            <input 
              type="password" 
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="w-full bg-[#f0f2f5] text-[#111b21] rounded-lg p-3 outline-none border border-transparent focus:border-[#00a884] transition-all"
              placeholder="Enter password"
              required
            />
          </div>
          {error && <p className="text-red-500 text-sm font-medium">{error}</p>}
          <button 
            type="submit"
            className="w-full bg-[#00a884] text-white font-bold py-3 rounded-lg hover:bg-[#06cf9c] shadow-md transition-all active:scale-[0.98]"
          >
            {isLogin ? 'Login' : 'Sign Up'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <button 
            onClick={() => setIsLogin(!isLogin)}
            className="text-[#00a884] text-sm font-semibold hover:underline"
          >
            {isLogin ? "Don't have an account? Sign Up" : "Already have an account? Login"}
          </button>
        </div>
      </motion.div>
    </div>
  );
};

const ChatRoom = ({ currentUser, partner, messages, onSendMessage, onTyping, onStartCall, onReact, onDeleteMessage, onForward, onSetColor, onToggleBlock, typingUser, friendsList, onBack, token }: any) => {
  const [content, setContent] = useState('');
  const [showAttachments, setShowAttachments] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [disappearingTimer, setDisappearingTimer] = useState(0); 
  const [showReactionPicker, setShowReactionPicker] = useState<string | null>(null);
  const [showThemePicker, setShowThemePicker] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);
  const [forwardingMsg, setForwardingMsg] = useState<Message | null>(null);
  const [forwardSearch, setForwardSearch] = useState('');
  const [selectedForwardIds, setSelectedForwardIds] = useState<string[]>([]);
  
  const audioRefs = React.useRef<{ [key: string]: HTMLAudioElement }>({});
  const [audioStates, setAudioStates] = useState<{ [key: string]: { playing: boolean, progress: number } }>({});

  const toggleAudio = (id: string) => {
    const audio = audioRefs.current[id];
    if (!audio) return;
    
    if (audio.paused) {
      audio.play();
      setAudioStates(prev => ({ ...prev, [id]: { ...prev[id], playing: true } }));
    } else {
      audio.pause();
      setAudioStates(prev => ({ ...prev, [id]: { ...prev[id], playing: false } }));
    }
  };

  const syncAudioProgress = (id: string) => {
    const audio = audioRefs.current[id];
    if (audio) {
      setAudioStates(prev => ({ 
        ...prev, 
        [id]: { 
          playing: !audio.paused, 
          progress: (audio.currentTime / audio.duration) * 100 
        } 
      }));
    }
  };
  
  const chatEndRef = React.useRef<HTMLDivElement>(null);
  const timersRef = React.useRef<{ [key: string]: NodeJS.Timeout }>({});

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    
    const now = Date.now();
    messages.forEach((msg: Message) => {
      const timerValue = Number(msg.disappearingAfter);
      if (!isNaN(timerValue) && timerValue > 0 && !timersRef.current[msg.id]) {
        const sentTime = new Date(msg.timestamp).getTime();
        if (isNaN(sentTime)) return;

        const durationMs = timerValue * 60 * 1000;
        const expiryTime = sentTime + durationMs;
        const remaining = expiryTime - now;

        // If expired or nearly expired (with 10s grace period for clock skew)
        if (remaining <= -10000) {
          onDeleteMessage(msg.id, msg.from === currentUser.id);
        } else {
          const timeoutMs = Math.max(0, remaining);
          timersRef.current[msg.id] = setTimeout(() => {
            onDeleteMessage(msg.id, msg.from === currentUser.id);
            delete timersRef.current[msg.id];
          }, timeoutMs);
        }
      }
    });
  }, [messages, onDeleteMessage, currentUser.id]);

  useEffect(() => {
    return () => {
      Object.values(timersRef.current).forEach(clearTimeout);
      timersRef.current = {};
    };
  }, []);

  const handleSend = () => {
    if (!content.trim() && !replyingTo) return;
    
    let replySnippet = replyingTo?.content;
    if (!replySnippet && replyingTo?.mediaUrl) {
      if (replyingTo.mediaType?.startsWith('image')) replySnippet = 'Photo';
      else if (replyingTo.mediaType?.startsWith('video')) replySnippet = 'Video';
      else if (replyingTo.mediaType?.startsWith('audio')) replySnippet = 'Voice Note';
      else replySnippet = 'Media';
    }

    onSendMessage({ 
      content, 
      disappearingAfter: disappearingTimer,
      replyToId: replyingTo?.id,
      replyToContent: replySnippet,
      replyToUser: replyingTo?.from === currentUser.id ? 'You' : partner.username
    });
    setContent('');
    setReplyingTo(null);
  };

  const EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '🙏'];
  const THEME_COLORS = ['#efeae2', '#fce4ec', '#f3e5f5', '#e8eaf6', '#e3f2fd', '#e0f2f1', '#e8f5e9', '#fffde7', '#efebe9'];
  
  const handleToggleBlock = async () => {
    if (confirm(`Are you sure you want to ${partner.isBlockedByMe ? 'unblock' : 'block'} this friend?`)) {
      onToggleBlock(partner.id);
      setActiveMenu(null);
    }
  };

  const COMMON_EMOJIS = [
    '😊', '😂', '🤣', '❤️', '😍', '😒', '👌', '😘', '✨', '🙌', '👍', '🔥', '🤔', '😎', '😢', '😭', '😩', '😤', '😡', '🤬',
    '😴', '🙄', '😋', '😜', '🤪', '🤡', '👻', '💀', '👽', '🤖', '🎃', '😺', '😸', '😹', '😻', '😼', '😽', '🙀', '😿', '😾',
    '👋', '🤚', '🖐️', '✋', '🖖', '👌', '🤌', '🤏', '✌️', '🤞', '🫰', '🤟', '🤘', '🤙', '👈', '👉', '👆', '🖕', '👇', '☝️',
    '👍', '👎', '✊', '👊', '🤛', '🤜', '👏', '🙌', '👐', '🤲', '🤝', '🙏', '✍️', '💅', '🤳', '💪', '🦾', '🦵', '🦿', '🦶',
    '👂', '🦻', '👃', '🧠', '🫀', '🫁', '🦷', '🦴', '👀', '👁️', '👅', '👄', '🫦', '👶', '🧒', '👦', '👧', '🧑', '👨', '👩',
    '🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼', '🐻‍❄️', '🐨', '🐯', '🦁', '🐮', '🐷', '🐽', '🐸', '🐵', '🙈', '🙉', '🙊',
    '🍏', '🍎', '🍐', '🍊', '🍋', '🍌', '🍉', '🍇', '🍓', '🫐', '🍈', '🍒', '🍑', '🥭', '🍍', '🥥', '🥝', '🍅', '🍆', '🥑',
    '🍔', '🍟', '🍕', '🌭', '🥪', '🌮', '🌯', '🥙', '🧆', '🥚', '🍳', '🥘', '🍲', '🥣', '🥗', '🍿', '🧈', '🧂', '🥫', '🍱',
    '⚽', '🏀', '🏈', '⚾', '🥎', '🎾', '🏐', '🏉', '🎱', '🪄', '🏓', '🏸', '🏒', '🏑', '🥍', '🏏', '🪃', '🥅', '⛳', '🪁',
    '🚗', '🚕', '🚙', '🚌', '🚎', '🏎️', '🚓', '🚑', '🚒', '🚐', '🛻', '🚚', '🚛', '🚜', '🏎️', '🏍️', '🛵', '🦽', '🦼', '🛺',
    '❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💔', '❣️', '💕', '💞', '💓', '💗', '💖', '💘', '💝', '💟', '☮️',
    '🌈', '☀️', '🌤️', '⛅', '🌥️', '☁️', '🌦️', '🌧️', '⛈️', '🌩️', '🌨️', '❄️', '☃️', '⛄', '🌬️', '💨', '🌪️', '🌫️', '🌡️', '💧',
    '🍰', '🧁', '🥧', '🍫', '🍬', '🍭', '🍮', '🍯', '☕', '🍵', '🍶', '🍾', '🍷', '🍸', '🍹', '🍺', '🍻', '🥂', '🥃', '🥤',
    '🌍', '🌎', '🌏', '🌐', '🗺️', '🗾', '🧭', '🏔️', '⛰️', '🌋', '🗻', '🏕️', '🏖️', '🏜️', '🏝️', '🏞️', '🏟️', '🏛️', '🏗️', '🧱',
    '🏠', '🏡', '🏢', '🏣', '🏤', '🏥', '🏦', '🏨', '🏩', '🏫', '🏪', '🏭', '🏯', '🏰', '💒', '🗼', '🗽', '⛪', '🕌', '🛕'
  ];
  const DISAPPEARING_OPTIONS = [
    { label: 'Off', value: 0 },
    { label: '30 Sec', value: 0.5 },
    { label: '1 Min', value: 1 },
    { label: '1 Hour', value: 60 },
    { label: '24 Hours', value: 1440 },
  ];

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    setIsUploading(true);
    setShowAttachments(false);
    
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await api.upload('/api/upload', formData, token || localStorage.getItem('mna_token'));
      
      if (res && res.url) {
        let detectedType = res.type || file.type;
        if (!detectedType) {
          if (file.name.match(/\.(jpg|jpeg|png|gif|webp)$/i)) detectedType = 'image/jpeg';
          else if (file.name.match(/\.(mp4|webm|ogg|mov)$/i)) detectedType = 'video/mp4';
          else if (file.name.match(/\.(mp3|wav|m4a|ogg)$/i)) detectedType = 'audio/mpeg';
          else detectedType = 'application/octet-stream';
        }

        onSendMessage({ 
          content: content.trim(),
          mediaUrl: res.url, 
          mediaType: detectedType, 
          disappearingAfter: disappearingTimer 
        });
        setContent('');
      } else {
        console.error('Upload response error:', res);
        alert('File upload failed: ' + (res?.error || 'Unknown error'));
      }
    } catch (error) {
      console.error('Upload error:', error);
      alert('An error occurred during upload. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  const forwardList = friendsList.filter((f: User) => 
    f.username.toLowerCase().includes(forwardSearch.toLowerCase()) || 
    f.chatId.toLowerCase().includes(forwardSearch.toLowerCase())
  );

  return (
    <div className="flex flex-col h-full bg-[#efeae2] relative overflow-hidden">
      {/* Header */}
      <div className="bg-[#f0f2f5] min-h-[60px] p-3 flex items-center justify-between border-b border-[#d1d7db] z-30">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="p-1 hover:bg-[#d1d7db] rounded-full transition-colors md:hidden"><ArrowLeft className="w-5 h-5 text-[#54656f]" /></button>
          <div className="relative">
            <div className="w-10 h-10 rounded-full bg-gray-200 overflow-hidden border border-gray-100 shadow-sm">
              {partner.avatar ? <img src={partner.avatar} className="w-full h-full object-cover" /> : <UsersIcon className="m-auto h-full text-[#667781]" />}
            </div>
            <div className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white shadow-sm transition-colors duration-300 ${partner.isOnline ? 'bg-green-500 shadow-[0_0_5px_rgba(34,197,94,0.5)]' : 'bg-red-500 shadow-[0_0_5px_rgba(239,68,68,0.5)]'}`} />
          </div>
          <div className="flex flex-col min-w-0 max-w-[150px] overflow-hidden">
            <h3 className="text-[#111b21] font-bold text-sm leading-tight truncate">{partner.username}</h3>
             {typingUser === partner.id ? (
              <p className="text-[11px] text-[#00a884] font-black italic">typing...</p>
            ) : (
              <div className="h-4 overflow-hidden relative">
                <motion.div 
                  animate={{ 
                    y: partner.isOnline ? [0, -20] : [0, -20],
                    opacity: [1, 0, 0, 1]
                  }}
                  transition={{ 
                    duration: 10, 
                    repeat: Infinity,
                    times: [0, 0.1, 0.9, 1]
                  }}
                  className="flex flex-col"
                >
                  <p className="text-[10px] text-[#667781] h-4 whitespace-nowrap">
                    {partner.isOnline ? 'online' : `last seen ${partner.lastSeen ? format(new Date(partner.lastSeen), 'MMM d, HH:mm') : 'recently'}`}
                  </p>
                  <p className="text-[10px] text-[#00a884] font-bold h-4 whitespace-nowrap">
                    {partner.isOnline ? 'Active Now' : 'Chat ID: ' + partner.chatId}
                  </p>
                </motion.div>
              </div>
            )}
          </div>
        </div>
        <div className="flex items-center gap-4 text-[#54656f]">
          <VideoCall onClick={() => onStartCall('video')} className="w-5 h-5 cursor-pointer hover:text-[#111b21] transition-colors" />
          <Phone onClick={() => onStartCall('audio')} className="w-5 h-5 cursor-pointer hover:text-[#111b21] transition-colors" />
          <div className="h-6 w-[1px] bg-[#d1d7db] mx-1" />
          <div className="relative">
            <button 
              onClick={(e) => {
                e.stopPropagation();
                setShowThemePicker(!showThemePicker);
              }}
              className="p-1.5 hover:bg-[#d1d7db] rounded-full transition-colors"
            >
              <MoreVertical className="w-5 h-5 cursor-pointer hover:text-[#111b21] transition-colors" />
            </button>
            <AnimatePresence>
              {showThemePicker && (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.9, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9, y: 10 }}
                  className="absolute right-0 top-full mt-2 w-52 bg-white rounded-xl shadow-2xl border border-gray-100 z-[100] p-4 flex flex-col gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <Palette className="w-4 h-4 text-[#00a884]" />
                      <p className="text-[10px] uppercase font-black tracking-widest text-[#667781]">Settings</p>
                    </div>
                    <button 
                      onClick={handleToggleBlock}
                      className={`w-full text-left py-2 px-3 rounded-lg text-xs font-bold transition-colors ${partner.isBlockedByMe ? 'text-green-600 bg-green-50' : 'text-red-600 bg-red-50'}`}
                    >
                      {partner.isBlockedByMe ? 'Unblock Friend' : 'Block Friend'}
                    </button>
                  </div>

                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <Clock className="w-4 h-4 text-[#00a884]" />
                      <p className="text-[10px] uppercase font-black tracking-widest text-[#667781]">Wallpaper</p>
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                      {THEME_COLORS.map(color => (
                        <button 
                          key={color}
                          onClick={() => { onSetColor(partner.id, color); setShowThemePicker(false); }}
                          className="w-8 h-8 rounded-full border border-gray-200 shadow-sm transition-transform hover:scale-110 active:scale-95"
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div 
        className="flex-1 overflow-y-auto p-4 md:p-6 space-y-3 relative transition-colors duration-500"
        style={{ backgroundColor: partner.chatColor || '#efeae2' }}
        onClick={() => { setActiveMenu(null); setShowThemePicker(false); setShowReactionPicker(null); }}
      >
        <div className="absolute inset-0 opacity-[0.06] pointer-events-none bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]" />
        
        <AnimatePresence>
          {isUploading && (
            <motion.div 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="sticky top-0 left-1/2 -translate-x-1/2 bg-white/90 backdrop-blur-md px-6 py-3 rounded-full shadow-2xl border border-[#00a884]/20 flex items-center justify-center gap-3 z-50 mb-4 mx-auto w-fit"
            >
              <div className="w-4 h-4 border-2 border-[#00a884] border-t-transparent rounded-full animate-spin" />
              <span className="text-[10px] font-black text-[#00a884] uppercase tracking-[0.2em]">Uploading Media...</span>
            </motion.div>
          )}
        </AnimatePresence>
        
        {messages.map((msg: Message) => {
          const isMe = msg.from === currentUser.id;
          return (
            <motion.div 
              key={msg.id}
              initial={{ scale: 0.95, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              className={`flex ${isMe ? 'justify-end' : 'justify-start'} group z-10`}
            >
              <div 
                className={`max-w-[85%] md:max-w-[65%] p-1.5 rounded-lg relative shadow-sm ${
                  isMe 
                    ? 'bg-[#d9fdd3] text-[#111b21] rounded-tr-none' 
                    : 'bg-white text-[#41525d] rounded-tl-none'
                }`}
              >
                {/* Actions Trigger */}
                <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity flex gap-0.5 z-20">
                   <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowReactionPicker(showReactionPicker === msg.id ? null : msg.id);
                      setActiveMenu(null);
                    }}
                    className="p-1 rounded-full hover:bg-black/5"
                   >
                     <Smile className="w-3.5 h-3.5 text-[#667781]" />
                   </button>
                   <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveMenu(activeMenu === msg.id ? null : msg.id);
                      setShowReactionPicker(null);
                    }}
                    className="p-1 rounded-full hover:bg-black/5"
                   >
                     <ChevronDown className="w-3.5 h-3.5 text-[#667781]" />
                   </button>
                </div>

                {/* Actions Menu */}
                <AnimatePresence>
                  {activeMenu === msg.id && (
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      className="absolute right-0 top-8 bg-white rounded-lg shadow-xl border border-gray-100 z-50 py-1 min-w-[130px]"
                    >
                      <button 
                        onClick={() => { setReplyingTo(msg); setActiveMenu(null); }}
                        className="w-full px-4 py-2 text-left text-xs font-semibold hover:bg-[#f5f6f6] flex items-center gap-2"
                      >
                        <CornerUpLeft className="w-3.5 h-3.5" /> Reply
                      </button>
                      <button 
                        onClick={() => { setForwardingMsg(msg); setActiveMenu(null); setSelectedForwardIds([]); }}
                        className="w-full px-4 py-2 text-left text-xs font-semibold hover:bg-[#f5f6f6] flex items-center gap-2"
                      >
                        <Forward className="w-3.5 h-3.5" /> Forward
                      </button>
                      <button 
                        onClick={() => { onDeleteMessage(msg.id); setActiveMenu(null); }}
                        className="w-full px-4 py-2 text-left text-xs font-semibold hover:bg-red-50 text-red-500 flex items-center gap-2"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Reaction Picker */}
                <AnimatePresence>
                  {showReactionPicker === msg.id && (
                    <motion.div 
                      initial={{ scale: 0, opacity: 0, y: -20 }}
                      animate={{ scale: 1, opacity: 1, y: -45 }}
                      exit={{ scale: 0, opacity: 0, y: -20 }}
                      className={`absolute ${isMe ? 'right-0' : 'left-0'} bg-white border border-gray-100 rounded-full shadow-2xl px-2 py-1 flex gap-2 z-50`}
                    >
                      {EMOJIS.map(emoji => (
                        <button 
                          key={emoji} 
                          onClick={() => {
                            onReact(msg.id, emoji);
                            setShowReactionPicker(null);
                          }}
                          className="hover:scale-150 transition-transform text-lg"
                        >
                          {emoji}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Forwarded Indicator */}
                {msg.isForwarded && (
                  <div className="flex items-center gap-1 mb-1 px-1 opacity-60">
                    <Forward className="w-3 h-3 italic" />
                    <span className="text-[10px] italic font-medium">Forwarded</span>
                  </div>
                )}

                {/* Quoted Message */}
                {msg.replyToId && (
                  <div className={`mb-1.5 p-2 rounded-lg border-l-4 bg-black/5 flex flex-col gap-0.5 border-opacity-50 ${isMe ? 'border-[#00a884]' : 'border-[#53bdeb]'}`}>
                    <div className="flex items-center gap-1.5 opacity-70">
                      <CornerUpLeft className="w-3 h-3 text-[#00a884]" />
                      <p className="text-[10px] font-black uppercase tracking-wider">
                        {msg.replyToUser || (msg.from === currentUser.id ? partner.username : 'You')}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <p className="text-[11px] truncate italic text-[#667781] flex-1">{msg.replyToContent}</p>
                    </div>
                  </div>
                )}

                {msg.mediaUrl && (
                  <div className="mb-1 rounded overflow-hidden shadow-sm">
                    {msg.mediaType?.startsWith('image') && (
                      <img 
                        src={msg.mediaUrl} 
                        className="max-w-full rounded-lg" 
                        alt="Media" 
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          target.src = 'https://via.placeholder.com/150?text=Image+Load+Error';
                        }}
                      />
                    )}
                    {msg.mediaType?.startsWith('video') && (
                      <video 
                        src={msg.mediaUrl} 
                        controls 
                        className="max-w-full rounded-lg" 
                        onError={(e) => {
                          console.error('Video load error');
                        }}
                      />
                    )}
                    {msg.mediaType?.startsWith('audio') && (
                      <div className={`flex items-center gap-3 p-3 rounded-xl min-w-[220px] ${isMe ? 'bg-[#d1f4cc]' : 'bg-gray-100'}`}>
                        <button 
                          onClick={(e) => { e.stopPropagation(); toggleAudio(msg.id); }}
                          className={`w-10 h-10 rounded-full flex items-center justify-center text-white shadow-md transition-all active:scale-90 ${isMe ? 'bg-[#00a884] hover:bg-[#008f6f]' : 'bg-[#54656f] hover:bg-[#45515b]'}`}
                        >
                          {audioStates[msg.id]?.playing ? (
                            <Pause className="w-5 h-5 fill-current" />
                          ) : (
                            <Play className="w-5 h-5 fill-current ml-0.5" />
                          )}
                        </button>
                        <div className="flex-1 flex flex-col gap-1.5">
                          <div className="h-1.5 bg-black/10 rounded-full relative overflow-hidden">
                            <motion.div 
                              className={`absolute left-0 top-0 h-full ${isMe ? 'bg-[#00a884]' : 'bg-[#54656f]'}`}
                              animate={{ width: `${audioStates[msg.id]?.progress || 0}%` }}
                              transition={{ type: 'spring', bounce: 0, duration: 0.2 }}
                            />
                          </div>
                          <div className="flex justify-between items-center">
                            <Mic className={`w-3.5 h-3.5 ${isMe ? 'text-[#00a884]' : 'text-[#667781]'}`} />
                            <span className="text-[9px] font-black text-gray-400 uppercase tracking-tighter">Voice Note</span>
                          </div>
                        </div>
                        <audio 
                          ref={el => { if (el) audioRefs.current[msg.id] = el; }}
                          src={msg.mediaUrl} 
                          onTimeUpdate={() => syncAudioProgress(msg.id)}
                          onEnded={() => setAudioStates(prev => ({ ...prev, [msg.id]: { ...prev[msg.id], playing: false } }))}
                          className="hidden" 
                        />
                      </div>
                    )}
                    {!msg.mediaType?.startsWith('image') && !msg.mediaType?.startsWith('video') && !msg.mediaType?.startsWith('audio') && (
                      <a 
                        href={msg.mediaUrl} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className={`flex items-center gap-3 p-3 rounded-lg border border-opacity-10 min-w-[200px] ${isMe ? 'bg-black/5 border-black' : 'bg-gray-100 border-gray-400'}`}
                      >
                        <div className="w-10 h-10 bg-white rounded flex items-center justify-center shadow-sm">
                          <Paperclip className="w-5 h-5 text-gray-400" />
                        </div>
                        <div className="flex flex-col min-w-0">
                          <p className="text-[11px] font-bold truncate text-[#111b21] uppercase tracking-tighter">Attachment</p>
                          <p className="text-[9px] text-[#667781] font-black uppercase tracking-widest">{msg.mediaUrl.split('/').pop()?.substring(0, 20)}</p>
                        </div>
                      </a>
                    )}
                  </div>
                )}
                {msg.content && <p className="text-[13px] px-1 mb-1 leading-normal break-words">{msg.content}</p>}
                
                {msg.reactions && Object.keys(msg.reactions).length > 0 && (
                  <div className={`flex flex-wrap gap-1 mt-1 px-1 ${isMe ? 'justify-end' : 'justify-start'}`}>
                    {Object.entries(msg.reactions).map(([emoji, users]) => (
                      <div 
                        key={emoji} 
                        className={`flex items-center gap-1 bg-white/80 rounded-full px-2 py-0.5 border border-gray-100 shadow-xs text-[10px] ${users.includes(currentUser.id) ? 'border-[#00a884] bg-[#d9fdd3]' : ''}`}
                        title={`${users.length} reaction(s)`}
                      >
                        <span>{emoji}</span>
                        {users.length > 1 && <span className="font-black text-[#667781]">{users.length}</span>}
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-end gap-1 px-1 mt-1">
                  <span className="text-[9px] text-[#667781] font-medium">
                    {format(new Date(msg.timestamp), 'HH:mm')}
                  </span>
                  {isMe && (
                    <div className="flex items-center">
                      {msg.status === 'sent' && <Check className="w-3.5 h-3.5 text-red-500" />}
                      {msg.status === 'delivered' && <CheckCheck className="w-3.5 h-3.5 text-green-500" />}
                      {msg.status === 'seen' && <CheckCheck className="w-3.5 h-3.5 text-blue-500" />}
                    </div>
                  )}
                  {msg.disappearingAfter > 0 && (
                    <div className="flex items-center gap-0.5">
                      <Clock className="w-2.5 h-2.5 text-[#667781]" />
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          );
        })}
        <div ref={chatEndRef} />
      </div>

      {/* Input Area */}
      <div className="bg-[#f0f2f5] p-3 border-t border-[#d1d7db] relative z-20">
        {partner.isBlockedByMe ? (
          <div className="bg-red-50 p-4 rounded-xl text-center border border-red-100 mb-2">
            <p className="text-red-500 text-sm font-bold flex items-center justify-center gap-2">
              <ShieldCheck className="w-4 h-4" />
              You have blocked this contact. Unblock to send messages.
            </p>
          </div>
        ) : (
          <>
            {/* Reply Preview */}
            <AnimatePresence>
              {replyingTo && (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 20 }}
                  className="mb-3 p-3 bg-white/80 backdrop-blur rounded-xl border-l-4 border-[#00a884] flex items-center justify-between shadow-sm"
                >
                  <div className="flex-1 min-w-0 pr-4">
                    <p className="text-[11px] font-black uppercase tracking-wider text-[#00a884] mb-0.5">
                      Replying to {replyingTo.from === currentUser.id ? 'You' : partner.username}
                    </p>
                    <p className="text-xs text-[#667781] truncate italic">
                      {replyingTo.content || (
                        replyingTo.mediaType?.startsWith('image') ? 'Photo' :
                        replyingTo.mediaType?.startsWith('video') ? 'Video' :
                        replyingTo.mediaType?.startsWith('audio') ? 'Voice Note' : 'Media'
                      )}
                    </p>
                  </div>
                  <button 
                    onClick={() => setReplyingTo(null)} 
                    className="w-7 h-7 flex items-center justify-center bg-gray-100 rounded-full hover:bg-gray-200 transition-colors"
                  >
                    <X className="w-4 h-4 text-[#667781]" />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1">
                <div className="relative">
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowEmojiPicker(!showEmojiPicker);
                      setShowAttachments(false);
                    }}
                    className="p-1 hover:bg-[#d1d7db] rounded-full transition-colors"
                  >
                    <Smile className={`w-6 h-6 transition-colors ${showEmojiPicker ? 'text-[#00a884]' : 'text-[#54656f]'}`} />
                  </button>
                  
                  {/* Emoji Picker */}
                  <AnimatePresence>
                    {showEmojiPicker && (
                      <motion.div 
                        initial={{ scale: 0, opacity: 0, y: 20 }}
                        animate={{ scale: 1, opacity: 1, y: -260 }}
                        exit={{ scale: 0, opacity: 0, y: 20 }}
                        className="absolute bottom-full left-0 bg-white rounded-2xl shadow-2xl border border-gray-100 p-2 min-w-[280px] z-50 overflow-hidden"
                      >
                        <div className="p-2 border-b border-gray-100 flex items-center justify-between">
                          <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">Emoji Picker</span>
                          <button onClick={() => setShowEmojiPicker(false)}><X className="w-4 h-4 text-gray-400" /></button>
                        </div>
                        <div className="h-[200px] overflow-y-auto overflow-x-hidden p-2 grid grid-cols-7 gap-1 scrollbar-thin scrollbar-thumb-gray-200">
                          {COMMON_EMOJIS.map((emoji, idx) => (
                            <button 
                              key={idx}
                              onClick={() => {
                                setContent(prev => prev + emoji);
                                onTyping(true);
                              }}
                              className="w-8 h-8 flex items-center justify-center text-xl hover:bg-gray-100 rounded-lg transition-colors active:scale-90"
                            >
                              {emoji}
                            </button>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <div className="relative">
                  <button 
                    onClick={() => {
                      setShowAttachments(!showAttachments);
                      setShowEmojiPicker(false);
                    }}
                    className="p-1 hover:bg-[#d1d7db] rounded-full transition-colors"
                  >
                    <Paperclip className={`w-6 h-6 transition-transform ${showAttachments ? 'rotate-45 text-[#00a884]' : 'text-[#54656f]'}`} />
                  </button>
                  {/* Attachment Menu */}
                  <AnimatePresence>
                    {showAttachments && (
                      <motion.div 
                        initial={{ scale: 0, opacity: 0, y: 20 }}
                        animate={{ scale: 1, opacity: 1, y: -180 }}
                        exit={{ scale: 0, opacity: 0, y: 20 }}
                        className="absolute bottom-full left-0 bg-white rounded-2xl p-3 shadow-2xl border border-gray-100 flex flex-col gap-2 min-w-[220px]"
                      >
                    <label className="flex items-center gap-3 cursor-pointer hover:bg-gray-50 p-3 rounded-xl transition-all">
                      <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center text-white shadow-md"><ImageIcon className="w-5 h-5" /></div>
                      <div className="flex flex-col">
                        <span className="text-sm font-bold">Media & Files</span>
                        <span className="text-[10px] text-gray-500">Photos, Videos, Audio</span>
                      </div>
                      <input type="file" className="hidden" accept="image/*,video/*,audio/*" onChange={handleFileUpload} />
                    </label>
                        
                        <div className="border-t border-gray-100 mt-2 pt-3 px-2">
                           <p className="text-[10px] text-[#667781] mb-2 font-black uppercase tracking-[0.1em]">Expiring Messages</p>
                           <div className="flex flex-col gap-2">
                            <select 
                              value={DISAPPEARING_OPTIONS.some(o => o.value === disappearingTimer) ? disappearingTimer : 'custom'} 
                              onChange={e => {
                                const val = e.target.value;
                                if (val !== 'custom') setDisappearingTimer(Number(val));
                              }}
                              className="w-full bg-[#f0f2f5] text-xs text-[#41525d] p-2.5 rounded-lg outline-none border border-transparent focus:border-[#00a884] font-bold"
                            >
                              {DISAPPEARING_OPTIONS.map(opt => (
                                <option key={opt.value} value={opt.value}>{opt.label}</option>
                              ))}
                              <option value="custom">Custom Time...</option>
                            </select>
                            {(!DISAPPEARING_OPTIONS.some(o => o.value === disappearingTimer)) && (
                              <div className="relative">
                                <input 
                                  type="number"
                                  placeholder="Minutes..."
                                  className="w-full bg-[#f0f2f5] text-xs text-[#41525d] p-2.5 rounded-lg outline-none border border-[#00a884] font-bold"
                                  onChange={e => setDisappearingTimer(Number(e.target.value))}
                                />
                                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-black text-[#667781]">MINS</span>
                              </div>
                            )}
                           </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
              
              <div className="flex-1 relative">
                <input 
                  type="text" 
                  placeholder="Type a message" 
                  value={content}
                  onChange={(e) => {
                    setContent(e.target.value);
                    onTyping(true);
                  }}
                  onBlur={() => onTyping(false)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                  className="w-full bg-white rounded-xl py-2.5 px-5 text-sm outline-none border-none shadow-sm focus:shadow-md transition-shadow"
                />
              </div>
              
              <button 
                onClick={handleSend}
                className={`p-2.5 rounded-full text-white transition-all shadow-md active:scale-95 ${content.trim() || replyingTo ? 'bg-[#00a884] scale-100 hover:bg-[#008f6f]' : 'bg-gray-400 scale-90'}`}
              >
                <Send className="w-6 h-6" />
              </button>
            </div>
          </>
        )}
      </div>


      {/* Forward Modal */}
      <AnimatePresence>
        {forwardingMsg && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-md z-[200] flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 30 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-white rounded-2xl w-full max-w-md overflow-hidden flex flex-col max-h-[85vh] shadow-[0_20px_60px_-15px_rgba(0,0,0,0.3)]"
            >
              <div className="p-5 bg-[#00a884] text-white flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-white/20 rounded-xl"><Forward className="w-5 h-5" /></div>
                  <h3 className="font-black uppercase tracking-widest text-sm">Forward to Friends</h3>
                </div>
                <button onClick={() => setForwardingMsg(null)} className="p-2 hover:bg-white/20 rounded-full transition-colors"><X className="w-5 h-5" /></button>
              </div>
              
              <div className="p-4 bg-gray-50 border-b border-gray-100">
                <div className="bg-white rounded-xl flex items-center gap-3 px-4 py-2.5 shadow-sm border border-gray-200">
                  <Search className="w-4 h-4 text-[#667781]" />
                  <input 
                    type="text" 
                    placeholder="Search by username or Chat ID..." 
                    className="flex-1 outline-none text-sm font-medium"
                    value={forwardSearch}
                    onChange={e => setForwardSearch(e.target.value)}
                  />
                  {forwardSearch && <button onClick={() => setForwardSearch('')}><X className="w-4 h-4 text-gray-400" /></button>}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto px-2">
                <div className="p-3">
                  <p className="text-[10px] font-black uppercase text-gray-400 tracking-widest mb-2">My Network</p>
                  {forwardList.length === 0 ? (
                    <div className="p-12 text-center">
                      <UsersIcon className="w-12 h-12 text-gray-200 mx-auto mb-3" />
                      <p className="text-sm text-gray-500 font-medium whitespace-pre-wrap">No friends found matching your search</p>
                    </div>
                  ) : (
                    forwardList.map((f: User) => (
                      <div 
                        key={f.id}
                        onClick={() => {
                          setSelectedForwardIds(prev => 
                            prev.includes(f.id) ? prev.filter(id => id !== f.id) : [...prev, f.id]
                          );
                        }}
                        className={`group flex items-center gap-4 p-4 rounded-xl cursor-pointer transition-all mb-1 ${selectedForwardIds.includes(f.id) ? 'bg-[#00a884]/10 border-[#00a884]' : 'hover:bg-gray-50 border-transparent'} border border-solid`}
                      >
                        <div className="relative">
                          <div className={`w-12 h-12 rounded-full overflow-hidden border-2 transition-all ${selectedForwardIds.includes(f.id) ? 'border-[#00a884] scale-110' : 'border-gray-200'} shadow-sm`}>
                            {f.avatar ? <img src={f.avatar} className="w-full h-full object-cover" /> : <UsersIcon className="m-auto h-full text-[#667781]" />}
                          </div>
                          {selectedForwardIds.includes(f.id) && (
                            <div className="absolute -top-1 -right-1 w-6 h-6 bg-[#00a884] rounded-full flex items-center justify-center border-2 border-white shadow-sm scale-110">
                              <Check className="w-3.5 h-3.5 text-white" />
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="text-sm font-bold text-[#111b21] truncate">{f.username}</h4>
                          <p className="text-[10px] text-[#667781] font-black uppercase tracking-tighter mt-0.5">ID: {f.chatId}</p>
                        </div>
                        <div className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all ${selectedForwardIds.includes(f.id) ? 'bg-[#00a884] border-[#00a884]' : 'border-gray-300'}`}>
                          {selectedForwardIds.includes(f.id) && <Check className="w-4 h-4 text-white" />}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="p-5 bg-white border-t border-gray-100 flex items-center justify-between shadow-[0_-10px_30px_rgba(0,0,0,0.05)]">
                <div className="flex flex-col">
                  <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Recipients</span>
                  <span className="text-sm font-black text-[#00a884]">{selectedForwardIds.length} Selected</span>
                </div>
                <button 
                  disabled={selectedForwardIds.length === 0}
                  onClick={() => {
                    onForward(forwardingMsg, selectedForwardIds);
                    alert(`Message forwarded to ${selectedForwardIds.length} friend(s)`);
                    setForwardingMsg(null);
                  }}
                  className="bg-[#00a884] text-white px-8 py-3 rounded-2xl font-black uppercase tracking-widest text-xs shadow-xl shadow-[#00a884]/30 disabled:opacity-50 disabled:shadow-none hover:bg-[#008f6f] hover:-translate-y-0.5 transition-all active:translate-y-0"
                >
                  Forward Now
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const Dashboard = () => {
  const [friends, setFriends] = useState<User[]>([]);
  const { user, token, logout, updateUser } = useContext(AuthContext)!;
  const [view, setView] = useState<'chats' | 'status' | 'admin' | 'profile'>('chats');
  const [searchId, setSearchId] = useState('');
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [selectedChat, setSelectedChat] = useState<User | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [statuses, setStatuses] = useState<Status[]>([]);
  const [ws, setWs] = useState<WebSocket | null>(null);
  const selectedChatRef = React.useRef<User | null>(null);
  const [typingUsers, setTypingUsers] = useState<Record<string, boolean>>({});
  
  useEffect(() => {
    selectedChatRef.current = selectedChat;
  }, [selectedChat]);

  const [showAbout, setShowAbout] = useState(false);
  const [showMainMenu, setShowMainMenu] = useState(false);

  const [calling, setCalling] = useState<{ type: 'audio' | 'video', partner: User, isIncoming: boolean } | null>(null);

  useEffect(() => {
    const fetchFriends = async () => {
      const data = await api.get('/api/friends', token);
      if (!data.error) setFriends(data);
    };
    fetchFriends();
  }, [token]);

  useEffect(() => {
    if (!user) return;
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const socket = new WebSocket(`${protocol}//${window.location.host}`);
    
    socket.onopen = () => {
      socket.send(JSON.stringify({ type: 'auth', userId: user.id }));
    };

    socket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'message' || data.type === 'message_sent') {
        const message = data.message;
        const currentChat = selectedChatRef.current;
        
        if (data.type === 'message' && currentChat?.id === message.from) {
          // If message received in open chat, mark seen immediately
          socket.send(JSON.stringify({ type: 'seen_all', partnerId: message.from }));
          message.status = 'seen';
        } else if (data.type === 'message') {
          setFriends(prev => prev.map(f => f.id === message.from ? { ...f, unreadCount: (f.unreadCount || 0) + 1 } : f));
        }
        setMessages(prev => [...prev.filter(m => m.id !== message.id), message]);
      }
      if (data.type === 'error') {
        alert('Message Error: ' + data.message);
      }
      if (data.type === 'message_deleted') {
        setMessages(prev => prev.filter(m => m.id !== data.messageId));
      }
      if (data.type === 'typing') {
        setTypingUsers(prev => ({ ...prev, [data.from]: data.isTyping }));
      }
      if (data.type === 'message_delivered') {
        setMessages(prev => prev.map(m => m.id === data.messageId ? { ...m, status: 'delivered' } : m));
      }
      if (data.type === 'messages_seen') {
        setMessages(prev => prev.map(m => (m.from === user.id && m.to === data.from) ? { ...m, status: 'seen' } : m));
      }
      if (data.type === 'reaction') {
        setMessages(prev => prev.map(m => m.id === data.messageId ? { ...m, reactions: data.reactions } : m));
      }
      if (data.type === 'friend_status') {
        setFriends(prev => prev.map(f => f.id === data.userId ? { ...f, isOnline: data.isOnline, lastSeen: data.lastSeen } : f));
        if (selectedChatRef.current?.id === data.userId) {
          setSelectedChat(prev => prev ? { ...prev, isOnline: data.isOnline, lastSeen: data.lastSeen } : null);
        }
      }
      if (data.type === 'blocked_notification') {
        alert('Your account has been blocked by admin.');
        logout();
      }
      if (data.type === 'call_signal') {
        const p = friends.find(u => u.id === data.from) || searchResults.find(u => u.id === data.from) || { id: data.from, username: 'Someone' };
        setCalling({ type: data.callType, partner: p as User, isIncoming: true });
      }
    };

    setWs(socket);
    return () => socket.close();
  }, [user?.id]); // Only reconnect if user ID changes

  const addFriend = async (friendId: string) => {
    const res = await api.post('/api/friends/add', { friendId }, token);
    if (!res.error) {
      const friend = searchResults.find(u => u.id === friendId);
      if (friend) setFriends(prev => [...prev, friend]);
      setSearchResults([]);
      setSearchId('');
    }
  };

  const openChat = async (partner: User) => {
    setSelectedChat(partner);
    setFriends(prev => prev.map(f => f.id === partner.id ? { ...f, unreadCount: 0 } : f));
    const history = await api.get(`/api/messages/${partner.id}`, token);
    if (!history.error) setMessages(history);
    
    // Mark as seen
    api.post('/api/messages/read-all', { partnerId: partner.id }, token);
    if (ws) ws.send(JSON.stringify({ type: 'seen_all', partnerId: partner.id }));
  };

  const handleSetColor = async (friendId: string, color: string) => {
    const res = await api.post('/api/friends/set-color', { friendId, color }, token);
    if (!res.error) {
      setFriends(prev => prev.map(f => f.id === friendId ? { ...f, chatColor: color } : f));
      if (selectedChat?.id === friendId) {
        setSelectedChat({ ...selectedChat, chatColor: color });
      }
    }
  };

  const startCall = (type: 'audio' | 'video') => {
    if (!selectedChat || !ws) return;
    if (selectedChat.isBlockedByMe) return alert('Unblock friend to call.');
    setCalling({ type, partner: selectedChat, isIncoming: false });
    ws.send(JSON.stringify({ type: 'call_signal', to: selectedChat.id, callType: type, signal: 'start' }));
  };

  const handleToggleFriendBlock = async (friendId: string) => {
    const res = await api.post('/api/friends/toggle-block', { friendId }, token);
    if (!res.error) {
      const isBlocked = res.blockedFriends.includes(friendId);
      setFriends(prev => prev.map(f => f.id === friendId ? { ...f, isBlockedByMe: isBlocked } : f));
      if (selectedChat?.id === friendId) {
        setSelectedChat(prev => prev ? { ...prev, isBlockedByMe: isBlocked } : null);
      }
    }
  };

  useEffect(() => {
    const fetchStatuses = async () => {
      const data = await api.get('/api/status', token);
      if (!data.error) setStatuses(data);
    };
    fetchStatuses();
    const interval = setInterval(fetchStatuses, 30000); // 30s
    return () => clearInterval(interval);
  }, [token]);

  const findUser = async () => {
    if (!searchId.trim()) return;
    const res = await api.get(`/api/users/find/${searchId}`, token);
    if (res.id) setSearchResults([res]);
    else setSearchResults([]);
  };

  const handleSendMessage = useCallback((data: any) => {
    if (!selectedChat || !ws) return;
    if (ws.readyState !== WebSocket.OPEN) {
      console.warn('WebSocket not open, readyState:', ws.readyState);
      alert('Connection lost. Reconnecting...');
      if (ws.readyState === WebSocket.CLOSED || ws.readyState === WebSocket.CLOSING) {
        setWs(null);
      }
      return;
    }
    ws.send(JSON.stringify({
      type: 'message',
      to: selectedChat.id,
      ...data
    }));
  }, [selectedChat, ws]);

  const handleTyping = useCallback((isTyping: boolean) => {
    if (!selectedChat || !ws) return;
    ws.send(JSON.stringify({
      type: 'typing',
      to: selectedChat.id,
      isTyping
    }));
  }, [selectedChat, ws]);

  const handleDeleteMessage = useCallback((messageId: string, isGlobal = true) => {
    if (isGlobal && ws) ws.send(JSON.stringify({ type: 'delete_message', messageId }));
    setMessages(prev => prev.filter(m => m.id !== messageId));
  }, [ws]);

  const handleForwardMessage = (msg: Message, friendIds: string[]) => {
    if (!ws) return;
    friendIds.forEach(id => {
      ws.send(JSON.stringify({
        type: 'message',
        to: id,
        content: msg.content,
        mediaUrl: msg.mediaUrl,
        mediaType: msg.mediaType,
        disappearingAfter: msg.disappearingAfter,
        isForwarded: true
      }));
    });
  };

  const handleReaction = (messageId: string, emoji: string) => {
    if (!ws) return;
    ws.send(JSON.stringify({ type: 'reaction', messageId, emoji }));
    // Optimistic update
    setMessages(prev => prev.map(m => {
      if (m.id === messageId) {
        const reactions = { ...(m.reactions || {}) };
        const emojiReactions = [...(reactions[emoji] || [])];
        const userIndex = emojiReactions.indexOf(user!.id);
        if (userIndex === -1) emojiReactions.push(user!.id);
        else emojiReactions.splice(userIndex, 1);
        
        if (emojiReactions.length === 0) delete reactions[emoji];
        else reactions[emoji] = emojiReactions;
        
        return { ...m, reactions };
      }
      return m;
    }));
  };

  const uploadStatus = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    const res = await api.upload('/api/status', formData, token);
    if (!res.error) {
      setStatuses(prev => [res, ...prev]);
    }
  };

  return (
    <div className="h-screen bg-[#f0f2f5] flex overflow-hidden">
      {/* Sidebar Nav */}
      <div className="w-[60px] md:w-[70px] bg-[#f0f2f5] border-r border-[#d1d7db] flex flex-col items-center py-4 gap-6 shrink-0">
        <div 
          onClick={() => setView('profile')}
          className="w-10 h-10 rounded-full bg-white cursor-pointer overflow-hidden ring-2 ring-transparent hover:ring-[#00a884] transition-all shadow-sm"
        >
          {user?.avatar ? <img src={user.avatar} className="w-full h-full object-cover" /> : <User className="text-[#667781] m-auto h-full" />}
        </div>
        <button onClick={() => setView('chats')} className={`p-2 rounded-lg transition-colors ${view === 'chats' ? 'text-[#00a884] bg-white shadow-sm' : 'text-[#667781] hover:text-[#00a884]'}`}>
          <MessageSquare />
        </button>
        <button onClick={() => setView('status')} className={`p-2 rounded-lg transition-colors ${view === 'status' ? 'text-[#00a884] bg-white shadow-sm' : 'text-[#667781] hover:text-[#00a884]'}`}>
          <Bell />
        </button>
        {user?.isAdmin && (
          <button onClick={() => setView('admin')} className={`p-2 rounded-lg transition-colors ${view === 'admin' ? 'text-[#00a884] bg-white shadow-sm' : 'text-[#667781] hover:text-[#00a884]'}`}>
            <ShieldCheck />
          </button>
        )}
        <div className="mt-auto flex flex-col gap-4">
          <div className="relative">
            <button 
              onClick={() => setShowMainMenu(!showMainMenu)} 
              className={`p-2 rounded-lg transition-colors ${showMainMenu ? 'text-[#00a884] bg-white' : 'text-[#667781] hover:text-[#00a884]'}`}
            >
              <MoreVertical />
            </button>
            <AnimatePresence>
              {showMainMenu && (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.9, x: 20 }}
                  animate={{ opacity: 1, scale: 1, x: 0 }}
                  exit={{ opacity: 0, scale: 0.9, x: 20 }}
                  className="absolute bottom-0 left-full ml-2 w-48 bg-white rounded-xl shadow-2xl border border-gray-100 z-50 py-2 overflow-hidden"
                >
                  <button 
                    onClick={() => { setShowAbout(true); setShowMainMenu(false); }}
                    className="w-full px-4 py-3 text-left text-sm font-bold text-[#41525d] hover:bg-[#f5f6f6] flex items-center gap-3 transition-colors"
                  >
                    <UsersIcon className="w-4 h-4 text-[#00a884]" />
                    ABOUT US
                  </button>
                  <div className="h-[1px] bg-gray-100 my-1" />
                  <button 
                    onClick={() => { logout(); setShowMainMenu(false); }}
                    className="w-full px-4 py-3 text-left text-sm font-bold text-red-500 hover:bg-red-50 flex items-center gap-3 transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    Logout
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* About Us Modal */}
      <AnimatePresence>
        {showAbout && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[300] flex items-center justify-center p-4"
            onClick={() => setShowAbout(false)}
          >
            <motion.div 
              initial={{ scale: 0.8, rotateX: 30, opacity: 0 }}
              animate={{ scale: 1, rotateX: 0, opacity: 1 }}
              exit={{ scale: 0.8, rotateX: -30, opacity: 0 }}
              transition={{ type: 'spring', damping: 25, stiffness: 120 }}
              onClick={e => e.stopPropagation()}
              className="w-full max-w-sm bg-gradient-to-br from-[#0b141a] to-[#010101] rounded-[2.5rem] overflow-hidden shadow-[0_50px_120px_rgba(32,168,132,0.15)] border border-white/10 relative"
            >
              {/* Glassmorphic overlay */}
              <div className="absolute inset-0 bg-white/5 opacity-10 pointer-events-none" />
              
              {/* Premium Header */}
              <div className="h-48 bg-[#010101] relative flex flex-col items-center justify-center overflow-hidden border-b border-white/10">
                <div className="absolute inset-0 opacity-20 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')]" />
                <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#010101] to-transparent" />
                
                <motion.div 
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.3 }}
                  className="w-32 h-32 bg-gradient-to-br from-[#202c33] to-[#010101] rounded-full flex items-center justify-center shadow-[0_0_50px_rgba(0,168,132,0.5)] border border-[#00a884]/30 mb-2 relative z-10"
                >
                  <ShieldCheck className="w-16 h-16 text-[#00a884] drop-shadow-[0_0_15px_rgba(0,168,132,1)]" />
                </motion.div>
                <div className="text-[#00a884] text-[10px] font-black tracking-[0.8em] uppercase z-10 opacity-60 drop-shadow-[0_0_8px_rgba(0,168,132,0.6)]">VISTA EDITION 2026</div>
              </div>
              
              <div className="p-10 text-center relative z-10">
                <div className="space-y-8 py-10 border-y border-white/10 mb-10">
                  <div className="space-y-1 text-center">
                    <p className="text-white/40 text-[9px] font-black uppercase tracking-[0.4em] mb-4 underline decoration-[#00a884]/40 underline-offset-8 inline-block">Core Developer</p>
                    <motion.p 
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.5 }}
                      className="text-7xl font-black text-white italic tracking-tighter filter drop-shadow-[0_0_20px_rgba(255,255,255,0.2)]"
                    >
                      NASIR
                    </motion.p>
                  </div>
                  
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.7 }}
                    className="flex flex-col items-center gap-2"
                  >
                    <div className="h-[1px] w-12 bg-[#00a884]/30 mb-1" />
                    <p className="text-[#00a884] text-2xl font-black font-mono tracking-[0.25em] drop-shadow-[0_0_10px_rgba(0,168,132,0.4)]">
                      0306-4320008
                    </p>
                    <p className="text-white/20 text-[10px] font-bold uppercase tracking-widest mt-1">Direct Secure Line</p>
                  </motion.div>
                </div>

                <div className="flex flex-col gap-4">
                  <button 
                    onClick={() => setShowAbout(false)}
                    className="w-full py-5 bg-gradient-to-r from-[#00a884] via-[#06cf9c] to-[#00a884] bg-[length:200%_auto] hover:bg-right text-white rounded-3xl font-black uppercase tracking-[0.3em] text-[10px] shadow-[0_20px_40px_rgba(0,168,132,0.4)] transition-all duration-500 active:scale-[0.95] border border-white/20"
                  >
                    Terminate Session
                  </button>
                  <div className="flex items-center justify-center gap-4 opacity-20">
                    <div className="h-px w-8 bg-white" />
                    <span className="text-[8px] font-black uppercase tracking-[0.5em] text-white">MNA LABS</span>
                    <div className="h-px w-8 bg-white" />
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Sidebar (List) */}
      <div className={`w-full md:w-[350px] lg:w-[400px] border-r border-[#d1d7db] flex flex-col bg-white ${selectedChat ? 'hidden md:flex' : 'flex'}`}>
        <div className="h-[140px] shrink-0 bg-[#0b141a] p-6 flex flex-col justify-between border-b border-white/5 relative overflow-hidden">
          <div className="absolute inset-0 opacity-10 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] pointer-events-none" />
          <div className="absolute top-0 right-0 w-32 h-32 bg-[#00a884] opacity-5 blur-[80px] -mr-16 -mt-16" />
          
          <div className="flex items-center justify-between z-10">
            <h2 className="text-2xl font-black text-white capitalize tracking-tighter flex items-center gap-2">
              {view}
              <span className="w-1.5 h-1.5 bg-[#00a884] rounded-full animate-pulse" />
            </h2>
            <div className="text-[10px] font-black text-[#00a884] uppercase tracking-widest opacity-80 bg-[#00a884]/10 px-2 py-1 rounded-md border border-[#00a884]/20">Active</div>
          </div>
          
          <div className="bg-[#202c33] flex items-center rounded-2xl px-4 shadow-2xl border border-white/5 focus-within:border-[#00a884]/50 transition-all z-10">
            <Search className="text-[#8696a0] w-4 h-4" />
            <input 
              type="text" 
              placeholder="Search ID or Start Conversation"
              value={searchId}
              onChange={e => setSearchId(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && findUser()}
              className="bg-transparent text-[#d1d7db] text-sm p-3 outline-none flex-1 font-medium placeholder:text-[#8696a0]/50"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {view === 'chats' && (
            <div className="flex flex-col">
              {searchResults.length > 0 && (
                <div className="px-4 py-2 bg-[#f0f2f5] text-[10px] text-[#00a884] font-bold uppercase tracking-widest">SEARCH RESULTS</div>
              )}
              {searchResults.map((u: User) => (
                <div 
                  key={u.id}
                  className="flex items-center gap-3 p-3 transition-colors border-b border-gray-100"
                >
                  <div className="w-12 h-12 rounded-full bg-blue-100 overflow-hidden shrink-0">
                    {u.avatar ? <img src={u.avatar} className="w-full h-full object-cover" /> : <User className="text-blue-600 m-auto h-full scale-75" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-[#111b21] font-medium truncate">{u.username}</h4>
                    <p className="text-[#667781] text-[10px] font-mono">ID: {u.chatId}</p>
                  </div>
                  {friends.some(f => f.id === u.id) ? (
                    <button onClick={() => openChat(u)} className="bg-[#00a884] text-white text-[10px] px-3 py-1.5 rounded-full font-bold">Message</button>
                  ) : (
                    <button onClick={() => addFriend(u.id)} className="bg-blue-600 text-white text-[10px] px-3 py-1.5 rounded-full font-bold">Add Friend</button>
                  )}
                </div>
              ))}

              {friends.length > 0 && (
                <div className="px-5 py-3 bg-[#f0f2f5] text-[10px] text-[#667781] font-black uppercase tracking-[0.1em] border-b border-gray-100">MY FRIENDS</div>
              )}
              <div className="flex flex-col">
                <AnimatePresence>
                  {friends.map((f: User, index) => (
                    <motion.div 
                      key={f.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                      onClick={() => openChat(f)}
                      className={`flex items-center gap-4 p-4 cursor-pointer hover:bg-[#f5f6f6] transition-all border-b border-gray-50 last:border-0 relative group ${selectedChat?.id === f.id ? 'bg-[#f0f2f5]' : ''}`}
                    >
                      <div className="relative shrink-0">
                        <div className={`w-14 h-14 rounded-full bg-gray-100 overflow-hidden border-2 transition-all ${f.isOnline ? 'border-[#00a884]' : 'border-gray-100'}`}>
                          {f.avatar ? <img src={f.avatar} className="w-full h-full object-cover" /> : <User className="text-[#667781] m-auto h-full scale-75" />}
                        </div>
                        <div className={`absolute bottom-0.5 right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white shadow-sm transition-colors duration-300 ${f.isOnline ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]' : 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]'}`} />
                      </div>
                      <div className="flex-1 min-w-0 pr-2">
                        <div className="flex justify-between items-start mb-0.5">
                          <h4 className="text-[#111b21] font-bold truncate text-[15px]">{f.username}</h4>
                        </div>
                        <div className="flex justify-between items-center">
                          {typingUsers[f.id] ? (
                            <p className="text-[#00a884] text-[13px] font-black italic">typing...</p>
                          ) : (
                            <p className="text-[#667781] text-[13px] truncate font-medium">
                              {messages.filter(m => m.from === f.id || m.to === f.id).at(-1)?.content || 'Tap to send message'}
                            </p>
                          )}
                          {(f.unreadCount || 0) > 0 && (
                            <div className="bg-[#00a884] text-white text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center shadow-sm">
                              {f.unreadCount}
                            </div>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>

              {friends.length === 0 && searchResults.length === 0 && (
                <div className="p-12 text-center">
                  <div className="w-16 h-16 bg-[#f0f2f5] rounded-full flex items-center justify-center m-auto mb-4">
                    <Users className="text-[#667781]" />
                  </div>
                  <p className="text-[#667781] text-sm">No friends added yet.<br/>Search a Chat ID to find people.</p>
                </div>
              )}
            </div>
          )}

          {view === 'status' && (
            <div className="flex flex-col p-4 gap-6">
              <div className="flex items-center gap-4">
                <label className="relative cursor-pointer group">
                  <div className="w-14 h-14 rounded-full bg-[#f0f2f5] border-2 border-[#00a884] p-0.5 flex items-center justify-center overflow-hidden">
                    {user?.avatar ? <img src={user.avatar} className="w-full h-full object-cover" /> : <Plus className="text-[#00a884]" />}
                  </div>
                  <input type="file" className="hidden" onChange={uploadStatus} accept="image/*,video/*,audio/*" />
                </label>
                <div>
                  <h4 className="text-[#111b21] font-medium">My Status</h4>
                  <p className="text-[#667781] text-xs">Tap to add status update</p>
                </div>
              </div>

              <div className="space-y-4">
                <p className="text-[10px] text-[#667781] font-bold uppercase tracking-widest">Recent Updates</p>
                {statuses.map(s => (
                  <div key={s.id} className="flex items-center gap-4 cursor-pointer hover:bg-[#f5f6f6] p-2 rounded-lg transition-colors border-b border-gray-50 last:border-0 pb-3">
                    <div className="w-12 h-12 rounded-full border-2 border-[#00a884] p-0.5">
                      <div className="w-full h-full rounded-full bg-gray-100 overflow-hidden">
                         {s.avatar ? <img src={s.avatar} className="w-full h-full object-cover" /> : <User className="text-[#667781] m-auto h-full scale-75" />}
                      </div>
                    </div>
                    <div>
                      <h5 className="text-[#111b21] text-sm font-medium">{s.username}</h5>
                      <p className="text-[#667781] text-xs">{format(new Date(s.createdAt), 'HH:mm')}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {view === 'admin' && <AdminTab token={token!} />}
          {view === 'profile' && <ProfileTab user={user!} token={token!} onUpdate={updateUser} />}
        </div>
      </div>

      {/* Main Container / Chat Area */}
      <div className={`flex-1 ${selectedChat ? 'flex' : 'hidden md:flex'} items-center justify-center bg-[#222e35] relative`}>
        {calling && (
          <div className="absolute inset-0 z-50 bg-[#0b141a] flex flex-col items-center justify-center text-white p-6">
            <motion.div 
              animate={{ scale: [1, 1.1, 1] }} 
              transition={{ repeat: Infinity, duration: 2 }}
              className="w-32 h-32 rounded-full bg-[#202c33] flex items-center justify-center mb-8 overflow-hidden shadow-2xl border-4 border-[#00a884]"
            >
               {calling.partner.avatar ? <img src={calling.partner.avatar} className="w-full h-full object-cover" /> : <User className="w-16 h-16 text-[#8696a0]" />}
            </motion.div>
            <h2 className="text-2xl font-bold mb-2">{calling.partner.username}</h2>
            <p className="text-[#00a884] animate-pulse mb-12">
              {calling.isIncoming ? `Incoming ${calling.type} call...` : `Calling ${calling.type}...`}
            </p>
            <div className="flex gap-12">
              <button 
                onClick={() => setCalling(null)}
                className="w-16 h-16 bg-red-500 rounded-full flex items-center justify-center shadow-lg hover:bg-red-600 transition-colors"
              >
                <X className="w-8 h-8" />
              </button>
              {calling.isIncoming && (
                <button 
                  onClick={() => setCalling(null)}
                  className="w-16 h-16 bg-[#00a884] rounded-full flex items-center justify-center shadow-lg hover:bg-[#06cf9c] transition-colors"
                >
                  {calling.type === 'video' ? <VideoCall className="w-8 h-8" /> : <Phone className="w-8 h-8" />}
                </button>
              )}
            </div>
          </div>
        )}
        {selectedChat ? (
          <ChatRoom 
            currentUser={user}
            partner={selectedChat}
            messages={messages.filter(m => (m.from === user?.id && m.to === selectedChat.id) || (m.from === selectedChat.id && m.to === user?.id))}
            onSendMessage={handleSendMessage}
            onTyping={handleTyping}
            onStartCall={startCall}
            onReact={handleReaction}
            onDeleteMessage={handleDeleteMessage}
            onForward={handleForwardMessage}
            onSetColor={handleSetColor}
            onToggleBlock={handleToggleFriendBlock}
            friendsList={friends}
            typingUser={typingUsers[selectedChat.id] ? selectedChat.id : null}
            onBack={() => setSelectedChat(null)}
            token={token}
          />
        ) : (
          <div className="text-center flex flex-col items-center gap-4 max-w-md px-6">
            <div className="w-24 h-24 bg-[#2a3942] rounded-full flex items-center justify-center">
              <MessageSquare className="w-12 h-12 text-[#8696a0]" />
            </div>
            <h2 className="text-[#e9edef] text-2xl font-light">MNA for Web</h2>
            <p className="text-[#8696a0] text-sm leading-relaxed">
              Send and receive messages without keeping your phone online. Use MNA on up to 4 linked devices and 1 phone at the same time.
            </p>
            <div className="mt-8 flex items-center gap-2 text-[#8696a0] text-xs">
              <ShieldCheck className="w-4 h-4" />
              End-to-end encrypted
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const ProfileTab = ({ user, token, onUpdate }: { user: User, token: string, onUpdate: (u: User) => void }) => {
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const res = await api.post('/api/users/profile', { password }, token);
    if (!res.error) onUpdate(res);
    setLoading(false);
    setPassword('');
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('avatar', file);
    const res = await api.upload('/api/users/profile', formData, token);
    if (!res.error) onUpdate(res);
  };

  return (
    <div className="p-6 flex flex-col gap-8 bg-white h-full">
      <div className="flex flex-col items-center gap-4">
        <label className="relative cursor-pointer group">
           <div className="w-32 h-32 rounded-full bg-[#f0f2f5] overflow-hidden border border-gray-100 shadow-lg">
             {user.avatar ? <img src={user.avatar} className="w-full h-full object-cover" /> : <User className="w-full h-full text-[#667781] scale-50" />}
           </div>
           <div className="absolute inset-0 bg-black/20 rounded-full opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
              <ImageIcon className="text-white" />
           </div>
           <input type="file" className="hidden" onChange={handleAvatarChange} accept="image/*" />
        </label>
        <div className="text-center">
          <h3 className="text-[#111b21] text-xl font-bold">{user.username}</h3>
          <p className="text-[#00a884] font-mono text-sm mt-1 uppercase tracking-tight">Chat ID: {user.chatId}</p>
        </div>
      </div>

      <form onSubmit={handleUpdate} className="space-y-4">
        <div>
          <label className="block text-[#667781] text-[10px] mb-1 uppercase tracking-widest font-bold">Privacy Settings</label>
          <input 
            type="password" 
            value={password}
            onChange={e => setPassword(e.target.value)}
            className="w-full bg-[#f0f2f5] border border-transparent text-[#111b21] rounded-lg p-3 outline-none focus:border-[#00a884] transition-all"
            placeholder="Change Password"
          />
        </div>
        <button 
          type="submit"
          disabled={loading}
          className="w-full bg-[#00a884] text-white font-bold py-3 rounded-lg hover:bg-[#06cf9c] shadow-md transition-all active:scale-[0.98] disabled:opacity-50"
        >
          {loading ? 'Saving Changes...' : 'Save Profile'}
        </button>
      </form>
    </div>
  );
};

const AdminTab = ({ token }: { token: string }) => {
  const [users, setUsers] = useState<User[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [changingPass, setChangingPass] = useState<{ id: string, pass: string } | null>(null);
  
  useEffect(() => {
    const fetchData = async () => {
      const uData = await api.get('/api/admin/users', token);
      const sData = await api.get('/api/admin/stats', token);
      if (!uData.error) setUsers(uData);
      if (!sData.error) setStats(sData);
    };
    fetchData();
  }, [token]);

  const toggleBlock = async (id: string) => {
    const res = await api.post(`/api/admin/users/${id}/toggle-block`, {}, token);
    if (res.error) return alert(res.error);
    setUsers(prev => prev.map(u => u.id === id ? { ...u, isBlocked: !u.isBlocked } : u));
    const sData = await api.get('/api/admin/stats', token);
    setStats(sData);
  };

  const changePassword = async (id: string) => {
    if (!changingPass || !changingPass.pass) return;
    const res = await api.post(`/api/admin/users/${id}/change-password`, { password: changingPass.pass }, token);
    if (res.error) return alert(res.error);
    setChangingPass(null);
    alert('Password changed successfully');
  };

  return (
    <div className="p-6 space-y-8 bg-white h-full overflow-y-auto">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black text-[#111b21] tracking-tight">Admin Console</h2>
          <p className="text-[#667781] text-xs font-medium">Network Oversight & Security</p>
        </div>
        <ShieldCheck className="text-[#00a884] w-8 h-8" />
      </div>

      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total Users', value: stats.totalUsers, icon: Users, color: 'from-[#00a884] to-[#06cf9c]' },
            { label: 'Messages', value: stats.totalMessages, icon: MessageSquare, color: 'from-blue-500 to-indigo-600' },
            { label: 'Status Hits', value: stats.totalStatuses, icon: Clock, color: 'from-purple-500 to-pink-600' },
            { label: 'Online Now', value: stats.onlineUsers, icon: User, color: 'from-orange-500 to-red-500', pulse: true }
          ].map((stat, i) => (
            <motion.div 
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className={`bg-gradient-to-br ${stat.color} p-4 rounded-2xl text-white shadow-lg relative overflow-hidden`}
            >
              <stat.icon className="w-8 h-8 mb-2 opacity-20 absolute -right-2 -top-2 scale-150 rotate-12" />
              <div className="relative z-10">
                <div className="flex items-center gap-1.5 mb-1">
                  <h5 className="text-[10px] uppercase font-bold opacity-80 tracking-widest">{stat.label}</h5>
                  {stat.pulse && <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />}
                </div>
                <p className="text-3xl font-black">{stat.value}</p>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      <div className="space-y-4">
        <div className="flex items-center justify-between px-2">
          <p className="text-[10px] text-[#667781] font-bold uppercase tracking-widest">Network Access Management</p>
          <span className="text-[9px] bg-gray-100 text-[#667781] px-2 py-0.5 rounded-full font-bold">{users.length} Total</span>
        </div>
        
        <div className="grid gap-4">
          <AnimatePresence>
            {users.map((u, index) => (
              <motion.div 
                key={u.id} 
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                className="bg-[#f0f2f5] p-5 rounded-2xl flex flex-col gap-4 shadow-sm border border-gray-100 hover:shadow-md transition-shadow"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-white overflow-hidden border border-gray-200 shrink-0">
                    {u.avatar ? <img src={u.avatar} className="w-full h-full object-cover" /> : <User className="m-auto h-full text-[#667781] scale-75" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h4 className="text-[#111b21] font-bold truncate">{u.username}</h4>
                      {u.isAdmin && <span className="text-[9px] bg-[#00a884] text-white px-2 py-0.5 rounded-full font-bold uppercase">Admin</span>}
                    </div>
                    <p className="text-[#667781] text-[10px] font-mono mt-0.5">Chat ID: {u.chatId}</p>
                  </div>
                  <div className={`w-2.5 h-2.5 rounded-full shadow-sm ${u.isBlocked ? 'bg-red-500' : 'bg-green-500'}`} />
                </div>
                
                {!u.isAdmin && (
                  <div className="flex flex-col gap-3 pt-3 border-t border-gray-200">
                    {changingPass?.id === u.id ? (
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="flex gap-2">
                        <input 
                          type="password" 
                          placeholder="New Pass" 
                          value={changingPass.pass}
                          onChange={e => setChangingPass({ ...changingPass, pass: e.target.value })}
                          className="flex-1 text-sm p-2 rounded-lg bg-white border border-gray-200 outline-none focus:border-[#00a884]"
                        />
                        <button onClick={() => changePassword(u.id)} className="bg-[#00a884] text-white text-xs px-4 rounded-lg font-bold">Save</button>
                        <button onClick={() => setChangingPass(null)} className="text-[#667781] p-2"><X className="w-4 h-4" /></button>
                      </motion.div>
                    ) : (
                      <div className="flex gap-3">
                        <button 
                          onClick={() => setChangingPass({ id: u.id, pass: '' })}
                          className="flex-1 bg-white text-[#111b21] border border-gray-200 py-2.5 rounded-xl text-[11px] font-bold hover:bg-gray-50 flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
                        >
                          <ShieldCheck className="w-3.5 h-3.5 text-[#00a884]" /> Change Password
                        </button>
                        <button 
                          onClick={() => toggleBlock(u.id)}
                          className={`flex-1 py-2.5 rounded-xl text-[11px] font-bold transition-all flex items-center justify-center gap-2 active:scale-[0.98] ${u.isBlocked ? 'bg-red-500 text-white hover:bg-red-600 shadow-lg shadow-red-500/20' : 'bg-[#111b21] text-white hover:bg-black shadow-lg shadow-black/10'}`}
                        >
                          {u.isBlocked ? 'Unblock User' : 'Revoke Access'}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default function App() {
  const { user } = useContext(AuthContext)!;

  return (
    <div className="bg-[#111b21] selection:bg-[#00a884]/30">
      {user ? <Dashboard /> : <Login />}
    </div>
  );
}
