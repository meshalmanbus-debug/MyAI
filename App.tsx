import React, { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { 
  Send, Crown, Cpu, Database, Terminal, ShieldAlert,
  Volume2, VolumeX, Languages, Ear, Network, User, Copy, Check,
  BrainCircuit, Sparkles, Loader2, Paperclip, X, Image as ImageIcon, FileText,
  Plus, MessageSquare, Trash2, Menu
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export interface Attachment {
  name: string;
  type: string;
  data: string; // base64
}

interface Message {
  id: string;
  sender: string;
  content: string;
  timestamp: string;
  isUser: boolean;
  status?: 'sending' | 'delivered' | 'error';
  translation?: string;
  audio?: string;
  attachments?: Attachment[];
  channel: 'MAIN' | 'PRIVATE_ARCHITECT' | 'PRIVATE_RESEARCHER' | 'PRIVATE_DEVELOPER';
}

interface ChatSession {
  id: string;
  title: string;
  updatedAt: number;
  messages: Message[];
}

const AGENTS = [
  { id: 'النائب', name: 'النائب', role: 'اليد اليمنى، ملخص النقاشات وموزع المهام', icon: BrainCircuit, color: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/30', hex: '#fbbf24' },
  { id: 'المهندس', name: 'المهندس', role: 'كبير مهندسي النظم والتخطيط', icon: Cpu, color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30', hex: '#34d399' },
  { id: 'الباحث', name: 'الباحث', role: 'خبير التنقيب والتحليل المعرفي', icon: Database, color: 'text-cyan-400', bg: 'bg-cyan-500/10', border: 'border-cyan-500/30', hex: '#22d3ee' },
  { id: 'المطور', name: 'المطور', role: 'المنفذ التقني والبرمجي', icon: Terminal, color: 'text-violet-400', bg: 'bg-violet-500/10', border: 'border-violet-500/30', hex: '#a78bfa' },
  { id: 'الناقد', name: 'الناقد', role: 'مقوم الجودة واكتشاف الثغرات', icon: ShieldAlert, color: 'text-rose-400', bg: 'bg-rose-500/10', border: 'border-rose-500/30', hex: '#fb7185' }
];

let sharedAudioContext: any = null;
const getSharedAudioContext = () => {
    if (!sharedAudioContext) {
        sharedAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (sharedAudioContext.state === 'suspended') {
        sharedAudioContext.resume();
    }
    return sharedAudioContext;
};

const CodeBlock = ({ node, inline, className, children, ...props }: any) => {
  const match = /language-(\w+)/.exec(className || '');
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(String(children).replace(/\n$/, ''));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!inline && match) {
    return (
      <div className="relative group rounded-lg overflow-hidden bg-[#101014] my-4 border border-zinc-800" dir="ltr">
        <div className="flex items-center justify-between px-4 py-2 bg-black/50 border-b border-zinc-800">
          <span className="text-xs text-zinc-400 font-mono uppercase tracking-wider">{match[1]}</span>
          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-medium text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
          >
             {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
             {copied ? 'تم النسخ' : 'نسخ الكود'}
          </button>
        </div>
        <div className="p-4 overflow-x-auto text-sm text-zinc-300 font-mono leading-relaxed text-left" dir="ltr">
          <code className={className} {...props}>
            {children}
          </code>
        </div>
      </div>
    );
  }

  return (
    <code className="bg-white/10 text-amber-400 px-1.5 py-0.5 rounded text-sm font-mono mx-1" {...props}>
      {children}
    </code>
  );
};

const MessageItem = React.memo(({ m, setSelectedImage, handleTranslate, isTranslating, handleSpeak, isSpeaking }: any) => {
  const [hasCopied, setHasCopied] = useState(false);

  const handleCopy = () => {
    if (m?.content) {
      navigator.clipboard.writeText(m.content);
      setHasCopied(true);
      setTimeout(() => setHasCopied(false), 2000);
    }
  };

  if (!m) return null;
  const isUser = m.isUser;

  if (isUser) {
     return (
        <motion.div 
           key={m.id} 
           initial={{ opacity: 0, scale: 0.98, y: 10 }}
           animate={{ opacity: 1, scale: 1, y: 0 }}
           className="w-full min-w-0 bg-gradient-to-br from-[#180e00] to-[#0a0600] border border-amber-500/30 p-6 md:p-8 rounded-2xl relative shadow-[0_15px_50px_rgba(245,158,11,0.08)] backdrop-blur-sm group"
         >
           <div className="absolute -top-3 right-8 bg-gradient-to-r from-amber-600 to-yellow-500 px-4 py-1 text-[#050505] text-[11px] font-bold tracking-widest uppercase rounded-sm shadow-[0_0_20px_rgba(245,158,11,0.4)] flex items-center gap-2">
              <Crown className="w-3.5 h-3.5" /> الأوامر السيادية
           </div>
           
            <div className="absolute top-4 left-4 opacity-0 group-hover:opacity-100 transition-opacity">
                 <button 
                    onClick={handleCopy}
                    className="p-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-500/60 hover:text-amber-500 transition-colors"
                    title="نسخ النص"
                  >
                    {hasCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                 </button>
            </div>
           {m.attachments && m.attachments.length > 0 && (
              <div className="flex flex-wrap gap-4 mb-6">
                 {m.attachments.map((att: any, idx: number) => (
                    <div key={idx} className="w-24 h-24 rounded-lg bg-black/40 border border-amber-500/30 overflow-hidden flex items-center justify-center">
                       {att.type.startsWith('image/') ? (
                         <img src={att.data} alt={att.name} className="w-full h-full object-cover opacity-80 cursor-pointer hover:opacity-100 transition-opacity" onClick={() => setSelectedImage(att.data)} />
                       ) : (
                         <FileText className="w-8 h-8 text-amber-500/60" />
                       )}
                    </div>
                 ))}
              </div>
           )}
           <div className="text-amber-50/90 text-[16px] md:text-xl font-medium tracking-wide leading-relaxed markdown-body">
              <ReactMarkdown 
                remarkPlugins={[remarkGfm]}
                components={{
                  img: ({node, ...props}) => (
                    <img 
                      {...props} 
                      className="max-w-full h-auto rounded-lg cursor-pointer hover:opacity-90 transition-opacity my-4 border border-white/10" 
                      onClick={() => setSelectedImage(props.src || null)}
                      alt={props.alt || ''}
                      referrerPolicy="no-referrer"
                    />
                  ),
                  code: CodeBlock
                }}
              >
                {m.content}
              </ReactMarkdown>
           </div>
           {m.status && (
             <div className="absolute bottom-2 left-4 flex items-center gap-1.5 opacity-50">
                <div className={`w-1.5 h-1.5 rounded-full ${m.status === 'sending' ? 'bg-amber-500 animate-pulse' : m.status === 'delivered' ? 'bg-emerald-500' : 'bg-rose-500'}`} />
             </div>
           )}
        </motion.div>
     )
  } else {
     const agent = AGENTS.find(a => m.sender.includes(a.name));
     const accentColor = agent ? agent.hex : '#9ca3af';
     const Icon = agent ? agent.icon : Sparkles;
     
     return (
        <motion.div 
          key={m.id}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="flex gap-4 w-full group min-w-0"
        >
           {/* Thread Node */}
           <div className="flex flex-col items-center mt-3 shrink-0">
              <div className="w-4 h-4 rounded-full border-2 border-[#030305] shadow-[0_0_15px_currentColor] relative flex items-center justify-center animate-pulse" style={{ backgroundColor: accentColor, color: accentColor }}>
                 <div className="absolute inset-0 rounded-full animate-ping opacity-20" style={{ backgroundColor: accentColor }} />
              </div>
              <div className="w-0.5 h-full mt-3 opacity-20 bg-gradient-to-b" style={{ backgroundImage: `linear-gradient(to bottom, ${accentColor}, transparent)` }} />
           </div>

           {/* Agent Content */}
           <div className="flex-1 bg-[#08080a] border border-white/5 hover:border-white/10 transition-colors p-6 md:p-8 rounded-[2rem] rounded-tr-none relative shadow-[0_10px_40px_rgba(0,0,0,0.5)] min-w-0">
              <div className="flex justify-between items-start mb-3">
                 <div className="flex items-center gap-2">
                    <Icon className="w-4 h-4 shrink-0" style={{ color: accentColor }} />
                    <span className="font-bold text-sm tracking-wide" style={{ color: accentColor }}>{m.sender}</span>
                 </div>
                 <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                    <button 
                       onClick={handleCopy}
                       className="p-1.5 rounded bg-white/5 hover:bg-white/10 text-zinc-400"
                       title="نسخ النص"
                     >
                       {hasCopied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                    <button 
                       onClick={() => handleTranslate(m)}
                       disabled={isTranslating}
                       className={`p-1.5 rounded bg-white/5 hover:bg-white/10 text-zinc-400 ${isTranslating ? 'animate-pulse text-amber-500' : ''}`}
                     >
                       <Languages className="w-3.5 h-3.5" />
                    </button>
                    <button 
                       onClick={() => handleSpeak(m)}
                       className={`p-1.5 rounded bg-white/5 hover:bg-white/10 text-zinc-400 ${isSpeaking ? 'text-blue-400 animate-pulse' : ''}`}
                     >
                       <Ear className="w-3.5 h-3.5" />
                    </button>
                 </div>
              </div>
              <div className="text-zinc-100 text-[16px] md:text-[18px] leading-relaxed tracking-wide font-medium markdown-body drop-shadow-sm overflow-hidden break-words">
                 <ReactMarkdown 
                   remarkPlugins={[remarkGfm]}
                   components={{
                     img: ({node, ...props}) => (
                       <img 
                         {...props} 
                         className="max-w-full h-auto rounded-lg cursor-pointer hover:opacity-90 transition-opacity my-4 border border-white/10 shadow-lg" 
                         onClick={() => setSelectedImage(props.src || null)}
                         alt={props.alt || ''}
                         referrerPolicy="no-referrer"
                       />
                     ),
                     code: CodeBlock
                   }}
                 >
                   {m.content}
                 </ReactMarkdown>
              </div>

              {m.translation && (
                 <div className="mt-4 pt-4 border-t border-white/5">
                    <div className="flex items-center gap-2 mb-2">
                       <Languages className="w-3 h-3 text-zinc-500" />
                       <span className="text-[10px] uppercase tracking-widest text-zinc-500">System Translation</span>
                    </div>
                    <p className="text-sm text-zinc-400 leading-relaxed font-sans">{m.translation}</p>
                 </div>
              )}
           </div>
        </motion.div>
     )
  }
});

function App() {
  const initMessage: Message = {
      id: 'init-' + Date.now(),
      sender: 'المهندس',
      isUser: false,
      content: 'سيدي، مجلس الوكلاء النخبوي جاهز ومُفعل بكامل طاقته المقدرة. غايتنا الوحيدة هي تحقيق تطلعاتك وإنجاز مهامك بأعلى المعايير الممكنة. ما هي توجيهاتك الأولى؟',
      timestamp: new Date().toLocaleTimeString(),
      channel: 'MAIN'
  };

  const [sessions, setSessions] = useState<ChatSession[]>(() => {
      try {
          const saved = localStorage.getItem('ai_council_sessions_v1');
          if (saved) {
              const parsed = JSON.parse(saved);
              if (Array.isArray(parsed) && parsed.length > 0) return parsed.sort((a: ChatSession, b: ChatSession) => b.updatedAt - a.updatedAt);
          }
      } catch (e) {}
      
      let savedV2 = null;
      try {
          savedV2 = localStorage.getItem('ai_council_messages_v2');
      } catch (e) {}

      if (savedV2) {
         try {
             const msgs = JSON.parse(savedV2);
             const id = Date.now().toString();
             return [{
                 id,
                 title: 'محادثة سابقة',
                 updatedAt: Date.now(),
                 messages: msgs
             }];
         } catch(e) {}
      }
      
      return [{
         id: Date.now().toString(),
         title: 'محادثة جديدة',
         updatedAt: Date.now(),
         messages: [initMessage]
      }];
  });

  const [currentSessionId, setCurrentSessionId] = useState<string>(() => {
      try {
          const saved = localStorage.getItem('ai_council_sessions_v1');
          if (saved) {
              const parsed = JSON.parse(saved);
              if (Array.isArray(parsed) && parsed.length > 0) return parsed.sort((a: ChatSession, b: ChatSession) => b.updatedAt - a.updatedAt)[0].id;
          }
      } catch(e) {}
      return sessions && sessions[0] ? sessions[0].id : Date.now().toString();
  });

  const setMessages = (setter: Message[] | ((prev: Message[]) => Message[])) => {
      setSessions(prevSessions => {
          return prevSessions.map(sess => {
              if (sess.id === currentSessionId) {
                  const safeMessages = Array.isArray(sess.messages) ? sess.messages : [];
                  const newMessages = typeof setter === 'function' ? setter(safeMessages) : setter;
                  let newTitle = sess.title;
                  if (sess.title === 'محادثة جديدة' && newMessages.length > 1) {
                     const firstUserMsg = newMessages.find(m => m && m.isUser);
                     if (firstUserMsg) {
                        newTitle = firstUserMsg.content.substring(0, 30) + '...';
                     }
                  }
                  return { ...sess, messages: newMessages, title: newTitle, updatedAt: Date.now() };
              }
              return sess;
          });
      });
  };

  const currentSessionMessages = sessions?.find?.(s => s?.id === currentSessionId)?.messages;
  const messages = Array.isArray(currentSessionMessages) ? currentSessionMessages : [];

  const [input, setInput] = useState('');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [translatingId, setTranslatingId] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [activeChannel, setActiveChannel] = useState<'MAIN' | 'PRIVATE_ARCHITECT' | 'PRIVATE_RESEARCHER' | 'PRIVATE_DEVELOPER'>('MAIN');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<any>(null);

  useEffect(() => {
    try {
      const cleanSessions = sessions.map(sess => ({
          ...sess,
          messages: sess.messages ? sess.messages.map(m => {
              if (!m) return m;
              const { audio, ...rest } = m;
              if (rest.attachments) {
                  rest.attachments = rest.attachments.map(a => 
                      (a.data && a.data.length > 500000) ? { ...a, data: '' } : a
                  );
              }
              return rest;
          }) : []
      })).slice(0, 10); // Keep max 10 sessions to prevent bloating
      localStorage.setItem('ai_council_sessions_v1', JSON.stringify(cleanSessions));
    } catch(e) {}
    scrollToBottom();
  }, [sessions, currentSessionId, activeChannel]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  };

  const playSound = React.useCallback((type: 'beep' | 'error' | 'sent' | 'receive' | 'keypress') => {
    if (isMuted) return;
    try {
        const audioContext = getSharedAudioContext();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);

        const now = audioContext.currentTime;

        if (type === 'keypress') {
            oscillator.type = 'triangle';
            oscillator.frequency.setValueAtTime(400, now);
            oscillator.frequency.exponentialRampToValueAtTime(100, now + 0.05);
            gainNode.gain.setValueAtTime(0.015, now);
            gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
            oscillator.start(now);
            oscillator.stop(now + 0.05);
        } else if (type === 'sent') {
            oscillator.type = 'sine';
            oscillator.frequency.setValueAtTime(300, now);
            oscillator.frequency.exponentialRampToValueAtTime(600, now + 0.15);
            gainNode.gain.setValueAtTime(0, now);
            gainNode.gain.linearRampToValueAtTime(0.05, now + 0.05);
            gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
            oscillator.start(now);
            oscillator.stop(now + 0.3);
        } else if (type === 'receive') {
            oscillator.type = 'sine';
            oscillator.frequency.setValueAtTime(800, now);
            oscillator.frequency.exponentialRampToValueAtTime(1200, now + 0.2);
            gainNode.gain.setValueAtTime(0, now);
            gainNode.gain.linearRampToValueAtTime(0.02, now + 0.05);
            gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
            oscillator.start(now);
            oscillator.stop(now + 0.2);
        } else if (type === 'error') {
            oscillator.type = 'sawtooth';
            oscillator.frequency.setValueAtTime(120, now);
            oscillator.frequency.exponentialRampToValueAtTime(80, now + 0.3);
            gainNode.gain.setValueAtTime(0.1, now);
            gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
            oscillator.start(now);
            oscillator.stop(now + 0.3);
        } else {
            oscillator.type = 'sine';
            oscillator.frequency.setValueAtTime(600, now);
            gainNode.gain.setValueAtTime(0.02, now);
            gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
            oscillator.start(now);
            oscillator.stop(now + 0.1);
        }
    } catch (e) {}
  }, [isMuted]);

  const handleTranslate = React.useCallback(async (message: Message) => {
    if (translatingId) return;
    setTranslatingId(message.id);
    try {
      const response = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: message.content }),
      });
      const data = await response.json();
      
      if (response.status === 429) {
         setMessages((prev: Message[]) => prev.map(m => (m && m.id === message.id) ? { ...m, translation: 'خطأ: تم استهلاك حصة الترجمة اليومية.' } : m));
         playSound('error');
         return;
      }

      if (data.translatedText) {
        setMessages((prev: Message[]) => prev.map(m => (m && m.id === message.id) ? { ...m, translation: data.translatedText } : m));
        playSound('beep');
      }
    } catch (e) {
      playSound('error');
    } finally {
      setTranslatingId(null);
    }
  }, [translatingId, playSound]);

  const playPCM = React.useCallback((base64Audio: string) => {
    try {
      const audioCtx = getSharedAudioContext();
      const binary = atob(base64Audio);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      const int16Array = new Int16Array(bytes.buffer);
      const audioBuffer = audioCtx.createBuffer(1, int16Array.length, 24000);
      const channelData = audioBuffer.getChannelData(0);
      for (let i = 0; i < int16Array.length; i++) {
        channelData[i] = int16Array[i] / 32768.0;
      }
      const source = audioCtx.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(audioCtx.destination);
      source.onended = () => {
        setSpeakingId(null);
        if (audioRef.current === source) {
            audioRef.current = null;
        }
      };
      
      if (audioRef.current) {
         if (typeof audioRef.current.stop === 'function') audioRef.current.stop();
         else if (typeof audioRef.current.pause === 'function') audioRef.current.pause();
      }
      
      source.start();
      audioRef.current = source as any;
      
    } catch(err) {
      console.error(err);
      setSpeakingId(null);
      playSound('error');
    }
  }, [playSound]);

  const handleSpeak = React.useCallback(async (message: Message) => {
    if (speakingId === message.id) {
      if (audioRef.current) {
        if (typeof audioRef.current.stop === 'function') audioRef.current.stop();
        else if (typeof audioRef.current.pause === 'function') {
           audioRef.current.pause();
           audioRef.current.currentTime = 0;
        }
        audioRef.current = null;
        setSpeakingId(null);
      }
      return;
    }

    if (message.audio) {
      setSpeakingId(message.id);
      playPCM(message.audio);
      return;
    }

    setSpeakingId(message.id);
    try {
      const response = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: message.content, speaker: message.sender }),
      });
      const data = await response.json();

      if (response.status === 429) {
        setMessages((prev: Message[]) => [...prev, {
            id: 'err-tts-' + Date.now(),
            sender: 'النظام',
            content: 'خطأ: تم استهلاك حصة التحدث الصوتي. يعمل النظام الآن في وضع الصمت.',
            timestamp: new Date().toLocaleTimeString(),
            isUser: false,
            channel: message.channel
        }]);
        playSound('error');
        setSpeakingId(null);
        return;
      }

      if (data.audio) {
        setMessages((prev: Message[]) => prev.map(m => (m && m.id === message.id) ? { ...m, audio: data.audio } : m));
        playPCM(data.audio);
      } else {
        setSpeakingId(null);
      }
    } catch (e) {
      playSound('error');
      setSpeakingId(null);
    }
  }, [speakingId, playSound, playPCM]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    
    files.forEach(file => {
      // Allow images and pdfs (basic checks)
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64 = event.target?.result as string;
        setAttachments(prev => [...prev, {
          name: file.name,
          type: file.type,
          data: base64
        }]);
      };
      reader.readAsDataURL(file);
    });
    
    if (fileInputRef.current) {
        fileInputRef.current.value = '';
    }
  };

  const removeAttachment = (indexToRemove: number) => {
    setAttachments(prev => prev.filter((_, index) => index !== indexToRemove));
  };

  const handleSend = async () => {
    if ((!input.trim() && attachments.length === 0) || isLoading) return;

    const userMessageContent = input;
    const currentAttachments = [...attachments];
    const userMessage: Message = {
      id: Date.now().toString(),
      sender: 'القائد',
      content: userMessageContent,
      timestamp: new Date().toLocaleTimeString(),
      isUser: true,
      status: 'sending',
      attachments: currentAttachments.length > 0 ? currentAttachments : undefined,
      channel: activeChannel
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setAttachments([]);
    setIsLoading(true);
    playSound('sent');

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Accept': 'text/event-stream'
        },
        body: JSON.stringify({ 
          prompt: userMessageContent, 
          attachments: currentAttachments,
          history: messages.slice(-20).filter(m => m).map(m => ({
            role: m.isUser ? 'user' : 'model',
            content: `[${m.channel}] ${m.sender}: ${m.content}`,
            attachments: m.attachments
          })),
          channel: activeChannel 
        }),
      });

      if (response.status === 429) {
        setMessages(prev => [
            ...prev.map(m => (m && m.id === userMessage.id) ? { ...m, status: 'error' as 'error' } : m),
            {
              id: 'error-quota-' + Date.now(),
              sender: 'النظام',
              content: 'تنبيه: تم تجاوز سعة معالجة النظام لهذا اليوم. يرجى الانتظار.',
              timestamp: new Date().toLocaleTimeString(),
              isUser: false,
              channel: activeChannel
            }
          ]);
          playSound('error');
          setIsLoading(false);
          return;
      }

      setMessages(prev => prev.map(m => (m && m.id === userMessage.id) ? { ...m, status: 'delivered' as 'delivered' } : m));

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      const streamId = Date.now().toString();
      let fullBuffer = '';

      const agentNames = AGENTS.map(a => a.name).concat(['النظام']);
      const nameRegex = new RegExp(`^[*_\\[]*(${agentNames.join('|')})[*_\\]]*\\s*[:-]\\s*(.*)$`);

      if (reader) {
        let isFirstBeep = true;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          
          const chunkStr = decoder.decode(value, { stream: true });
          const lines = chunkStr.split('\n');
          
          for (const line of lines) {
             if (line.startsWith('data: ')) {
               try {
                  const dataObj = JSON.parse(line.slice(6));
                  if (dataObj.error) {
                      if (dataObj.error === 'QUOTA_EXCEEDED') throw new Error('QUOTA_EXCEEDED');
                      throw new Error(dataObj.error);
                  }
                  if (dataObj.text) {
                     fullBuffer += dataObj.text;
                  }
               } catch (e: any) {
                  if (e.message === 'QUOTA_EXCEEDED') throw e;
               }
             }
          }

          if (isFirstBeep && fullBuffer.trim().length > 0) {
             playSound('receive');
             isFirstBeep = false;
          } else if (!isFirstBeep) {
             // Play soft typing sound on incoming chunks, throttling it somewhat
             if (Math.random() > 0.4) playSound('keypress');
          }

          const normalizedText = fullBuffer.replace(/\\n/g, '\n');
          const bufferLines = normalizedText.split('\n');
          const parsedResults: Message[] = [];

          let currentSender = '';
          let currentBuffer = '';
          let msgIndex = 0;

          for (let bufferLine of bufferLines) {
            const trimmed = bufferLine.trim();
            if (!trimmed && !currentSender) continue;
            
            const match = trimmed.match(nameRegex);
            
            if (match) {
                if (currentSender) {
                    parsedResults.push({
                        id: `${streamId}-${msgIndex++}`,
                        sender: currentSender,
                        content: currentBuffer.trim(),
                        timestamp: new Date().toLocaleTimeString(),
                        isUser: false,
                        channel: activeChannel
                    });
                }
                currentSender = match[1].trim();
                currentBuffer = match[2].trim() + "\n";
            } else {
                if (currentSender) {
                    currentBuffer += bufferLine + "\n";
                } else {
                   currentBuffer += bufferLine + "\n";
                }
            }
          }
          
          if (currentSender || currentBuffer.trim()) {
               parsedResults.push({
                    id: `${streamId}-${msgIndex++}`,
                    sender: currentSender || 'المجلس',
                    content: currentBuffer.trim(),
                    timestamp: new Date().toLocaleTimeString(),
                    isUser: false,
                    channel: activeChannel
               });
          }

          if (parsedResults.length > 0) {
              setMessages(prev => {
                  const filtered = prev.filter(m => m && !m.id.startsWith(`${streamId}-`));
                  return [...filtered, ...parsedResults];
              });
          } else if (fullBuffer.trim()) {
              setMessages(prev => {
                  const filtered = prev.filter(m => m && !m.id.startsWith(`${streamId}-`));
                  return [...filtered, {
                     id: `${streamId}-0`,
                     sender: 'المجلس',
                     content: fullBuffer.trim(),
                     timestamp: new Date().toLocaleTimeString(),
                     isUser: false,
                     channel: activeChannel
                  }];
              });
          }
           messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
        }
      }

    } catch (error: any) {
      setMessages(prev => [
        ...prev.map(m => (m && m.id === userMessage.id) ? { ...m, status: 'error' as 'error' } : m),
        {
          id: 'error-' + Date.now(),
          sender: 'النظام',
          content: error.message === 'QUOTA_EXCEEDED' ? 'تنبيه: تم تجاوز سعة معالجة النظام لهذا اليوم. يرجى الانتظار.' : 'فشل التصال بالشبكة العصبية. النظام يعاني من ضغط.',
          timestamp: new Date().toLocaleTimeString(),
          isUser: false,
          channel: activeChannel
        }
      ]);
      playSound('error');
    } finally {
      setIsLoading(false);
    }
  };

  const activeAgents = Array.from(new Set(messages.slice(-5).filter(m => m && !m.isUser && m.sender !== 'النظام').map(m => m.sender)));

  return (
    <div className="fixed inset-0 flex flex-col md:flex-row w-full bg-[#030305] font-sans overflow-hidden text-slate-300 selection:bg-amber-500/30 selection:text-white" dir="rtl">
      
      {/* Deep Tech Background */}
      <div className="absolute inset-0 pointer-events-none z-0">
         <div className="absolute top-[-20%] right-[-10%] w-[60%] h-[60%] bg-amber-600/10 rounded-full blur-[100px]" />
         <div className="absolute bottom-[-20%] left-[-10%] w-[60%] h-[60%] bg-blue-600/10 rounded-full blur-[100px]" />
         <div className="absolute inset-0 bg-[url('https://transparenttextures.com/patterns/carbon-fibre.png')] opacity-[0.02]" />
      </div>

      {/* Overlay for mobile sidebar */}
      {isSidebarOpen && (
         <div 
           className="fixed inset-0 bg-black/60 backdrop-blur-sm z-30 md:hidden"
           onClick={() => setIsSidebarOpen(false)}
         />
      )}

      {/* Chat History Sidebar */}
      <aside className={`fixed md:relative inset-y-0 right-0 w-64 bg-[#050505]/95 backdrop-blur-xl border-l border-white/5 flex flex-col shrink-0 z-40 transition-transform duration-300 ${isSidebarOpen ? 'translate-x-0' : 'translate-x-full md:translate-x-0'}`}>
          <div className="p-4 border-b border-white/5 flex gap-2">
             <button 
                onClick={() => {
                   const newId = Date.now().toString();
                   setSessions(prev => [{
                       id: newId,
                       title: 'محادثة جديدة',
                       updatedAt: Date.now(),
                       messages: [initMessage]
                   }, ...prev]);
                   setCurrentSessionId(newId);
                   setIsSidebarOpen(false);
                }}
                className="flex-1 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-500 py-3 rounded-lg flex items-center justify-center gap-2 font-bold tracking-widest text-sm uppercase transition-all shadow-[0_0_15px_rgba(245,158,11,0.1)] hover:shadow-[0_0_20px_rgba(245,158,11,0.2)]"
             >
                <Plus className="w-4 h-4" />
                محادثة جديدة
             </button>
             <button
               onClick={() => setIsSidebarOpen(false)}
               className="md:hidden p-3 bg-white/5 hover:bg-white/10 rounded-lg text-white"
             >
               <X className="w-5 h-5 text-zinc-400" />
             </button>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
             <h3 className="text-zinc-500 text-xs font-bold tracking-widest uppercase mb-4 px-2">سجل المحادثات</h3>
             {Array.isArray(sessions) && sessions.map(sess => sess && (
                 <div 
                    key={sess.id}
                    onClick={() => setCurrentSessionId(sess.id)}
                    className={`group flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-all border ${sess.id === currentSessionId ? 'bg-amber-500/10 border-amber-500/30' : 'bg-[#0a0a0c] border-transparent hover:border-white/10 hover:bg-white/5'}`}
                 >
                    <MessageSquare className={`w-4 h-4 shrink-0 ${sess.id === currentSessionId ? 'text-amber-500' : 'text-zinc-500'}`} />
                    <div className="flex-1 min-w-0">
                       <p className={`text-sm truncate font-medium ${sess.id === currentSessionId ? 'text-amber-50/90' : 'text-zinc-300'}`}>{sess.title}</p>
                       <p className="text-[10px] text-zinc-500">{new Date(sess.updatedAt).toLocaleDateString()}</p>
                    </div>
                    {sessions.length > 1 && (
                      <button 
                         onClick={(e) => {
                            e.stopPropagation();
                            const newSessions = sessions.filter(s => s.id !== sess.id);
                            setSessions(newSessions);
                            if (currentSessionId === sess.id) {
                                setCurrentSessionId(newSessions[0].id);
                            }
                         }}
                         className="opacity-0 group-hover:opacity-100 p-1 hover:text-rose-400 hover:bg-rose-500/10 rounded transition-all"
                      >
                         <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                 </div>
             ))}
          </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col relative z-10 w-full h-full min-w-0 lg:border-l border-white/5 shadow-[0_0_50px_rgba(0,0,0,0.5)]">
        
        {/* Header Ribbon */}
        <header className="h-16 shrink-0 bg-[#08080a]/80 backdrop-blur-xl border-b border-white/5 flex items-center justify-between px-4 md:px-6 z-20">
           <div className="flex items-center gap-2">
             <button
               onClick={() => setIsSidebarOpen(true)}
               className="md:hidden p-2 rounded-lg hover:bg-white/5 text-zinc-400 group"
             >
               <Menu className="w-6 h-6 group-hover:text-amber-500 transition-colors" />
             </button>
             <button 
               onClick={() => setIsGroupModalOpen(true)}
               className="flex items-center gap-3 hover:bg-white/5 p-2 rounded-lg transition-colors cursor-pointer text-right group"
             >
               {activeChannel === 'MAIN' ? (
                 <>
                   <div className="w-8 h-8 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center relative shrink-0">
                     <Crown className="w-4 h-4 text-amber-500 group-hover:scale-110 transition-transform" />
                     <div className="absolute inset-0 bg-amber-500/20 blur-md rounded-full pointer-events-none" />
                   </div>
                   <div>
                      <h1 className="text-sm font-bold text-white tracking-widest uppercase group-hover:text-amber-400 transition-colors">مجلس الذكاء الأعلى</h1>
                      <p className="text-[10px] text-zinc-500 tracking-wider">SUPREME AI COUNCIL</p>
                   </div>
                 </>
               ) : (
                 <>
                   <div className="w-8 h-8 rounded-full bg-blue-500/10 border border-blue-500/30 flex items-center justify-center relative shrink-0">
                     <User className="w-4 h-4 text-blue-500 group-hover:scale-110 transition-transform" />
                   </div>
                   <div>
                      <h1 className="text-sm font-bold text-white tracking-widest uppercase group-hover:text-blue-400 transition-colors">محادثة خاصة: {activeChannel.replace('PRIVATE_', '')}</h1>
                      <p className="text-[10px] bg-blue-500/20 text-blue-300 px-2 rounded tracking-wider hover:bg-blue-500/40 mt-1 inline-block" onClick={(e) => { e.stopPropagation(); setActiveChannel('MAIN'); }}>العودة للمجلس ←</p>
                   </div>
                 </>
               )}
             </button>
           </div>

           <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                 <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                 <span className="text-[10px] text-zinc-400 font-medium tracking-widest uppercase">Nodes Active</span>
              </div>
              <button 
                 onClick={() => setIsMuted(!isMuted)}
                 className="p-1.5 hover:bg-white/5 rounded-md text-zinc-500 hover:text-zinc-300 transition-colors"
               >
                 {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
               </button>
           </div>
        </header>

        {/* Discussion Area */}
        <div className="flex-1 overflow-y-auto p-6 md:p-10 space-y-12 scrollbar-hide">
           <div className="max-w-4xl mx-auto space-y-10">
              {messages.filter(m => m && (m.channel || 'MAIN') === activeChannel).map(m => (
                 <MessageItem
                    key={m.id}
                    m={m}
                    setSelectedImage={setSelectedImage}
                    handleTranslate={handleTranslate}
                    isTranslating={translatingId === m.id}
                    handleSpeak={handleSpeak}
                    isSpeaking={speakingId === m.id}
                 />
              ))}
              
              {isLoading && (
                 <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-4 w-full">
                    <div className="flex flex-col items-center mt-1 shrink-0">
                       <div className="w-3 h-3 rounded-full border-2 border-[#050505] bg-zinc-600 animate-pulse" />
                    </div>
                    <div className="flex-1 p-5 rounded-2xl">
                       <div className="flex items-center gap-3 text-zinc-500 text-xs tracking-widest uppercase">
                          <Loader2 className="w-4 h-4 animate-spin" />
                          الوكلاء في طور التحليل...
                       </div>
                    </div>
                 </motion.div>
              )}
              <div ref={messagesEndRef} className="h-px" />
           </div>
        </div>

        {/* Input Console */}
        <div className="p-4 md:p-6 bg-[#08080a] border-t border-white/5 shrink-0 z-20">
           <div className="max-w-4xl mx-auto">
              {/* Quick Actions */}
              <div className="flex gap-2 mb-4 overflow-x-auto scrollbar-hide pb-2">
                  {[
                    { label: 'تحليل المنظور العام', text: 'أريد تحليلاً شاملاً من جميع الوكلاء لهذا المشروع.' },
                    { label: 'نقد قاسي', text: 'أريد من الناقد أن يبحث عن أسوأ السيناريوهات لهذه الفكرة.' },
                    { label: 'كتابة الكود', text: 'أعطني الهيكل التقني والكود اللازم.' },
                  ].map((cmd, idx) => (
                    <button
                      key={idx}
                      onClick={() => setInput(prev => prev ? `${prev} ${cmd.text}` : cmd.text)}
                      className="px-4 py-1.5 rounded-full bg-white/[0.03] hover:bg-amber-500/10 border border-white/[0.05] hover:border-amber-500/30 text-[11px] font-medium text-zinc-400 hover:text-amber-400 transition-all whitespace-nowrap border"
                    >
                      {cmd.label}
                    </button>
                  ))}
              </div>

              {/* Console Textarea */}
              <div className="relative group">
                 <div className="absolute -inset-1 bg-gradient-to-r from-amber-500/10 via-amber-700/10 to-yellow-500/10 rounded-2xl blur-md opacity-20 group-hover:opacity-60 transition duration-500"></div>
                 <div className="relative bg-[#0a0a0e] border border-amber-500/20 rounded-xl flex flex-col shadow-2xl transition-all">
                    <div className="flex px-4 pt-3 items-center border-b border-amber-500/10 pb-2">
                       <span className="text-amber-500/60 text-[10px] tracking-widest font-bold uppercase tracking-[0.2em] flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" /> قناة الاتصال السيادية</span>
                    </div>
                    {attachments.length > 0 && (
                      <div className="flex gap-3 p-4 border-b border-white/5 overflow-x-auto">
                         {attachments.map((att, idx) => (
                            <div key={idx} className="relative group shrink-0">
                               <div className="w-16 h-16 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center overflow-hidden">
                                  {att.type.startsWith('image/') ? (
                                    <img src={att.data} alt={att.name} className="w-full h-full object-cover" />
                                  ) : (
                                    <FileText className="w-6 h-6 text-amber-500/50" />
                                  )}
                               </div>
                               <button
                                 onClick={() => removeAttachment(idx)}
                                 className="absolute -top-2 -right-2 bg-rose-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                               >
                                 <X className="w-3 h-3" />
                               </button>
                            </div>
                         ))}
                      </div>
                    )}
                    <div className="flex items-end">
                       <div className="p-3 mb-1 text-amber-500/50 flex items-center gap-2">
                          <button 
                             onClick={() => fileInputRef.current?.click()}
                             className="p-2 hover:bg-white/5 rounded-lg transition-colors text-zinc-500 hover:text-amber-500"
                          >
                             <Paperclip className="w-5 h-5" />
                          </button>
                          <input 
                             type="file" 
                             ref={fileInputRef} 
                             onChange={handleFileUpload} 
                             className="hidden" 
                             multiple 
                             accept="image/*,application/pdf,.txt,.cs,.ts,.js,.tsx,.jsx,.md"
                          />
                       </div>
                       <textarea
                         value={input}
                         onChange={(e) => setInput(e.target.value)}
                         onKeyDown={(e) => {
                           if (e.key === 'Enter' && !e.shiftKey) {
                             e.preventDefault();
                             handleSend();
                           }
                         }}
                         placeholder="أدخل أوامرك وتوجيهاتك أيها القائد العظيم..."
                         rows={1}
                         className="w-full bg-transparent border-none px-2 py-4 text-[16px] md:text-xl font-medium tracking-wide text-amber-50/90 placeholder:text-zinc-500 outline-none resize-none max-h-[150px] overflow-y-auto"
                         style={{ minHeight: '56px' }}
                       />
                       <div className="p-2">
                          <button
                             onClick={handleSend}
                             disabled={isLoading || (!input.trim() && attachments.length === 0)}
                             className="bg-amber-500 hover:bg-amber-400 disabled:bg-white/5 disabled:text-zinc-600 disabled:shadow-none text-black px-6 py-3 rounded-lg flex items-center justify-center transition-all font-bold tracking-widest uppercase shadow-[0_0_20px_rgba(245,158,11,0.3)]"
                           >
                             إرسال
                          </button>
                       </div>
                    </div>
                 </div>
              </div>
           </div>
        </div>
      </main>

      {/* Agents Sidebar (Desktop Only) */}
      <aside className="hidden lg:flex w-80 bg-[#08080a] border-r border-white/5 flex-col shrink-0 z-20">
         <div className="p-6 border-b border-white/5 flex items-center gap-3">
             <Network className="w-5 h-5 text-zinc-400" />
             <h2 className="text-zinc-300 font-bold tracking-widest text-sm uppercase">النظام الاستشاري</h2>
         </div>
         <div className="flex-1 p-5 space-y-4 overflow-y-auto">
            {AGENTS.map(agent => {
               const isActive = activeAgents.includes(agent.name);
               return (
               <div key={agent.id} className={`p-4 rounded-xl border border-white/[0.03] bg-[#0a0a0c] transition-all duration-500 relative overflow-hidden ${isActive ? 'shadow-[0_0_30px_rgba(255,255,255,0.03)] border-white/10' : ''}`}>
                  {isActive && <div className="absolute inset-0 bg-current opacity-[0.02]" style={{ color: agent.hex }} />}
                  <div className="flex items-start gap-4">
                     <div className="p-2.5 rounded-lg bg-[#050505] border border-white/5 relative">
                        <agent.icon className="w-5 h-5" style={{ color: agent.hex }} />
                        {isActive && <div className="absolute -inset-1 blur-md bg-current opacity-20" style={{ color: agent.hex }} />}
                     </div>
                     <div>
                        <h3 className="font-bold text-sm tracking-wide text-white">{agent.name}</h3>
                        <p className="text-[10px] text-zinc-500 mt-1 leading-relaxed">{agent.role}</p>
                        
                        <div className="flex items-center gap-2 mt-3">
                          <span className="relative flex h-1.5 w-1.5">
                            {isActive && <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75" style={{ backgroundColor: agent.hex }}></span>}
                            <span className="relative inline-flex rounded-full h-1.5 w-1.5" style={{ backgroundColor: isActive ? agent.hex : '#3f3f46' }}></span>
                          </span>
                          <span className="text-[9px] uppercase tracking-widest text-zinc-600">
                             {isActive ? 'Processing' : 'Idle'}
                          </span>
                        </div>
                     </div>
                  </div>
               </div>
            )})}
         </div>
      </aside>

      {/* Group Modal */}
      <AnimatePresence>
        {isGroupModalOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
            onClick={() => setIsGroupModalOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl bg-[#08080a] border border-white/10 rounded-2xl shadow-[0_0_50px_rgba(0,0,0,0.8)] overflow-hidden flex flex-col"
            >
              <div className="p-6 border-b border-white/5 flex items-center justify-between bg-gradient-to-r from-amber-500/5 to-transparent">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center relative shrink-0">
                    <Crown className="w-6 h-6 text-amber-500" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-white tracking-wide">أعضاء المجلس السيادي</h2>
                    <p className="text-xs text-zinc-400">إدارة الخبراء والمهام</p>
                  </div>
                </div>
                <button 
                  onClick={() => setIsGroupModalOpen(false)}
                  className="p-2 bg-white/5 hover:bg-white/10 rounded-lg text-zinc-400 hover:text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 overflow-y-auto max-h-[60vh] space-y-4">
                {AGENTS.map((agent) => {
                  const isActive = activeAgents.includes(agent.name);
                  return (
                    <div key={agent.id} className="p-5 rounded-xl border border-white/5 bg-[#0a0a0c] hover:border-white/10 transition-all flex items-start gap-4 group">
                      <div className="w-12 h-12 rounded-lg flex items-center justify-center shrink-0 border border-white/10 shadow-lg" style={{ backgroundColor: agent.bg }}>
                        <agent.icon className="w-6 h-6" style={{ color: agent.hex }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-start mb-1">
                          <h3 className="text-sm font-bold text-zinc-200" style={{ color: agent.hex }}>{agent.name}</h3>
                          <div className="flex items-center gap-2">
                            <span className={`text-[10px] px-2 py-0.5 rounded-full uppercase tracking-widest font-bold ${isActive ? 'bg-emerald-500/10 text-emerald-500' : 'bg-zinc-800 text-zinc-500'}`}>
                              {isActive ? 'Active' : 'Standby'}
                            </span>
                          </div>
                        </div>
                        <p className="text-sm text-zinc-400 leading-relaxed">{agent.role}</p>
                      </div>
                      <div className="pt-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button className="text-xs font-bold uppercase tracking-widest px-3 py-1.5 rounded bg-white/5 hover:bg-white/10 text-zinc-300 transition-colors"
                                onClick={() => {
                                  setActiveChannel(`PRIVATE_${agent.id}` as any);
                                  setIsGroupModalOpen(false);
                                }}>
                          مراسلة خاصة
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="p-4 border-t border-white/5 bg-[#050505] flex justify-end gap-3">
                <button 
                  onClick={() => setIsGroupModalOpen(false)}
                  className="px-6 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-sm font-bold text-zinc-300 transition-colors"
                >
                  إغلاق
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {selectedImage && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 cursor-pointer backdrop-blur-sm"
            onClick={() => setSelectedImage(null)}
          >
            <button 
              className="absolute top-6 right-6 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
              onClick={() => setSelectedImage(null)}
            >
              <X className="w-6 h-6" />
            </button>
            <motion.img 
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              src={selectedImage} 
              alt="Enlarged" 
              className="max-w-full max-h-[90vh] rounded-xl shadow-2xl cursor-default"
              onClick={(e) => e.stopPropagation()}
            />
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}

export default App;
