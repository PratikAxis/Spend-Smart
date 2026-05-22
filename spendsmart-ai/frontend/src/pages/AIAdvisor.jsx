import React, { useState, useEffect, useRef } from 'react';
import api from '../services/api';
import { 
  Bot, 
  Send, 
  Sparkles, 
  User, 
  Loader2, 
  ArrowRight,
  TrendingDown,
  DollarSign,
  Coffee,
  HelpCircle
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const AIAdvisor = () => {
  const { user } = useAuth();
  
  const [messages, setMessages] = useState([
    {
      sender: 'ai',
      text: `Hello ${user?.name || 'there'}! I am SpendSmart AI, your personalized college finance assistant. Ask me anything about your current budget, saving tips, or check out your monthly summary.`
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  
  const messagesEndRef = useRef(null);

  // Auto-scroll to bottom of chat
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const suggestions = [
    { text: 'Generate my monthly summary', icon: DollarSign },
    { text: 'How do I save on Food/Zomato?', icon: Coffee },
    { text: 'Explain my impulse buys', icon: TrendingDown },
    { text: 'Tips for budgeting entertainment', icon: HelpCircle }
  ];

  const handleSendMessage = async (textToSend) => {
    const prompt = textToSend.trim();
    if (!prompt) return;

    // Append user message
    const userMessage = { sender: 'user', text: prompt };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      // Build history for backend (map sender roles)
      const chatHistory = messages.map(m => ({
        sender: m.sender,
        text: m.text
      }));

      const response = await api.post('/chat', {
        message: prompt,
        history: chatHistory
      });

      // Append AI reply
      setMessages((prev) => [...prev, { sender: 'ai', text: response.data.reply }]);
    } catch (error) {
      console.error('Chat error:', error);
      setMessages((prev) => [
        ...prev, 
        { 
          sender: 'ai', 
          text: "I'm having a connection glitch trying to reach my brain. Here's a quick student tip: UPI payments feel invisible, but keeping a daily limit will protect your pocket money!" 
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-[calc(100vh-140px)] md:h-[calc(100vh-100px)] flex flex-col gap-6 text-white font-sans">
      
      {/* Title Header */}
      <div className="flex-shrink-0">
        <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight flex items-center gap-2">
          SpendSmart AI Chatbot
          <Sparkles className="h-6 w-6 text-accent animate-pulse" />
        </h1>
        <p className="text-sm text-textgrey mt-1">Talk to Gemini AI about saving hacks, budget planning, or spend alerts.</p>
      </div>

      {/* --- MAIN CHAT WINDOW CONTAINER --- */}
      <div className="flex-1 bg-cardbg border border-bordergrey/80 rounded-3xl flex flex-col overflow-hidden shadow-2xl relative">
        
        {/* Messages Stream */}
        <div className="flex-1 p-6 overflow-y-auto space-y-4">
          {messages.map((msg, i) => {
            const isUser = msg.sender === 'user';
            return (
              <div 
                key={i} 
                className={`flex gap-3 max-w-[85%] ${isUser ? 'ml-auto flex-row-reverse' : 'mr-auto'}`}
              >
                {/* Avatar */}
                <div className={`h-8 w-8 rounded-full flex items-center justify-center flex-shrink-0 border font-bold text-xs ${
                  isUser 
                    ? 'bg-accent/15 border-accent/30 text-accent' 
                    : 'bg-gradient-to-tr from-accent to-infoBlue border-transparent text-white'
                }`}>
                  {isUser ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                </div>

                {/* Message Bubble */}
                <div className={`p-3.5 rounded-2xl text-xs leading-relaxed ${
                  isUser 
                    ? 'bg-accent text-white rounded-tr-none' 
                    : 'bg-darkbg border border-bordergrey/60 text-white rounded-tl-none'
                }`}>
                  <p className="whitespace-pre-line">{msg.text}</p>
                </div>
              </div>
            );
          })}
          
          {/* AI Loading Bubble */}
          {loading && (
            <div className="flex gap-3 max-w-[80%] mr-auto items-center">
              <div className="h-8 w-8 rounded-full bg-gradient-to-tr from-accent to-infoBlue flex items-center justify-center border-transparent text-white">
                <Bot className="h-4 w-4" />
              </div>
              <div className="p-3 bg-darkbg border border-bordergrey/60 rounded-2xl rounded-tl-none flex items-center gap-1.5">
                <Loader2 className="h-3.5 w-3.5 text-accent animate-spin" />
                <span className="text-[10px] text-textgrey font-semibold">SpendSmart AI is analyzing...</span>
              </div>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>

        {/* Suggested prompts - hide when loading or if user has typed a lot */}
        {!loading && messages.length < 3 && (
          <div className="px-6 py-2 bg-darkbg/20 border-t border-bordergrey/30 flex gap-2 overflow-x-auto flex-shrink-0">
            {suggestions.map((sug, i) => {
              const SugIcon = sug.icon;
              return (
                <button
                  key={i}
                  onClick={() => handleSendMessage(sug.text)}
                  className="px-3.5 py-2 bg-darkbg hover:bg-bordergrey/80 border border-bordergrey/80 rounded-2xl text-[10px] font-bold text-textgrey hover:text-white flex items-center gap-1.5 flex-shrink-0 transition-all duration-200"
                >
                  <SugIcon className="h-3.5 w-3.5" />
                  {sug.text}
                </button>
              );
            })}
          </div>
        )}

        {/* Input box */}
        <div className="p-4 bg-darkbg/40 border-t border-bordergrey/80 flex-shrink-0">
          <form 
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage(input);
            }} 
            className="flex gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask for saving tips, canteen vs Zomato spends..."
              disabled={loading}
              className="flex-1 bg-darkbg border border-bordergrey focus:border-accent rounded-2xl py-3 px-4 text-xs text-white placeholder-bordergrey focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="p-3 bg-accent hover:bg-accent-hover disabled:opacity-50 text-white rounded-2xl transition-all flex items-center justify-center"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>

      </div>

    </div>
  );
};

export default AIAdvisor;
