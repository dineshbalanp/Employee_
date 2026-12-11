import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { History, Search, Trash2, Eye, MessageSquarePlus, FileText } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import LoadingSpinner from '../components/LoadingSpinner';
import AlertBanner from '../components/AlertBanner';
import EmptyState from '../components/EmptyState';

export default function QuestionHistoryPage() {
  const [conversations, setConversations] = useState([]);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadHistory = async () => {
    setLoading(true);
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      const res = await axiosClient.get('/conversations', { params });
      setConversations(res.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load question history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handleViewConversation = async (id) => {
    setError('');
    try {
      const res = await axiosClient.get(`/conversations/${id}`);
      setSelected(res.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load conversation messages.');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this conversation from your history?')) return;
    setError('');
    setSuccess('');
    try {
      await axiosClient.delete(`/conversations/${id}`);
      if (selected?.conversation?._id === id) {
        setSelected(null);
      }
      setSuccess('Conversation deleted.');
      await loadHistory();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete conversation.');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Question History</h1>
          <p className="page-subtitle">
            Review past onboarding questions, grounded AI answers, and source references
          </p>
        </div>
        <Link to="/assistant" className="btn btn-primary">
          <MessageSquarePlus size={16} />
          <span>New Conversation</span>
        </Link>
      </div>

      <AlertBanner type="error" message={error} onClose={() => setError('')} />
      <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />

      <div className="card" style={{ marginBottom: 18 }}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadHistory();
          }}
          style={{ display: 'flex', gap: 10 }}
        >
          <input
            className="form-input"
            placeholder="Search your previous questions and answers..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button type="submit" className="btn btn-secondary">
            <Search size={16} />
            <span>Search</span>
          </button>
        </form>
      </div>

      <div className="grid-2">
        <div className="card">
          <h2 className="card-title">Saved Conversations</h2>
          {loading ? (
            <LoadingSpinner message="Loading question history..." />
          ) : conversations.length === 0 ? (
            <EmptyState
              icon={History}
              title="No saved conversations"
              description="Questions you ask the AI Onboarding Assistant are automatically saved here."
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {conversations.map((conv) => (
                <div
                  key={conv._id}
                  style={{
                    padding: 12,
                    borderRadius: 10,
                    border:
                      selected?.conversation?._id === conv._id
                        ? '1px solid #2563eb'
                        : '1px solid #e2e8f0',
                    background: '#f8fafc',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600 }}>{conv.title}</div>
                    <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                      {new Date(conv.updatedAt || conv.createdAt).toLocaleString()}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleViewConversation(conv._id)}
                    >
                      <Eye size={14} /> View
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => handleDelete(conv._id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 12,
            }}
          >
            <h2 className="card-title" style={{ marginBottom: 0 }}>
              Conversation Transcript
            </h2>
            {selected?.conversation && (
              <Link
                to={`/assistant?conversationId=${selected.conversation._id}`}
                className="btn btn-secondary btn-sm"
              >
                Continue in Chat
              </Link>
            )}
          </div>

          {!selected ? (
            <EmptyState
              title="Select a conversation"
              description="Click View on any conversation to inspect the Q&A and document references."
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {selected.messages.map((msg) => (
                <div
                  key={msg._id}
                  style={{
                    padding: 12,
                    borderRadius: 10,
                    background: msg.role === 'user' ? '#eff6ff' : '#f8fafc',
                    border: '1px solid #e2e8f0',
                  }}
                >
                  <div
                    style={{
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      color: '#64748b',
                      marginBottom: 4,
                    }}
                  >
                    {msg.role === 'user' ? 'YOU' : 'AI ASSISTANT'} •{' '}
                    {new Date(msg.createdAt).toLocaleString()}
                  </div>
                  <div style={{ whiteSpace: 'pre-wrap', fontSize: '0.9rem' }}>{msg.content}</div>

                  {msg.sourceReferences?.length > 0 && (
                    <div style={{ marginTop: 8, fontSize: '0.8rem', color: '#475569' }}>
                      <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <FileText size={13} /> Sources:
                      </strong>{' '}
                      {msg.sourceReferences
                        .map((s) => `${s.resourceTitle} (Page ${s.pageNumber})`)
                        .join(', ')}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
