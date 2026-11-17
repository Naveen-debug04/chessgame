import React, { useState, useEffect, useRef } from 'react';
import { Send, Smile } from 'lucide-react';
import soundService from '../../services/sound';

export default function GameChat({ socket, gameId, currentUser }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const chatBottomRef = useRef(null);

  useEffect(() => {
    if (!socket || !gameId) return;

    // Request chat history
    socket.emit('chat:history', { gameId });

    const handleHistory = (data) => {
      if (data.gameId === gameId && Array.isArray(data.messages)) {
        setMessages(data.messages);
      }
    };

    const handleMessage = (msg) => {
      if (msg.gameId === gameId) {
        setMessages(prev => [...prev, msg]);
        soundService.playNotify();
      }
    };

    socket.on('chat:history', handleHistory);
    socket.on('chat:message', handleMessage);

    return () => {
      socket.off('chat:history', handleHistory);
      socket.off('chat:message', handleMessage);
    };
  }, [socket, gameId]);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = (textToSend) => {
    const content = textToSend || input;
    if (!content.trim() || !socket) return;

    socket.emit('chat:send', {
      gameId,
      content: content.trim()
    });

    if (!textToSend) setInput('');
  };

  const QUICK_TAUNTS = ['Good luck! Have fun.', 'Nice move!', 'Impressive defense.', 'Good game!'];

  return (
    <div className="flex flex-col h-full bg-verse-card rounded-2xl border border-verse-border overflow-hidden">
      <div className="px-3.5 py-2.5 border-b border-verse-border bg-verse-surface/50 flex items-center justify-between">
        <span className="text-xs font-mono font-bold tracking-wider uppercase text-verse-slate">
          In-Game Chat
        </span>
        <span className="text-[10px] text-verse-slate font-mono">Encrypted</span>
      </div>

      {/* Messages Feed */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2 text-xs">
        {messages.length === 0 ? (
          <div className="h-full flex items-center justify-center text-verse-slate/60 text-xs italic">
            Say hello to your opponent!
          </div>
        ) : (
          messages.map((m, idx) => {
            const isMe = m.senderId === (currentUser?.id || currentUser?._id);
            return (
              <div key={idx} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                <div className="flex items-center gap-1.5 mb-0.5">
                  <span className="text-[10px] font-semibold text-verse-slate">{m.senderName}</span>
                </div>
                <div
                  className={`px-3 py-1.5 rounded-2xl max-w-[85%] break-words ${
                    isMe
                      ? 'bg-verse-emerald text-verse-navy font-medium rounded-br-none shadow-sm'
                      : 'bg-verse-surface text-verse-ivory rounded-bl-none border border-verse-border'
                  }`}
                >
                  {m.content}
                </div>
              </div>
            );
          })
        )}
        <div ref={chatBottomRef} />
      </div>

      {/* Quick Taunts / Courtesy buttons */}
      <div className="px-2 py-1.5 border-t border-verse-border/60 bg-verse-surface/30 flex items-center gap-1 overflow-x-auto no-scrollbar">
        {QUICK_TAUNTS.map((taunt, i) => (
          <button
            key={i}
            onClick={() => handleSend(taunt)}
            className="shrink-0 px-2 py-0.5 rounded-full bg-verse-surface hover:bg-verse-card border border-verse-border text-[10px] text-verse-slate hover:text-verse-emerald transition-colors"
          >
            {taunt}
          </button>
        ))}
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="p-2 border-t border-verse-border bg-verse-surface/50 flex items-center gap-1.5"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Send a message..."
          maxLength={300}
          className="flex-1 bg-verse-card border border-verse-border rounded-xl px-3 py-1.5 text-xs text-verse-ivory placeholder-verse-slate/60 focus:outline-none focus:border-verse-emerald/50"
        />
        <button
          type="submit"
          disabled={!input.trim()}
          className="p-1.5 rounded-xl bg-verse-emerald hover:bg-verse-emeraldDark disabled:opacity-40 text-verse-navy transition-all"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
}
