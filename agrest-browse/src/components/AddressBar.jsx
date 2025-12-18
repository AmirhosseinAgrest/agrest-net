// src/components/AddressBar.jsx
import React, { useState, useEffect } from 'react';
import useBrowserStore from '../stores/browserStore';

function AddressBar() {
  const {
    activeTabId,
    navigate,
    goBack,
    goForward,
    canGoBack,
    canGoForward,
    getActiveTab,
    addBookmark,
    removeBookmark,
    isBookmarked,
    bookmarks
  } = useBrowserStore();

  const [inputValue, setInputValue] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const activeTab = getActiveTab();
  const isCurrentBookmarked = activeTab ? isBookmarked(activeTab.url) : false;

  useEffect(() => {
    if (activeTab) {
      setInputValue(activeTab.url);
    }
  }, [activeTab?.url]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!inputValue.trim()) return;

    let url = inputValue.trim().toLowerCase();

    if (!url.includes('.')) {
      url = url + '.agrest';
    }

    url = url.replace(/^agrest:\/\//, '');

    navigate(activeTabId, url);
    setShowSuggestions(false);
  };

  const handleInputChange = async (e) => {
    const value = e.target.value;
    setInputValue(value);

    if (value.length > 1) {
      try {
        const result = await window.agrest.search(value);
        if (result.success && result.results) {
          setSuggestions(result.results.slice(0, 5));
          setShowSuggestions(true);
        }
      } catch (err) {
        setSuggestions([]);
      }
    } else {
      setSuggestions([]);
      setShowSuggestions(false);
    }
  };

  const handleSuggestionClick = (domain) => {
    setInputValue(domain);
    navigate(activeTabId, domain);
    setShowSuggestions(false);
  };

  const handleRefresh = () => {
    if (activeTab) {
      navigate(activeTabId, activeTab.url);
    }
  };

  const handleBookmark = () => {
    if (!activeTab) return;

    if (isCurrentBookmarked) {
      const bookmark = bookmarks.find(b => b.url === activeTab.url);
      if (bookmark) removeBookmark(bookmark.id);
    } else {
      addBookmark(activeTab.url, activeTab.title);
    }
  };

  const handleHome = () => {
    navigate(activeTabId, 'home.agrest');
  };

  return (
    <div className="address-bar">
      <div className="nav-buttons">
        <button
          className="nav-btn"
          onClick={() => goBack(activeTabId)}
          disabled={!canGoBack(activeTabId)}
          title="Back"
        >
          ←
        </button>

        <button
          className="nav-btn"
          onClick={() => goForward(activeTabId)}
          disabled={!canGoForward(activeTabId)}
          title="Forward"
        >
          →
        </button>

        <button
          className="nav-btn"
          onClick={handleRefresh}
          title="Reload"
        >
          ⟳
        </button>

        <button
          className="nav-btn"
          onClick={handleHome}
          title="Home"
        >
          🏠
        </button>
      </div>

      <form onSubmit={handleSubmit} className="address-form">
        <div className="address-input-wrapper">
          <span className="protocol-badge">agrest://</span>

          <input
            type="text"
            value={inputValue}
            onChange={handleInputChange}
            onFocus={() => inputValue.length > 1 && setShowSuggestions(true)}
            onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
            placeholder="Enter a site address..."
            className="address-input"
          />

          {showSuggestions && suggestions.length > 0 && (
            <div className="suggestions">
              {suggestions.map((s, i) => (
                <div
                  key={i}
                  className="suggestion-item"
                  onClick={() => handleSuggestionClick(s.domain)}
                >
                  <span className="suggestion-icon">🌐</span>
                  <div className="suggestion-info">
                    <span className="suggestion-domain">{s.domain}</span>
                    <span className="suggestion-title">{s.title}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <button type="submit" className="go-btn">Go</button>
      </form>

      <div className="action-buttons">
        <button
          className={`action-btn ${isCurrentBookmarked ? 'active' : ''}`}
          onClick={handleBookmark}
          title="Bookmark"
        >
          {isCurrentBookmarked ? '★' : '☆'}
        </button>
      </div>
    </div>
  );
}

export default AddressBar;