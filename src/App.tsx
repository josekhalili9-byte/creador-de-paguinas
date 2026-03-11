import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI, Type } from '@google/genai';
import { Send, Bot, User, Sparkles, Globe, ArrowLeft, CheckCircle2, Share2, Copy } from 'lucide-react';

// --- Types ---
interface SiteData {
  businessName: string;
  heroHeadline: string;
  heroSubheadline: string;
  aboutText: string;
  funFacts: { emoji: string; title: string; description: string }[];
  callToAction: string;
}

interface Message {
  id: string;
  sender: 'bot' | 'user';
  text: string;
  isTyping?: boolean;
  siteData?: SiteData;
}

export default function App() {
  const [messages, setMessages] = useState<Message[]>([
    { 
      id: '1', 
      sender: 'bot', 
      text: '¡Hola! 🤖 Soy tu asistente mágico de páginas web. ¿De qué quieres que trate tu página? (Por ejemplo: mis dibujos, mi mascota, un club de lectura...)' 
    }
  ]);
  const [input, setInput] = useState('');
  const [step, setStep] = useState<'topic' | 'name' | 'done'>('topic');
  const [siteTopic, setSiteTopic] = useState('');
  
  const [previewSite, setPreviewSite] = useState<SiteData | null>(null);
  const [publishedSite, setPublishedSite] = useState<SiteData | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const generateSite = async (name: string, topic: string, typingMsgId: string) => {
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Eres un asistente mágico que crea páginas web divertidas para niños. Genera el contenido en español para una página web sobre '${topic}' que se llama '${name}'. Usa un tono muy alegre, divertido, fácil de leer y con emojis.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              heroHeadline: { type: Type.STRING, description: "Título principal muy divertido" },
              heroSubheadline: { type: Type.STRING, description: "Subtítulo corto y alegre" },
              aboutText: { type: Type.STRING, description: "Un párrafo contando de qué trata, como si fuera un cuento corto" },
              funFacts: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    emoji: { type: Type.STRING },
                    title: { type: Type.STRING },
                    description: { type: Type.STRING }
                  }
                }
              },
              callToAction: { type: Type.STRING, description: "Mensaje final animando a participar o contactar" }
            },
            required: ["heroHeadline", "heroSubheadline", "aboutText", "funFacts", "callToAction"]
          }
        }
      });

      const data = JSON.parse(response.text || "{}");
      const newSite: SiteData = {
        businessName: name,
        ...data
      };

      setMessages(prev => prev.map(msg => 
        msg.id === typingMsgId 
          ? { ...msg, isTyping: false, text: '¡Tachán! ✨ He usado mi magia y tu página está lista. ¿Qué quieres hacer ahora?', siteData: newSite }
          : msg
      ));

    } catch (error) {
      console.error("Error generating site:", error);
      // Fallback in case of error
      const fallbackSite: SiteData = {
        businessName: name,
        heroHeadline: `¡Bienvenidos a ${name}! 🎈`,
        heroSubheadline: `El mejor lugar sobre ${topic}`,
        aboutText: `¡Hola! Esta es una página súper especial dedicada a ${topic}. Aquí compartimos cosas increíbles y nos divertimos mucho. ¡Gracias por visitarnos!`,
        funFacts: [
          { emoji: "🌟", title: "¡Súper Divertido!", description: "Aquí siempre hay algo nuevo que descubrir." },
          { emoji: "🎨", title: "Muy Creativo", description: "Hecho con mucha imaginación y colores." },
          { emoji: "🚀", title: "Para Todos", description: "¡Invita a tus amigos a conocer este lugar!" }
        ],
        callToAction: "¡Vuelve pronto para ver más sorpresas! 🎉"
      };

      setMessages(prev => prev.map(msg => 
        msg.id === typingMsgId 
          ? { ...msg, isTyping: false, text: '¡Tachán! ✨ He usado mi magia y tu página está lista. ¿Qué quieres hacer ahora?', siteData: fallbackSite }
          : msg
      ));
    }
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    
    const userMsg = input.trim();
    setInput('');
    setMessages(prev => [...prev, { id: Date.now().toString(), sender: 'user', text: userMsg }]);

    if (step === 'topic') {
      setSiteTopic(userMsg);
      setStep('name');
      setTimeout(() => {
        setMessages(prev => [...prev, { 
          id: Date.now().toString(), 
          sender: 'bot', 
          text: '¡Qué idea tan genial! 🌟 ¿Cómo quieres que se llame tu página?' 
        }]);
      }, 1000);
    } else if (step === 'name') {
      setStep('done');
      const typingId = Date.now().toString();
      setTimeout(() => {
        setMessages(prev => [...prev, { 
          id: typingId, 
          sender: 'bot', 
          text: '¡Me encanta ese nombre! ✨ Dame un segundito, estoy usando mi magia para crear tu página...', 
          isTyping: true 
        }]);
        generateSite(userMsg, siteTopic, typingId);
      }, 1000);
    } else if (step === 'done') {
      setTimeout(() => {
        setMessages(prev => [...prev, { 
          id: Date.now().toString(), 
          sender: 'bot', 
          text: '¡Tu página ya está lista arriba! 👆 Si quieres hacer otra, recarga la página. ¡Nos vemos! 👋' 
        }]);
      }, 1000);
    }
  };

  if (previewSite) {
    return <GeneratedSiteView site={previewSite} onBack={() => setPreviewSite(null)} />;
  }

  return (
    <div className="min-h-screen bg-sky-100 flex flex-col font-sans selection:bg-sky-300">
      {/* Header */}
      <header className="bg-white shadow-sm py-4 px-6 flex items-center justify-center gap-3 z-10 relative">
        <div className="w-12 h-12 bg-gradient-to-br from-sky-400 to-indigo-500 rounded-2xl flex items-center justify-center shadow-lg shadow-sky-400/30 transform -rotate-6">
          <Sparkles className="w-7 h-7 text-white" />
        </div>
        <h1 className="text-2xl font-extrabold text-slate-800 tracking-tight">Creador Mágico <span className="text-sky-500">IA</span></h1>
      </header>

      {/* Chat Area */}
      <main className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 max-w-3xl mx-auto w-full">
        <AnimatePresence initial={false}>
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              className={`flex gap-4 ${msg.sender === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
            >
              {/* Avatar */}
              <div className={`w-10 h-10 shrink-0 rounded-full flex items-center justify-center text-xl shadow-sm ${
                msg.sender === 'user' ? 'bg-indigo-500 text-white' : 'bg-white border-2 border-sky-200'
              }`}>
                {msg.sender === 'user' ? <User className="w-6 h-6" /> : '🤖'}
              </div>

              {/* Message Bubble */}
              <div className={`max-w-[85%] sm:max-w-[75%] flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}>
                <div className={`px-5 py-3.5 rounded-3xl shadow-sm text-lg ${
                  msg.sender === 'user' 
                    ? 'bg-indigo-500 text-white rounded-tr-sm' 
                    : 'bg-white text-slate-800 rounded-tl-sm border border-slate-100'
                }`}>
                  {msg.isTyping ? (
                    <div className="flex gap-1.5 items-center h-6">
                      <motion.div animate={{ y: [0, -5, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0 }} className="w-2.5 h-2.5 bg-sky-400 rounded-full" />
                      <motion.div animate={{ y: [0, -5, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0.2 }} className="w-2.5 h-2.5 bg-sky-400 rounded-full" />
                      <motion.div animate={{ y: [0, -5, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0.4 }} className="w-2.5 h-2.5 bg-sky-400 rounded-full" />
                    </div>
                  ) : (
                    <p className="leading-relaxed">{msg.text}</p>
                  )}
                </div>

                {/* Site Card (if generated) */}
                {msg.siteData && (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.3 }}
                    className="mt-4 p-5 bg-white rounded-3xl shadow-xl border-2 border-sky-100 text-center w-full sm:w-80"
                  >
                    <div className="w-20 h-20 bg-yellow-100 text-yellow-500 rounded-full flex items-center justify-center mx-auto mb-4 text-4xl shadow-inner">
                      🎉
                    </div>
                    <h3 className="font-extrabold text-xl text-slate-800 mb-2">{msg.siteData.businessName}</h3>
                    <p className="text-slate-500 text-sm mb-6">¡Tu página web está lista para brillar!</p>
                    <div className="flex flex-col gap-3">
                      <button 
                        onClick={() => setPreviewSite(msg.siteData!)} 
                        className="bg-sky-500 text-white py-3 px-4 rounded-2xl font-bold text-lg hover:bg-sky-600 transition-transform hover:scale-105 shadow-md shadow-sky-500/30 flex items-center justify-center gap-2"
                      >
                        👀 Ver mi página
                      </button>
                      <button 
                        onClick={() => setPublishedSite(msg.siteData!)} 
                        className="bg-emerald-500 text-white py-3 px-4 rounded-2xl font-bold text-lg hover:bg-emerald-600 transition-transform hover:scale-105 shadow-md shadow-emerald-500/30 flex items-center justify-center gap-2"
                      >
                        🚀 Publicar en internet
                      </button>
                    </div>
                  </motion.div>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        <div ref={messagesEndRef} />
      </main>

      {/* Input Area */}
      <footer className="bg-white p-4 sm:p-6 shadow-[0_-4px_20px_rgba(0,0,0,0.05)] z-10 relative">
        <form onSubmit={handleSend} className="max-w-3xl mx-auto flex gap-3">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Escribe tu respuesta aquí..."
            className="flex-1 bg-slate-50 border-2 border-slate-200 rounded-full px-6 py-4 text-lg focus:outline-none focus:border-sky-400 focus:bg-white transition-colors"
            disabled={messages[messages.length - 1]?.isTyping}
          />
          <button
            type="submit"
            disabled={!input.trim() || messages[messages.length - 1]?.isTyping}
            className="w-16 h-16 shrink-0 bg-indigo-500 hover:bg-indigo-600 disabled:bg-slate-300 disabled:cursor-not-allowed text-white rounded-full flex items-center justify-center transition-transform hover:scale-105 shadow-md shadow-indigo-500/30"
          >
            <Send className="w-7 h-7 ml-1" />
          </button>
        </form>
      </footer>

      {/* Published Modal */}
      <AnimatePresence>
        {publishedSite && (
          <PublishedModal site={publishedSite} onClose={() => setPublishedSite(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}

// --- Kid-Friendly Site Preview ---
function GeneratedSiteView({ site, onBack }: { site: SiteData, onBack: () => void }) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-300 via-purple-200 to-pink-200 text-slate-900 font-sans selection:bg-yellow-300">
      {/* Floating Back Button */}
      <div className="fixed top-4 left-4 z-50">
        <button 
          onClick={onBack} 
          className="bg-white/90 backdrop-blur-md text-indigo-600 px-5 py-3 rounded-full shadow-xl flex items-center gap-2 hover:bg-white transition-transform hover:scale-105 font-bold border-2 border-white"
        >
          <ArrowLeft className="w-5 h-5" /> Volver al Chat Mágico
        </button>
      </div>

      {/* Hero */}
      <header className="pt-32 pb-20 px-6 text-center max-w-4xl mx-auto">
        <motion.div 
          initial={{ opacity: 0, scale: 0.8, rotate: -5 }} 
          animate={{ opacity: 1, scale: 1, rotate: 0 }} 
          transition={{ type: "spring", bounce: 0.5 }}
          className="inline-block bg-white px-8 py-4 rounded-3xl shadow-xl border-4 border-yellow-400 mb-8 transform -rotate-2"
        >
          <h1 className="text-4xl md:text-6xl font-black text-indigo-600 tracking-tight">
            {site.heroHeadline}
          </h1>
        </motion.div>
        <motion.p 
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
          className="text-2xl md:text-3xl mb-10 text-slate-800 font-bold bg-white/50 inline-block px-6 py-2 rounded-2xl"
        >
          {site.heroSubheadline}
        </motion.p>
      </header>

      {/* About */}
      <section className="py-16 px-6 max-w-3xl mx-auto">
        <motion.div 
          initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
          className="bg-white/90 backdrop-blur-sm p-8 md:p-12 rounded-[3rem] shadow-xl border-4 border-white text-center"
        >
          <h2 className="text-3xl font-black mb-6 text-pink-500">¿De qué trata? 🤔</h2>
          <p className="text-xl text-slate-700 leading-relaxed font-medium">
            {site.aboutText}
          </p>
        </motion.div>
      </section>

      {/* Fun Facts */}
      <section className="py-16 px-6 max-w-5xl mx-auto">
        <h2 className="text-3xl md:text-4xl font-black mb-12 text-center text-indigo-800 bg-white/50 inline-block px-8 py-3 rounded-3xl mx-auto flex justify-center w-max">
          ¡Cosas Geniales! ✨
        </h2>
        <div className="grid md:grid-cols-3 gap-8">
          {site.funFacts.map((fact, i) => (
            <motion.div 
              key={i} 
              initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}
              className="bg-white p-8 rounded-[2.5rem] shadow-xl border-4 border-white hover:border-sky-400 transition-colors text-center group"
            >
              <div className="text-6xl mb-6 transform group-hover:scale-110 transition-transform duration-300">
                {fact.emoji}
              </div>
              <h3 className="text-2xl font-black mb-4 text-slate-800">{fact.title}</h3>
              <p className="text-lg text-slate-600 font-medium">{fact.description}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Footer / CTA */}
      <footer className="py-24 px-6 text-center">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }}
          className="max-w-2xl mx-auto bg-indigo-600 text-white p-12 rounded-[3rem] shadow-2xl border-4 border-indigo-400"
        >
          <h2 className="text-3xl md:text-4xl font-black mb-8">{site.callToAction}</h2>
          <button className="bg-yellow-400 hover:bg-yellow-300 text-indigo-900 px-10 py-5 rounded-full font-black text-2xl transition-transform hover:scale-105 shadow-lg">
            ¡Haz clic aquí! 🎈
          </button>
        </motion.div>
        <p className="mt-16 text-slate-700 font-bold opacity-70">
          © {new Date().getFullYear()} {site.businessName}. Creado con magia ✨
        </p>
      </footer>
    </div>
  );
}

// --- Publish Celebration Modal ---
function PublishedModal({ site, onClose }: { site: SiteData, onClose: () => void }) {
  const url = `https://magia.web/${site.businessName.toLowerCase().replace(/[^a-z0-9]/g, '-')}`;
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="absolute inset-0 bg-indigo-900/80 backdrop-blur-sm"
        onClick={onClose}
      />
      <motion.div 
        initial={{ opacity: 0, scale: 0.8, y: 50 }} 
        animate={{ opacity: 1, scale: 1, y: 0 }} 
        exit={{ opacity: 0, scale: 0.8, y: 50 }}
        className="relative w-full max-w-lg bg-white rounded-[3rem] shadow-2xl p-8 md:p-12 text-center border-8 border-emerald-400"
      >
        {/* Confetti simulation */}
        <div className="absolute -top-12 left-1/2 -translate-x-1/2 text-7xl animate-bounce">
          🎉
        </div>

        <h2 className="text-3xl md:text-4xl font-black text-slate-800 mt-4 mb-4">
          ¡Felicidades! 🚀
        </h2>
        <p className="text-xl text-slate-600 font-medium mb-8">
          Tu página web ya está publicada en internet. ¡Es hora de compartirla con todo el mundo!
        </p>

        <div className="bg-slate-100 p-4 rounded-2xl flex items-center justify-between gap-4 mb-8 border-2 border-slate-200">
          <div className="flex items-center gap-3 overflow-hidden">
            <Globe className="w-6 h-6 text-sky-500 shrink-0" />
            <span className="text-lg font-bold text-slate-700 truncate">{url}</span>
          </div>
          <button 
            onClick={handleCopy}
            className="bg-white p-3 rounded-xl shadow-sm hover:bg-sky-50 text-sky-600 transition-colors shrink-0"
            title="Copiar enlace"
          >
            {copied ? <CheckCircle2 className="w-6 h-6 text-emerald-500" /> : <Copy className="w-6 h-6" />}
          </button>
        </div>

        <button 
          onClick={onClose}
          className="w-full bg-indigo-500 hover:bg-indigo-600 text-white py-4 rounded-2xl font-black text-xl transition-transform hover:scale-105 shadow-lg shadow-indigo-500/30"
        >
          ¡Genial, volver al chat!
        </button>
      </motion.div>
    </div>
  );
}
