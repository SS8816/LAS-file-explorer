import { useState, useRef, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import ReactMarkdown from 'react-markdown';
import { chatWithWellData, getUsage } from '../services/api';
import { InfoIcon, LoaderIcon, LayersIcon } from './ui/Icons';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface Props {
  wellId: string;
}

const sampleQuestions = [
  { text: 'What is the average TOTAL_GAS value?', category: 'STATISTICS' },
  { text: 'Identify potential hydrocarbon zones', category: 'ANALYSIS' },
  { text: 'Explain the anomalies detected', category: 'ANOMALIES' },
  { text: 'Compare HC1 and HC2 curves', category: 'COMPARISON' },
  { text: 'What depths show the highest gas readings?', category: 'INSIGHTS' },
  { text: 'Suggest zones for further investigation', category: 'RECOMMENDATIONS' },
];

// Waveform SVG icon for AI avatar
const WaveformIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round">
    <path d="M2 12h2M6 8v8M10 5v14M14 9v6M18 7v10M22 12h-2" />
  </svg>
);

// Send arrow icon
const SendIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="22" y1="2" x2="11" y2="13" />
    <polygon points="22 2 15 22 11 13 2 9 22 2" />
  </svg>
);

export const ChatbotModern = ({ wellId }: Props) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');

  const queryClient = useQueryClient();

  const { data: usage } = useQuery({
    queryKey: ['aiUsage'],
    queryFn: getUsage,
  });

  const isLimitReached = usage ? usage.chats_used >= usage.chats_limit : false;

  const chatMutation = useMutation({
    mutationFn: (message: string) =>
      chatWithWellData(wellId, {
        message,
        conversationHistory: messages,
      }),
    onSuccess: (data) => {
      setMessages((prev) => [...prev, { role: 'assistant', content: data.response }]);
      queryClient.invalidateQueries({ queryKey: ['aiUsage'] });
    },
    onError: (error: any) => {
      const errDetail = error.response?.data?.detail;
      const errMsg = errDetail?.error === 'daily_limit_reached'
        ? 'Daily limit reached. Try again tomorrow.'
        : 'Error generating response.';
      setMessages((prev) => [...prev, { role: 'assistant', content: `**Error:** ${errMsg}` }]);
    }
  });

  const handleSendMessage = () => {
    if (!inputMessage.trim()) return;
    const userMessage = inputMessage.trim();
    setMessages((prev) => [...prev, { role: 'user', content: userMessage }]);
    setInputMessage('');
    chatMutation.mutate(userMessage);
  };

  const handleSampleQuestion = (question: string) => {
    setInputMessage(question);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const endOfMessagesRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const [showCapabilities, setShowCapabilities] = useState(false);

  return (
    <div className="flex h-full w-full overflow-hidden rounded-lg" style={{ border: '1px solid #B1ADA1', background: '#F4F3EE' }}>
      {/* Left Sidebar */}
      <div className="w-72 flex-shrink-0 flex flex-col" style={{ background: '#F7F5F2', borderRight: '1px solid #B1ADA1' }}>
        <div className="p-4 flex items-center justify-between" style={{ borderBottom: '1px solid #B1ADA1' }}>
          <div className="flex items-center gap-2">
            <LayersIcon />
            <span className="font-semibold text-sm" style={{ color: '#1C1A17' }}>Well Context</span>
          </div>
          <button
            onClick={() => setShowCapabilities(!showCapabilities)}
            className="p-1 rounded-full transition-colors"
            style={{ color: '#6B6760' }}
            title="Capabilities & Limitations"
          >
            <InfoIcon />
          </button>
        </div>

        {/* Capabilities Panel */}
        {showCapabilities && (
          <div className="p-4 text-sm relative" style={{ background: '#F7F5F2', borderBottom: '1px solid #B1ADA1' }}>
            <button className="absolute top-2 right-2" style={{ color: '#B1ADA1' }} onClick={() => setShowCapabilities(false)}>✕</button>
            <p className="font-semibold mb-1" style={{ color: '#C15F3C' }}>What I can help with:</p>
            <ul className="space-y-1 mb-3 list-disc pl-4" style={{ color: '#1C1A17' }}>
              <li>Answer questions about statistics</li>
              <li>Explain trends in curves</li>
              <li>Interpret geological data</li>
            </ul>
            <p className="font-semibold mb-1" style={{ color: '#6B6760' }}>Limitations:</p>
            <ul className="space-y-1 list-disc pl-4" style={{ color: '#6B6760' }}>
              <li>Cannot calculate new statistics</li>
              <li>Cannot modify data</li>
            </ul>
          </div>
        )}

        {/* Sample Questions */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-widest mb-3" style={{ color: '#B1ADA1' }}>Sample Questions</h3>
          {sampleQuestions.map((q, idx) => (
            <button
              key={idx}
              onClick={() => handleSampleQuestion(q.text)}
              className="flex flex-col w-full text-left p-3 rounded-lg transition-all text-sm group"
              style={{
                background: '#F4F3EE',
                border: '1px solid #B1ADA1',
                borderLeft: '3px solid transparent',
              }}
              onMouseOver={(e) => {
                (e.currentTarget as HTMLButtonElement).style.borderLeftColor = '#C15F3C';
                (e.currentTarget as HTMLButtonElement).style.background = '#F0EDE8';
              }}
              onMouseOut={(e) => {
                (e.currentTarget as HTMLButtonElement).style.borderLeftColor = 'transparent';
                (e.currentTarget as HTMLButtonElement).style.background = '#F4F3EE';
              }}
            >
              <span
                className="inline-block mb-1.5"
                style={{
                  background: '#F0EDE8',
                  color: '#C15F3C',
                  fontSize: 10,
                  fontWeight: 600,
                  letterSpacing: '1.5px',
                  borderRadius: 4,
                  padding: '2px 8px',
                }}
              >
                {q.category}
              </span>
              <p className="leading-snug font-medium" style={{ color: '#1C1A17' }}>{q.text}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Right Chat Area */}
      <div className="flex-1 flex flex-col overflow-hidden relative" style={{ background: '#F4F3EE' }}>
        {/* Header */}
        <div className="p-4 flex items-center gap-3" style={{ borderBottom: '1px solid #B1ADA1' }}>
          {/* Crail AI Avatar */}
          <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: '#C15F3C' }}>
            <WaveformIcon />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-3">
              <h2 className="text-base font-semibold" style={{ color: '#1C1A17' }}>Well Data Assistant</h2>
              {usage && (
                <span style={{ background: '#F0EDE8', color: isLimitReached ? '#C15F3C' : '#6B6760', borderRadius: 20, padding: '3px 10px', fontSize: 12, fontWeight: 500 }}>
                  Chats today: {usage.chats_used} / {usage.chats_limit}
                </span>
              )}
            </div>
            <p className="text-xs" style={{ color: '#6B6760' }}>Ask questions about your well-log data</p>
          </div>
        </div>

        {/* Messages — flex-1 + min-h-0 so it shrinks properly and scrolls */}
        <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-5" style={{ background: '#F7F5F2' }}>
          {messages.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center text-center" style={{ color: '#B1ADA1' }}>
              <WaveformIcon />
              <p className="mt-4 font-medium" style={{ color: '#6B6760' }}>How can I help with this well today?</p>
              <p className="text-sm mt-1" style={{ color: '#B1ADA1' }}>Select a sample question from the left or type your own.</p>
            </div>
          )}

          {messages.map((message, idx) => (
            <div key={idx} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {/* AI Avatar */}
              {message.role === 'assistant' && (
                <div className="w-7 h-7 rounded-md flex items-center justify-center flex-shrink-0 mr-2 mt-1" style={{ background: '#C15F3C' }}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round">
                    <path d="M2 12h2M6 8v8M10 5v14M14 9v6M18 7v10M22 12h-2" />
                  </svg>
                </div>
              )}
              <div
                style={message.role === 'user'
                  ? {
                    background: '#1C1A17',
                    color: '#F7F5F2',
                    borderRadius: '18px 18px 4px 18px',
                    padding: '10px 16px',
                    maxWidth: '60%',
                    fontSize: 14,
                  }
                  : {
                    background: '#F7F5F2',
                    border: '1px solid #E8E4DF',
                    borderLeft: '3px solid #C15F3C',
                    borderRadius: '4px 18px 18px 18px',
                    padding: '12px 16px',
                    maxWidth: '75%',
                  }
                }
              >
                <div className="prose prose-sm max-w-none">
                  <ReactMarkdown>{message.content}</ReactMarkdown>
                </div>
              </div>
            </div>
          ))}

          {chatMutation.isPending && (
            <div className="flex justify-start">
              <div className="w-7 h-7 rounded-md flex items-center justify-center flex-shrink-0 mr-2 mt-1" style={{ background: '#C15F3C' }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round">
                  <path d="M2 12h2M6 8v8M10 5v14M14 9v6M18 7v10M22 12h-2" />
                </svg>
              </div>
              <div style={{ background: '#F7F5F2', border: '1px solid #B1ADA1', borderLeft: '3px solid #C15F3C', borderRadius: '4px 18px 18px 18px', padding: '12px 16px' }}>
                <div className="flex items-center gap-2 text-sm" style={{ color: '#6B6760' }}>
                  <LoaderIcon />
                  <span className="animate-pulse">Thinking...</span>
                </div>
              </div>
            </div>
          )}
          <div ref={endOfMessagesRef} />
        </div>

        {/* Input — compact fixed area */}
        <div className="flex-shrink-0 px-4 py-3" style={{ borderTop: '1px solid #B1ADA1', background: '#F4F3EE' }}>
          <div className="flex gap-2 items-center">
            <textarea
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={isLimitReached ? 'Daily chat limit reached' : 'Ask a question... (Shift+Enter for new line)'}
              disabled={chatMutation.isPending || isLimitReached}
              rows={1}
              className="flex-1 px-4 py-2.5 text-sm resize-none disabled:cursor-not-allowed"
              style={{
                border: '1.5px solid #B1ADA1',
                borderRadius: 12,
                outline: 'none',
                color: '#1C1A17',
                background: isLimitReached ? '#E8E4DF' : '#F7F5F2',
                transition: 'border-color 0.2s',
                lineHeight: '1.5',
                maxHeight: 80,
                overflowY: 'auto',
              }}
              onFocus={(e) => (e.currentTarget.style.borderColor = '#C15F3C')}
              onBlur={(e) => (e.currentTarget.style.borderColor = '#B1ADA1')}
            />
            {/* Filled Crail circle send button */}
            <button
              onClick={handleSendMessage}
              disabled={chatMutation.isPending || !inputMessage.trim() || isLimitReached}
              className="flex-shrink-0 w-11 h-11 rounded-full flex items-center justify-center transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ background: '#C15F3C' }}
              onMouseOver={(e) => { if (!chatMutation.isPending && inputMessage.trim() && !isLimitReached) (e.currentTarget.style.background = '#A44F30'); }}
              onMouseOut={(e) => { if (!chatMutation.isPending && inputMessage.trim() && !isLimitReached) (e.currentTarget.style.background = '#C15F3C'); }}
              title="Send message"
            >
              {chatMutation.isPending
                ? <LoaderIcon />
                : <SendIcon />}
            </button>
          </div>
          {isLimitReached && (
            <p className="text-xs mt-2 ml-1" style={{ color: '#C15F3C' }}>
              You've reached your daily limit of {usage?.chats_limit} messages.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};