import React, { useState, useEffect } from 'react';
import { Search, Send, Clock, User } from 'lucide-react';
import { collection, query, where, onSnapshot, addDoc, updateDoc, doc, getDoc, orderBy } from 'firebase/firestore';
import { db } from '@/src/lib/firebase';
import { useAuth } from '@/src/contexts/AuthContext';
import { Message, Chat } from '@/src/types';
import { cn } from '@/src/lib/utils';

export default function Messages() {
  const { user } = useAuth();
  const [chats, setChats] = useState<(Chat & { otherUser?: any })[]>([]);
  const [activeChat, setActiveChat] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);

  // Fetch chats
  useEffect(() => {
    if (!user) return;

    const chatsRef = collection(db, 'chats');
    const q = query(chatsRef, where('participants', 'array-contains', user.uid));
    
    const unsubscribe = onSnapshot(q, async (snapshot) => {
      const chatList = await Promise.all(
        snapshot.docs.map(async d => {
          const chat = { id: d.id, ...d.data() } as Chat;
          const otherId = chat.participants.find(p => p !== user.uid);
          const otherSnap = await getDoc(doc(db, 'users', otherId));
          return { ...chat, otherUser: otherSnap.data() };
        })
      );
      // Sort by updatedAt desc
      chatList.sort((a, b) => b.updatedAt - a.updatedAt);
      setChats(chatList);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  // Fetch messages for active chat
  useEffect(() => {
    if (!activeChat) return;

    const messagesRef = collection(db, 'chats', activeChat, 'messages');
    const q = query(messagesRef, orderBy('timestamp', 'asc'));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgList = snapshot.docs.map(d => ({
        id: d.id,
        ...d.data()
      })) as Message[];
      setMessages(msgList);
    });

    return () => unsubscribe();
  }, [activeChat]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !activeChat || !user) return;

    const chat = chats.find(c => c.id === activeChat);
    const receiverId = chat?.participants.find(p => p !== user.uid);

    try {
      const message = {
        chatId: activeChat,
        senderId: user.uid,
        receiverId,
        content: newMessage,
        timestamp: Date.now(),
        read: false
      };
      
      await addDoc(collection(db, 'chats', activeChat, 'messages'), message);
      
      // Update last message in chat
      await updateDoc(doc(db, 'chats', activeChat), {
        lastMessage: newMessage,
        updatedAt: Date.now()
      });
      
      setNewMessage('');
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) return <div className="flex justify-center py-20"><div className="h-10 w-10 animate-spin rounded-full border-4 border-orange-600 border-t-transparent" /></div>;

  return (
    <div className="flex h-[calc(100vh-12rem)] overflow-hidden rounded-3xl border border-neutral-100 bg-white">
      {/* Sidebar: Chat List */}
      <div className="w-80 border-r border-neutral-100 flex flex-col">
        <div className="p-6 border-b border-neutral-100">
          <h2 className="text-xl font-bold text-neutral-900">Messages</h2>
          <div className="relative mt-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
            <input 
              placeholder="Search chats..."
              className="w-full rounded-xl bg-neutral-50 px-9 py-2 text-sm outline-none focus:ring-2 focus:ring-orange-100"
            />
          </div>
        </div>
        <div className="flex-grow overflow-y-auto">
          {chats.map(chat => (
            <button
              key={chat.id}
              onClick={() => setActiveChat(chat.id)}
              className={cn(
                "w-full flex items-center gap-3 p-4 transition-all text-left",
                activeChat === chat.id ? "bg-orange-50 border-r-4 border-orange-600" : "hover:bg-neutral-50"
              )}
            >
              <div className="h-12 w-12 rounded-full bg-neutral-100 flex items-center justify-center font-bold text-neutral-500">
                {chat.otherUser?.displayName?.[0] || '?'}
              </div>
              <div className="flex-grow min-w-0">
                <div className="flex justify-between items-baseline">
                  <h3 className="font-bold text-neutral-900 truncate">{chat.otherUser?.displayName}</h3>
                  <span className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider">
                    {new Date(chat.updatedAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                  </span>
                </div>
                <p className="text-xs text-neutral-500 truncate mt-0.5">{chat.lastMessage || 'Start a conversation'}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Main: Chat View */}
      <div className="flex-grow flex flex-col bg-neutral-50/30">
        {activeChat ? (
          <>
            {/* Header */}
            <div className="p-4 border-b border-neutral-100 bg-white flex items-center gap-3">
               <div className="h-10 w-10 rounded-full bg-orange-100 flex items-center justify-center font-bold text-orange-600">
                {chats.find(c => c.id === activeChat)?.otherUser?.displayName[0]}
              </div>
              <div>
                <h3 className="font-bold text-neutral-900">{chats.find(c => c.id === activeChat)?.otherUser?.displayName}</h3>
                <span className="text-[10px] text-green-500 font-bold uppercase tracking-wider">Online</span>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-grow overflow-y-auto p-6 space-y-4">
              {messages.map(msg => (
                <div 
                  key={msg.id}
                  className={cn(
                    "flex flex-col max-w-[80%] rounded-2xl p-4",
                    msg.senderId === user?.uid 
                      ? "ml-auto bg-orange-600 text-white rounded-tr-none shadow-lg shadow-orange-100" 
                      : "mr-auto bg-white border border-neutral-100 rounded-tl-none shadow-sm"
                  )}
                >
                  <p className="text-sm font-medium leading-relaxed">{msg.content}</p>
                  <span className={cn(
                    "mt-2 text-[10px] font-bold uppercase tracking-widest",
                    msg.senderId === user?.uid ? "text-orange-100/70" : "text-neutral-400"
                  )}>
                    {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              ))}
            </div>

            {/* Input */}
            <form onSubmit={handleSendMessage} className="p-4 bg-white border-t border-neutral-100">
              <div className="relative">
                <input 
                  value={newMessage}
                  onChange={e => setNewMessage(e.target.value)}
                  placeholder="Type a message..."
                  className="w-full rounded-2xl border border-neutral-100 bg-neutral-50 py-4 pl-6 pr-16 outline-none focus:ring-2 focus:ring-orange-100 transition-all"
                />
                <button 
                  type="submit"
                  className="absolute right-2 top-1/2 -translate-y-1/2 h-10 w-10 rounded-xl bg-orange-600 text-white flex items-center justify-center hover:bg-orange-700 transition-all shadow-lg shadow-orange-100"
                >
                  <Send className="h-5 w-5" />
                </button>
              </div>
            </form>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center flex-grow space-y-4">
            <div className="h-20 w-20 rounded-full bg-neutral-100 flex items-center justify-center text-neutral-400">
              <MessageSquare className="h-10 w-10" />
            </div>
            <div className="text-center">
              <h3 className="text-lg font-bold text-neutral-900">Select a chat</h3>
              <p className="text-sm text-neutral-500 mt-1">Directly communicate with property owners and tenants.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function MessageSquare({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
    </svg>
  );
}
