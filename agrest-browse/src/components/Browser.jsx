// agrest-browser/src/components/Browser.jsx
import React, { useEffect, useState } from 'react';
import useBrowserStore from '../stores/browserStore';
import TabBar from './TabBar';
import AddressBar from './AddressBar';
import WebView from './WebView';
import Sidebar from './Sidebar';
import Settings from './Settings';
import '../styles/browser.css';

function Browser() {
    const [showSettings, setShowSettings] = useState(false);
    const {
        tabs,
        activeTabId,
        init,
        addTab,
        closeTab,
        goBack,
        goForward,
        navigate,
        getActiveTab
    } = useBrowserStore();

    useEffect(() => {
        init();

        window.agrest.on('new-tab', () => addTab());
        window.agrest.on('close-tab', () => closeTab(activeTabId));
        window.agrest.on('go-home', () => {
            const settings = JSON.parse(localStorage.getItem('agrest_settings') || '{}');
            navigate(activeTabId, settings.homePage || 'home.agrest');
        });
        window.agrest.on('go-back', () => goBack(activeTabId));
        window.agrest.on('go-forward', () => goForward(activeTabId));
        window.agrest.on('reload-page', () => {
            const tab = getActiveTab();
            if (tab) navigate(activeTabId, tab.url);
        });
        window.agrest.on('show-settings', () => setShowSettings(true));

    }, [activeTabId]);

    const activeTab = getActiveTab();

    return (
        <div className="browser">
            <div className="title-bar">
                <div className="title-bar-drag">
                    <span className="title-bar-logo">🌐 Agrest</span>
                </div>
                <div className="window-controls">
                    <button className="window-btn settings" onClick={() => setShowSettings(true)}>
                        <span>⚙️</span>
                    </button>
                    <button className="window-btn minimize" onClick={() => window.agrest.minimize()}>
                        <span>─</span>
                    </button>
                    <button className="window-btn maximize" onClick={() => window.agrest.maximize()}>
                        <span>□</span>
                    </button>
                    <button className="window-btn close" onClick={() => window.agrest.close()}>
                        <span>✕</span>
                    </button>
                </div>
            </div>

            <TabBar />
            <AddressBar />

            <div className="browser-content">
                <Sidebar />
                <div className="webview-container">
                    {activeTab && <WebView key={activeTab.id} tab={activeTab} />}
                </div>
            </div>

            <div className="status-bar">
                <span className="status-text">
                    {activeTab?.loading ? '⏳ Loading...' : '✅ Ready'}
                </span>
                <span className="status-url">{activeTab?.url || ''}</span>
            </div>

            {showSettings && <Settings onClose={() => setShowSettings(false)} />}
        </div>
    );
}

export default Browser;