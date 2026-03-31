'use client';
import { useState, useEffect, useRef } from 'react';
import io from 'socket.io-client';

// ── SOCKET.IO connection ──
const socket = io('http://localhost:4000', {
  autoConnect: false,
});

export default function ThreadPage() {
  const [isMounted, setIsMounted] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  
  // Real-time state
  const [username, setUsername] = useState('Anonymous');
  const [comments, setComments] = useState<any[]>([]);
  const [onlineCount, setOnlineCount] = useState(0);
  
  // Input fields
  const [inputValue, setInputValue] = useState('');
  const [likedComments, setLikedComments] = useState<Set<string>>(new Set());
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // High-End Notifications
  const [notifications, setNotifications] = useState<any[]>([]);

  // Smooth UI mounting and theming
  useEffect(() => {
    if (!isMounted) {
      const savedTheme = localStorage.getItem('theme');
      const savedName = localStorage.getItem('username');
      const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
      const initialDark = savedTheme === 'dark' || (!savedTheme && prefersDark);
      
      setDarkMode(initialDark);
      document.documentElement.setAttribute('data-theme', initialDark ? 'dark' : 'light');
      
      if (savedName) setUsername(savedName);
      
      setIsMounted(true);
    } else {
      document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light');
      localStorage.setItem('theme', darkMode ? 'dark' : 'light');
    }
  }, [darkMode, isMounted]);

  // Handle username change
  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newName = e.target.value;
    setUsername(newName);
    localStorage.setItem('username', newName);
  };

  // Socket setup
  useEffect(() => {
    if (!isMounted) return;

    socket.connect();
    socket.on('connect', () => {
      // the backend has a set_username listener which is mostly for tracking connectivity
      socket.emit('set_username', { username: username || 'Anonymous' });
    });

    socket.on('load_comments', (loadedComments: any[]) => {
      setComments(loadedComments);
    });

    socket.on('new_comment', (comment: any) => {
      setComments((prev) => {
        if (prev.find(c => c.id === comment.id)) return prev;
        return [comment, ...prev];
      });
    });

    socket.on('comment_notification', (data: any) => {
      addNotification(`<strong>${data.username}</strong> has commented`, 'comment');
    });

    socket.on('online_count', (count: number) => {
      setOnlineCount(count);
    });

    return () => {
      socket.off('connect');
      socket.off('load_comments');
      socket.off('new_comment');
      socket.off('comment_notification');
      socket.off('online_count');
      socket.disconnect();
    };
  }, [isMounted]);

  const addNotification = (htmlMsg: string, type: 'comment' | 'success') => {
    const id = Date.now() + Math.random();
    setNotifications(prev => [{ id, htmlMsg, type, time: 'just now' }, ...prev]);
    // Auto remove
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== id));
    }, 4500);
  };

  const submitComment = () => {
    const text = inputValue.trim();
    if (!text) {
      addNotification('Please enter a comment before posting!', 'comment');
      return;
    }
    
    const finalName = username.trim() || 'Anonymous';
    
    socket.emit('add_comment', { username: finalName, text });
    setInputValue('');
    addNotification('Your comment was posted successfully! 🎉', 'success');
  };

  const toggleLike = (id: string) => {
    const newSet = new Set(likedComments);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setLikedComments(newSet);
  };

  if (!isMounted) return null; // Wait for hydration properly

  // Helper avatars
  const getAvatarColor = (name: string) => {
    const finalName = name || 'Anonymous';
    const colors = ['linear-gradient(135deg, #FF6B6B 0%, #FF8E53 100%)', 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)', 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)', 'linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)', 'linear-gradient(135deg, #f6d365 0%, #fda085 100%)'];
    const stringVal = finalName.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return colors[stringVal % colors.length];
  };

  return (
    <div style={{ minHeight: '100vh', transition: 'background 0.3s ease', paddingBottom: '80px', background: 'var(--bg)' }}>
      {/* Dynamic Global CSS Overrides for Ultra Premium Feel */}
      <style dangerouslySetInnerHTML={{__html: `
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');

        :root {
          --radius-xl: 24px;
          --radius-lg: 16px;
        }
        
        body, html {
          background-color: var(--bg);
          margin: 0;
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
        }

        .glass-header {
          position: sticky;
          top: 0;
          z-index: 100;
          background: ${darkMode ? 'rgba(26, 24, 20, 0.75)' : 'rgba(255, 255, 255, 0.75)'};
          backdrop-filter: blur(16px);
          -webkit-backdrop-filter: blur(16px);
          border-bottom: 1px solid var(--border);
          padding: 16px 24px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          transition: all 0.3s ease;
          box-shadow: 0 4px 30px rgba(0, 0, 0, 0.05);
        }

        .toggle-btn {
          display: flex;
          align-items: center;
          gap: 8px;
          background: var(--surface);
          border: 1px solid var(--border);
          color: var(--text);
          padding: 8px 20px;
          border-radius: 30px;
          cursor: pointer;
          font-size: 0.95rem;
          font-weight: 600;
          transition: transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.2s ease, border-color 0.2s ease;
          box-shadow: 0 4px 6px -1px ${darkMode ? 'rgba(0,0,0,0.5)' : 'rgba(0,0,0,0.05)'};
        }
        
        .toggle-btn:hover {
          transform: translateY(-2px) scale(1.02);
          box-shadow: 0 10px 15px -3px ${darkMode ? 'rgba(0,0,0,0.6)' : 'rgba(0,0,0,0.1)'};
          border-color: var(--text3);
        }

        .toggle-btn:active {
          transform: translateY(0) scale(0.98);
        }

        .card-premium {
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: var(--radius-xl);
          padding: 28px;
          box-shadow: var(--shadow);
          margin-bottom: 24px;
          transition: transform 0.3s ease, box-shadow 0.3s ease, background 0.3s ease;
        }

        .card-premium:hover {
          box-shadow: var(--shadow-lg);
        }

        .input-text {
          width: 100%;
          background: var(--bg2);
          color: var(--text);
          border: 2px solid transparent;
          border-radius: var(--radius-lg);
          padding: 14px 18px;
          font-size: 1.05rem;
          font-weight: 600;
          font-family: inherit;
          transition: all 0.3s ease;
          outline: none;
        }
        
        .input-text:focus {
          border-color: var(--accent);
          background: var(--surface);
          box-shadow: 0 0 0 4px var(--accent-bg);
        }

        .input-textarea {
          width: 100%;
          background: var(--bg2);
          color: var(--text);
          border: 2px solid transparent;
          border-radius: var(--radius-lg);
          padding: 16px 18px;
          font-size: 1.05rem;
          font-family: inherit;
          resize: vertical;
          min-height: 120px;
          transition: all 0.3s ease;
          outline: none;
        }

        .input-textarea:focus {
          border-color: var(--accent);
          background: var(--surface);
          box-shadow: 0 0 0 4px var(--accent-bg);
        }

        .btn-primary {
          background: linear-gradient(135deg, var(--accent) 0%, #ff8e53 100%);
          color: white;
          border: none;
          padding: 14px 32px;
          border-radius: 30px;
          font-weight: 700;
          font-size: 1.05rem;
          cursor: pointer;
          transition: all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
          box-shadow: 0 8px 20px 0 rgba(232, 77, 61, 0.3);
          display: flex;
          align-items: center;
          gap: 10px;
        }

        [data-theme='dark'] .btn-primary {
          box-shadow: 0 8px 20px 0 rgba(255, 107, 91, 0.25);
        }

        .btn-primary:hover {
          transform: translateY(-3px) scale(1.03);
          box-shadow: 0 12px 25px rgba(232, 77, 61, 0.45);
        }
        
        .btn-primary:active {
          transform: translateY(1px) scale(0.98);
        }

        .pulse-dot {
          height: 12px;
          width: 12px;
          background-color: var(--green);
          border-radius: 50%;
          display: inline-block;
          box-shadow: 0 0 0 0 rgba(45, 158, 106, 0.7);
          animation: pulse 2s infinite cubic-bezier(0.66, 0, 0, 1);
        }

        @keyframes pulse {
          to { box-shadow: 0 0 0 12px rgba(45, 158, 106, 0); }
        }

        /* Highly Animated Notification Toasts */
        .toast-container {
          position: fixed;
          bottom: 24px;
          right: 24px;
          display: flex;
          flex-direction: column;
          gap: 12px;
          z-index: 9999;
          pointer-events: none;
        }

        .toast-item {
          background: var(--surface);
          color: var(--text);
          padding: 16px 24px;
          border-radius: 16px;
          box-shadow: 0 15px 40px -5px rgba(0,0,0,0.25);
          border-left: 6px solid var(--accent);
          animation: slideUpFade 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
          display: flex;
          align-items: center;
          gap: 16px;
          pointer-events: auto;
          min-width: 320px;
          max-width: 420px;
        }
        
        .toast-success {
          border-left-color: var(--green);
        }

        @keyframes slideUpFade {
          0% { transform: translateY(60px) scale(0.9); opacity: 0; }
          100% { transform: translateY(0) scale(1); opacity: 1; }
        }

        .comment-item {
          animation: fadeIn 0.6s cubic-bezier(0.16, 1, 0.3, 1);
        }

        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }

        /* Responsive */
        @media (max-width: 768px) {
          .glass-header { padding: 12px 16px; }
          .main-content { padding: 24px 16px !important; }
          .card-premium { padding: 20px; }
          .toast-container { right: 16px; left: 16px; bottom: 16px; }
          .toast-item { min-width: auto; width: 100%; }
          .comment-meta { flex-direction: column; align-items: flex-start !important; gap: 4px !important; }
          .comment-time { margin-left: 0 !important; }
          .btn-primary { width: 100%; justify-content: center; }
        }
      `}} />

      {/* Modern Glassmorphic Header */}
      <header className="glass-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{
            background: 'var(--accent)',
            color: '#fff',
            width: '42px',
            height: '42px',
            borderRadius: '12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 800,
            fontSize: '1.4rem',
            boxShadow: '0 4px 12px rgba(232, 77, 61, 0.3)'
          }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
          </div>
          <h1 style={{ margin: 0, fontSize: '1.6rem', fontWeight: 800, letterSpacing: '-0.5px' }}>
            Realtime<span style={{ color: 'var(--text3)', fontWeight: 400 }}>Comments</span>
          </h1>
        </div>
        
        <button className="toggle-btn" onClick={() => setDarkMode(!darkMode)} aria-label="Toggle Dark Mode">
          {darkMode ? (
            <><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg> Light Mode</>
          ) : (
            <><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg> Dark Mode</>
          )}
        </button>
      </header>

      {/* Main Comment Area */}
      <main className="main-content" style={{ maxWidth: '900px', margin: '0 auto', padding: '40px 24px' }}>
        
        {/* Status Hub */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px', flexWrap: 'wrap', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <h2 style={{ fontSize: '2rem', fontWeight: 800, margin: 0, letterSpacing: '-0.5px' }}>Discussion Hub</h2>
            <span style={{ 
              background: 'var(--bg2)', 
              color: 'var(--text2)', 
              padding: '4px 14px', 
              borderRadius: '20px', 
              fontSize: '0.95rem', 
              fontWeight: 700,
              border: '1px solid var(--border)'
            }}>
              {comments.length}
            </span>
          </div>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', background: 'var(--green-bg)', padding: '8px 18px', borderRadius: '30px', border: `1px solid ${darkMode ? '#133522' : '#bce6d0'}`, boxShadow: '0 4px 10px rgba(45, 158, 106, 0.1)' }}>
              <span className="pulse-dot"></span>
              <span style={{ color: 'var(--green)', fontWeight: 700, fontSize: '0.95rem' }}>{onlineCount} Users Online</span>
            </div>
          </div>
        </div>

        {/* Premium Compose Input */}
        <div className="card-premium">
          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', fontSize: '0.95rem', fontWeight: 700, color: 'var(--text2)', marginBottom: '8px' }}>
              Commenting As
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ 
                background: getAvatarColor(username || 'Anonymous'), 
                width: '46px', 
                height: '46px', 
                borderRadius: '50%', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center', 
                color: '#fff', 
                fontWeight: 800,
                fontSize: '1.2rem',
                boxShadow: '0 4px 10px rgba(0,0,0,0.15)',
                flexShrink: 0,
                transition: 'background 0.5s ease'
              }}>
                {(username || 'A').charAt(0).toUpperCase()}
              </div>
              <input 
                type="text" 
                className="input-text" 
                placeholder="Enter your name..." 
                value={username}
                onChange={handleNameChange}
                maxLength={30}
              />
            </div>
          </div>
          
          <div style={{ display: 'flex', gap: '16px', alignItems: 'flex-start' }}>
            <div style={{ flex: 1, width: '100%' }}>
              <textarea
                ref={inputRef}
                className="input-textarea"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Share your breakthrough thoughts with the team..."
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    submitComment();
                  }
                }}
              />
              
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '16px', flexWrap: 'wrap', gap: '16px' }}>
                <div style={{ display: 'flex', gap: '16px', color: 'var(--text3)', fontSize: '0.85rem' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <kbd style={{ background: 'var(--bg3)', padding: '4px 8px', borderRadius: '6px', fontFamily: 'JetBrains Mono, monospace', fontWeight: 600, color: 'var(--text2)' }}>Enter</kbd> to send
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <kbd style={{ background: 'var(--bg3)', padding: '4px 8px', borderRadius: '6px', fontFamily: 'JetBrains Mono, monospace', fontWeight: 600, color: 'var(--text2)' }}>Shift + Enter</kbd> new line
                  </span>
                </div>
                
                <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                  <span style={{ fontSize: '0.9rem', fontWeight: 700, color: inputValue.length > 400 ? 'var(--accent)' : 'var(--text3)' }}>
                    {inputValue.length} <span style={{ opacity: 0.6 }}>/ 500</span>
                  </span>
                  <button className="btn-primary" onClick={submitComment}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>
                    Post Comment
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Real-time Feeds */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {comments.map((c) => {
            const author = c.username || c.author || 'Anonymous';
            const isYou = author === username;
            const commentColor = getAvatarColor(author);
            
            return (
              <div key={c.id} className="card-premium comment-item" style={{ 
                padding: '28px', 
                marginBottom: 0,
                border: isYou ? '2px solid var(--accent)' : '1px solid var(--border)',
                background: isYou ? 'var(--accent-bg)' : 'var(--surface)'
              }}>
                <div style={{ display: 'flex', gap: '20px' }}>
                  <div style={{ 
                    background: commentColor, 
                    width: '56px', 
                    height: '56px', 
                    borderRadius: '50%', 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'center', 
                    color: '#fff', 
                    fontWeight: 800, 
                    fontSize: '1.4rem',
                    flexShrink: 0,
                    boxShadow: '0 6px 16px rgba(0,0,0,0.15)'
                  }}>
                    {author.charAt(0).toUpperCase()}
                  </div>
                  
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="comment-meta" style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '12px' }}>
                      <span style={{ fontWeight: 800, fontSize: '1.15rem', color: 'var(--text)', letterSpacing: '-0.3px' }}>
                        {author}
                      </span>
                      {isYou && (
                        <span style={{ 
                          background: 'var(--accent)', 
                          color: '#fff', 
                          fontSize: '0.75rem', 
                          padding: '4px 10px', 
                          borderRadius: '12px', 
                          fontWeight: 800,
                          letterSpacing: '0.5px',
                          boxShadow: '0 2px 8px rgba(232, 77, 61, 0.4)'
                        }}>
                          YOU
                        </span>
                      )}
                      <span className="comment-time" style={{ marginLeft: 'auto', fontSize: '0.9rem', color: 'var(--text3)', fontWeight: 600 }}>
                        {new Date(c.timestamp || c.createdAt || Date.now()).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})} 
                        &nbsp;<span style={{opacity: 0.5}}>·</span>&nbsp; 
                        {new Date(c.timestamp || c.createdAt || Date.now()).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                      </span>
                    </div>
                    
                    <div style={{ 
                      fontSize: '1.1rem', 
                      lineHeight: 1.65, 
                      color: 'var(--text)', 
                      whiteSpace: 'pre-wrap', 
                      wordBreak: 'break-word',
                      marginBottom: '20px'
                    }}>
                      {c.text}
                    </div>
                    
                    <div style={{ display: 'flex', gap: '16px' }}>
                      <button 
                        onClick={() => toggleLike(c.id)}
                        style={{ 
                          display: 'flex', 
                          alignItems: 'center', 
                          gap: '8px', 
                          background: likedComments.has(c.id) ? 'var(--accent-bg)' : 'var(--bg2)', 
                          border: 'none', 
                          color: likedComments.has(c.id) ? 'var(--accent)' : 'var(--text2)', 
                          cursor: 'pointer',
                          fontWeight: 700,
                          fontSize: '0.95rem',
                          padding: '8px 16px',
                          borderRadius: '12px',
                          transition: 'all 0.2s cubic-bezier(0.34, 1.56, 0.64, 1)',
                        }}
                      >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill={likedComments.has(c.id) ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                        </svg>
                        {likedComments.has(c.id) ? 'Liked' : 'Like'}
                      </button>
                      
                      <button 
                        onClick={() => inputRef.current?.focus()}
                        style={{ 
                          display: 'flex', 
                          alignItems: 'center', 
                          gap: '8px', 
                          background: 'var(--bg2)', 
                          border: 'none', 
                          color: 'var(--text2)', 
                          cursor: 'pointer',
                          fontWeight: 700,
                          fontSize: '0.95rem',
                          padding: '8px 16px',
                          borderRadius: '12px',
                          transition: 'all 0.2s cubic-bezier(0.34, 1.56, 0.64, 1)',
                        }}
                      >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                        </svg>
                        Reply
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
          
          {comments.length === 0 && (
            <div style={{ textAlign: 'center', padding: '80px 20px', color: 'var(--text3)', border: '2px dashed var(--border)', borderRadius: 'var(--radius-xl)', background: 'var(--surface)' }}>
              <div style={{ display: 'inline-flex', background: 'var(--bg2)', padding: '20px', borderRadius: '50%', marginBottom: '20px' }}>
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--text2)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                </svg>
              </div>
              <h3 style={{ fontSize: '1.4rem', fontWeight: 800, marginBottom: '8px', color: 'var(--text)' }}>No discussions yet</h3>
              <p style={{ fontSize: '1.05rem', color: 'var(--text2)', maxWidth: '400px', margin: '0 auto' }}>Be the very first one to kickstart this amazing discussion thread by posting a comment above!</p>
            </div>
          )}
        </div>
      </main>

      {/* Floating Notifications Hub */}
      <div className="toast-container">
        {notifications.map(n => (
          <div key={n.id} className={`toast-item ${n.type === 'success' ? 'toast-success' : ''}`}>
            {n.type === 'success' ? (
              <div style={{ background: 'var(--green-bg)', color: 'var(--green)', borderRadius: '50%', padding: '8px', display: 'flex', flexShrink: 0 }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
              </div>
            ) : (
              <div style={{ background: 'var(--accent-bg)', color: 'var(--accent)', borderRadius: '50%', padding: '8px', display: 'flex', flexShrink: 0 }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>
              </div>
            )}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div dangerouslySetInnerHTML={{ __html: n.htmlMsg }} style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text)' }} />
              <div style={{ fontSize: '0.85rem', color: 'var(--text3)', marginTop: '4px', fontWeight: 600 }}>{n.time}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}