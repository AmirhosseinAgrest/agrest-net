// src/components/Sidebar.jsx
import React, { useState } from 'react';
import useBrowserStore from '../stores/browserStore';

function Sidebar() {
  const [expanded, setExpanded] = useState(false);
  const {
    bookmarks,
    globalHistory,
    navigate,
    activeTabId,
    removeBookmark
  } = useBrowserStore();

  const [activeSection, setActiveSection] = useState('bookmarks');

  const quickLinks = [
    { icon: '🏠', name: 'Home', url: 'home.agrest' },
    { icon: '🔍', name: 'Search', url: 'search.agrest' },
    { icon: '📝', name: 'Register Domain', url: 'register.agrest' },
    { icon: '📰', name: 'News', url: 'news.agrest' },
    { icon: '📚', name: 'Documentation', url: 'docs.agrest' },
  ];

  return (
    <div className={`sidebar ${expanded ? 'expanded' : ''}`}>
      <button
        className="sidebar-toggle"
        onClick={() => setExpanded(!expanded)}
      >
        {expanded ? '◀' : '▶'}
      </button>

      {expanded && (
        <div className="sidebar-content">
          <div className="sidebar-section">
            <h3>Quick Access</h3>
            <div className="quick-links">
              {quickLinks.map((link, i) => (
                <button
                  key={i}
                  className="quick-link"
                  onClick={() => navigate(activeTabId, link.url)}
                >
                  <span className="link-icon">{link.icon}</span>
                  <span className="link-name">{link.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="sidebar-tabs">
            <button
              className={activeSection === 'bookmarks' ? 'active' : ''}
              onClick={() => setActiveSection('bookmarks')}
            >
              ★ Bookmarks
            </button>

            <button
              className={activeSection === 'history' ? 'active' : ''}
              onClick={() => setActiveSection('history')}
            >
              🕐 History
            </button>
          </div>

          {/* Bookmarks */}
          {activeSection === 'bookmarks' && (
            <div className="sidebar-section">
              {bookmarks.length === 0 ? (
                <p className="empty-message">No bookmarks available</p>
              ) : (
                <div className="bookmark-list">
                  {bookmarks.map(bookmark => (
                    <div key={bookmark.id} className="bookmark-item">
                      <button
                        className="bookmark-link"
                        onClick={() => navigate(activeTabId, bookmark.url)}
                      >
                        <span>🌐</span>
                        <span>{bookmark.title || bookmark.url}</span>
                      </button>
                      <button
                        className="bookmark-remove"
                        onClick={() => removeBookmark(bookmark.id)}
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeSection === 'history' && (
            <div className="sidebar-section">
              {globalHistory.length === 0 ? (
                <p className="empty-message">History is empty</p>
              ) : (
                <div className="history-list">
                  {globalHistory.slice(0, 20).map((item, i) => (
                    <button
                      key={i}
                      className="history-item"
                      onClick={() => navigate(activeTabId, item.url)}
                    >
                      <span className="history-icon">🕐</span>
                      <div className="history-info">
                        <span className="history-url">{item.url}</span>
                        <span className="history-time">
                          {new Date(item.timestamp).toLocaleTimeString('fa-IR')}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default Sidebar;