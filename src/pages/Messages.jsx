import { useState } from 'react';
import { api } from '../api/client';
import './Messages.css';

const Messages = () => {
  const [key, setKey] = useState('');
  const [messages, setMessages] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const load = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.getMessages(key);
      setMessages(res.data);
    } catch (err) {
      setMessages(null);
      setError(err.status === 403 ? 'Wrong admin key.' : err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="messages-page">
      <div className="messages-container">
        <h1>Farmer Messages</h1>

        {messages === null ? (
          <form onSubmit={load} className="messages-key-form">
            <input
              type="password"
              value={key}
              onChange={(e) => setKey(e.target.value)}
              placeholder="Enter admin key"
              required
            />
            <button type="submit" disabled={loading}>{loading ? 'Loading...' : 'View Messages'}</button>
            {error && <p className="messages-error">{error}</p>}
          </form>
        ) : messages.length === 0 ? (
          <p>No messages yet.</p>
        ) : (
          <div className="messages-list">
            {messages.map((m) => (
              <div key={m.id} className="message-card">
                <div className="message-top">
                  <strong>{m.subject}</strong>
                  <span>{new Date(m.receivedAt).toLocaleString()}</span>
                </div>
                <p className="message-body">{m.message}</p>
                <p className="message-meta">
                  {m.name} &middot; {m.phone} &middot; {m.email}{m.location ? ` · ${m.location}` : ''}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Messages;
