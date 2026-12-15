import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { Avatar } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatWhen, sameId } from '../format.js';
import { getSocket } from '../socket.js';

function partnerOf(conversation, me) {
  return (conversation.participants || []).find((person) => !sameId(person.id, me)) || conversation.participants?.[0];
}

export function Chat() {
  const { id } = useParams();
  const { user } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [loadingThread, setLoadingThread] = useState(false);
  const [live, setLive] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    api('/api/conversations')
      .then((data) => setConversations(data.conversations))
      .catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    const socket = getSocket();
    setLive(Boolean(socket?.connected));
    const connected = () => setLive(true);
    const disconnected = () => setLive(false);
    socket?.on('connect', connected);
    socket?.on('disconnect', disconnected);
    const onInbox = (summary) => {
      setConversations((current) => {
        const exists = current.some((item) => sameId(item.id, summary.conversationId));
        const next = exists
          ? current.map((item) => (
            sameId(item.id, summary.conversationId)
              ? { ...item, lastBody: summary.lastBody, lastMessageAt: summary.lastMessageAt }
              : item
          ))
          : current;
        return [...next].sort((a, b) => new Date(b.lastMessageAt || 0) - new Date(a.lastMessageAt || 0));
      });
    };
    socket?.on('inbox:message', onInbox);
    return () => {
      socket?.off('connect', connected);
      socket?.off('disconnect', disconnected);
      socket?.off('inbox:message', onInbox);
    };
  }, []);

  useEffect(() => {
    if (!id) {
      setMessages([]);
      return undefined;
    }
    let cancelled = false;
    setLoadingThread(true);
    api(`/api/conversations/${id}/messages`)
      .then((data) => { if (!cancelled) setMessages(data.messages); })
      .catch((err) => { if (!cancelled) setError(err.message); })
      .finally(() => { if (!cancelled) setLoadingThread(false); });

    const socket = getSocket();
    socket?.emit('conv:join', id);
    const onNew = (message) => {
      if (!sameId(message.conversationId, id)) return;
      setMessages((current) => (
        current.some((item) => sameId(item.id, message.id)) ? current : [...current, message]
      ));
    };
    socket?.on('message:new', onNew);
    return () => {
      cancelled = true;
      socket?.off('message:new', onNew);
    };
  }, [id]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [messages, id]);

  const active = conversations.find((item) => sameId(item.id, id));
  const partner = active ? partnerOf(active, user.id) : null;

  async function send(event) {
    event.preventDefault();
    const body = draft.trim();
    if (!body || !id) return;
    setDraft('');
    setError('');
    const socket = getSocket();
    if (socket) {
      socket.emit('message:send', { conversationId: id, body }, (ack) => {
        if (ack && !ack.ok) setError(ack.error || 'Could not send message');
      });
      return;
    }
    try {
      const data = await api(`/api/conversations/${id}/messages`, { method: 'POST', body: { body } });
      setMessages((current) => (
        current.some((item) => sameId(item.id, data.message.id)) ? current : [...current, data.message]
      ));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="page chat-page">
      <header className="page-head">
        <div>
          <p className="eyebrow">Messages</p>
          <h1>Campus chat</h1>
        </div>
        <span className={`live-status${live ? ' connected' : ''}`}><i />{live ? 'Live updates on' : 'Reconnecting…'}</span>
      </header>
      {error ? <p className="error">{error}</p> : null}
      <div className="chat-layout">
        <aside className="convo-list">
          {conversations.length === 0 ? <p className="muted">No threads yet. Message someone from their profile, or accept a swap.</p> : null}
          {conversations.map((conversation) => {
            const person = partnerOf(conversation, user.id);
            return (
              <Link key={conversation.id} to={`/chat/${conversation.id}`} className={`convo${sameId(conversation.id, id) ? ' active' : ''}`}>
                <Avatar name={person?.name} color={person?.avatarColor} size={36} />
                <span>
                  <strong>{person?.name || 'Student'}</strong>
                  <small>{conversation.lastBody || 'No messages yet'}</small>
                </span>
              </Link>
            );
          })}
        </aside>
        <section className="thread">
          {!id ? <p className="muted thread-empty">Choose a conversation.</p> : null}
          {id && partner ? (
            <header className="thread-head">
              <Avatar name={partner.name} color={partner.avatarColor} size={36} />
              <div>
                <strong>{partner.name}</strong>
                <small>{partner.program || partner.college || 'Student'}</small>
              </div>
              <Link to={`/students/${partner.id}`}>Profile</Link>
            </header>
          ) : null}
          <div className="bubbles">
            {loadingThread ? <p className="muted">Loading messages…</p> : null}
            {id && !loadingThread && messages.length === 0 ? <p className="muted">Say hello and agree on the hour.</p> : null}
            {messages.map((message) => {
              const mine = sameId(message.sender?.id, user.id);
              return (
                <article key={message.id} className={`bubble${mine ? ' mine' : ''}`}>
                  <p>{message.body}</p>
                  <small>{mine ? 'You' : message.sender?.name} · {formatWhen(message.createdAt)}</small>
                </article>
              );
            })}
            <div ref={endRef} />
          </div>
          {id ? (
            <form className="composer" onSubmit={send}>
              <input
                value={draft}
                maxLength={2000}
                placeholder="Write a message"
                onChange={(event) => setDraft(event.target.value)}
              />
              <button className="btn primary" type="submit" disabled={!draft.trim()}>Send</button>
            </form>
          ) : null}
        </section>
      </div>
    </div>
  );
}
