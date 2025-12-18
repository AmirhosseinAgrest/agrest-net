// src/components/TabBar.jsx
import React from 'react';
import useBrowserStore from '../stores/browserStore';
import '../styles/tabs.css';

function TabBar() {
  const { tabs, activeTabId, setActiveTab, closeTab, addTab } = useBrowserStore();

  return (
    <div className="tab-bar">
      <div className="tabs-container">
        {tabs.map(tab => (
          <div
            key={tab.id}
            className={`tab ${tab.id === activeTabId ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            <span className="tab-icon">
              {tab.loading ? '⏳' : '🌐'}
            </span>
            <span className="tab-title" title={tab.title}>
              {tab.title || tab.url || 'New Tab'}
            </span>
            <button 
              className="tab-close"
              onClick={(e) => {
                e.stopPropagation();
                closeTab(tab.id);
              }}
            >
              ✕
            </button>
          </div>
        ))}
      </div>
      <button className="new-tab-btn" onClick={() => addTab()}>
        <span>+</span>
      </button>
    </div>
  );
}

export default TabBar;