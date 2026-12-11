import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Bot, Send, Plus, FileText, Trash2 } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import LoadingSpinner from '../components/LoadingSpinner';
import AlertBanner from '../components/AlertBanner';

const SAMPLE_QUESTIONS = [
  'How many casual leaves are available?',
  'What is the work-from-home policy?',
  'What documents should I submit during onboarding?',
  'How do I access company email?',
];

export default function AiAssistantPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialConvId = searchParams.get('conversationId') || '';

  const [conversations, setConversations] = useState([]);
  const [activeConversationId, setActiveConversationId] = useState(initialConvId);
  const [messages, setMessages] = useState([]);
  const [question, setQuestion] = useState('');
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const loadConversations = async () => {
    try {
      const res = await axiosClient.get('/conversations');
      setConversations(res.data.data || []);
    } catch {
      // Ignore sidebar load errors cleanly
    }
  };

  const loadConversationMessages = async (convId) => {
    if (!convId) {
      setMessages([]);
      return;
    }
    setLoadingMessages(true);
    try {
      const res = await axiosClient.get(`/conversations/${convId}`);
      setMessages(res.data.data?.messages || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load conversation.');
    } finally {
      setLoadingMessages(false);
    }
  };

  useEffect(() => {
    loadConversations();
  }, []);

  useEffect(() => {
    if (activeConversationId) {
      loadConversationMessages(activeConversationId);
    } else {
      setMessages([]);
    }
  }, [activeConversationId]);

  const startNewConversation = () => {
    setActiveConversationId('');
    setMessages([]);
    setSearchParams({});
  };

  const handleSelectConversation = (convId) => {
    setActiveConversationId(convId);
    setSearchParams({ conversationId: convId });
  };

  const handleDeleteConversation = async (convId, e) => {
    e.stopPropagation();
    try {
      await axiosClient.delete(`/conversations/${convId}`);
      if (activeConversationId === convId) {
        startNewConversation();
      }
      await loadConversations();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete conversation.');
    }
  };

  const handleSend = async (e, customQuestion = null) => {
    if (e) e.preventDefault();
    const text = (customQuestion ?? question).trim();
    if (!text || sending) return;

    setError('');
    setSending(true);

    const optimisticUserMsg = {
      _id: `temp-${Date.now()}`,
      role: 'user',
      content: text,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticUserMsg]);
    if (!customQuestion) setQuestion('');

    try {
      const res = await axiosClient.post(
        '/ai/ask',
        {
          question: text,
          conversationId: activeConversationId || undefined,
        },
        { timeout: 60000 }
      );

      const { conversationId, userMessage, assistantMessage } = res.data.data;
      setActiveConversationId(conversationId);
      setSearchParams({ conversationId });
      setMessages((prev) => [
        ...prev.filter((m) => m._id !== optimisticUserMsg._id),
        userMessage,
        assistantMessage,
      ]);
      await loadConversations();
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m._id !== optimisticUserMsg._id));
      setError(err.response?.data?.message || 'Failed to get AI response.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">AI Onboarding Assistant</h1>
          <p className="page-subtitle">
            Ask questions about company policies and onboarding procedures grounded in uploaded PDFs
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={startNewConversation}>
          <Plus size={16} />
          <span>New Conversation</span>
        </button>
      </div>

      <AlertBanner type="error" message={error} onClose={() => setError('')} />

      <div className="chat-layout">
        <div className="card" style={{ padding: 14 }}>
          <h2 style={{ fontSize: '0.92rem', fontWeight: 700, marginBottom: 10 }}>
            Recent Conversations
          </h2>
          {conversations.length === 0 ? (
            <p style={{ fontSize: '0.84rem', color: '#64748b' }}>
              No saved conversations yet. Ask your first question!
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {conversations.map((conv) => {
                const active = conv._id === activeConversationId;
                return (
                  <div
                    key={conv._id}
                    onClick={() => handleSelectConversation(conv._id)}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 8,
                      padding: '8px 10px',
                      borderRadius: 8,
                      cursor: 'pointer',
                      background: active ? '#eff6ff' : '#f8fafc',
                      border: active ? '1px solid #bfdbfe' : '1px solid #e2e8f0',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: '0.84rem',
                          fontWeight: 600,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {conv.title}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                        {new Date(conv.updatedAt).toLocaleDateString()}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => handleDeleteConversation(conv._id, e)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#94a3b8',
                        cursor: 'pointer',
                      }}
                      title="Delete conversation"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="card chat-box">
          <div className="chat-messages">
            {loadingMessages ? (
              <LoadingSpinner message="Loading conversation..." />
            ) : messages.length === 0 ? (
              <div style={{ margin: 'auto', textAlign: 'center', maxWidth: 520, padding: 20 }}>
                <Bot size={40} color="#2563eb" style={{ marginBottom: 10 }} />
                <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: 6 }}>
                  How can I help with your onboarding?
                </h2>
                <p style={{ fontSize: '0.88rem', color: '#64748b', marginBottom: 16 }}>
                  Answers are generated exclusively from uploaded company handbooks and policy PDFs,
                  with exact document titles and page numbers.
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
                  {SAMPLE_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleSend(null, q)}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg._id}
                  className={`msg-bubble ${
                    msg.role === 'user' ? 'msg-user' : 'msg-assistant'
                  }`}
                >
                  <div>{msg.content}</div>

                  {msg.role === 'assistant' &&
                    Array.isArray(msg.sourceReferences) &&
                    msg.sourceReferences.length > 0 && (
                      <div className="sources-box">
                        <strong style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <FileText size={14} />
                          Source References:
                        </strong>
                        {msg.sourceReferences.map((src, idx) => (
                          <div key={`${src.resourceId}-${src.pageNumber}-${idx}`} className="source-chip">
                            <div style={{ fontWeight: 600 }}>
                              {src.resourceTitle} — Page {src.pageNumber}
                              {src.similarity ? ` (Relevance: ${Math.round(src.similarity * 100)}%)` : ''}
                            </div>
                            {src.excerpt && (
                              <div style={{ color: '#475569', marginTop: 3 }}>
                                “{src.excerpt}”
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                </div>
              ))
            )}

            {sending && (
              <div className="msg-bubble msg-assistant">
                Searching uploaded company documents and generating grounded answer...
              </div>
            )}
          </div>

          <form
            onSubmit={handleSend}
            style={{
              display: 'flex',
              gap: 10,
              paddingTop: 12,
              borderTop: '1px solid #e2e8f0',
            }}
          >
            <input
              className="form-input"
              placeholder="Ask about leave policies, WFH rules, documents to submit..."
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              disabled={sending}
            />
            <button type="submit" className="btn btn-primary" disabled={sending || !question.trim()}>
              <Send size={16} />
              <span>Send</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
