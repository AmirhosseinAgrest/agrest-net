// agrest-browser/src/components/WebView.jsx
import React, { useEffect, useState, useRef } from 'react';
import useBrowserStore from '../stores/browserStore';
import cache from '../services/cache';
import security from '../services/security';
import '../styles/webview.css';

function WebView({ tab }) {
    const { updateTab, navigate, activeTabId } = useBrowserStore();
    const [content, setContent] = useState('');
    const iframeRef = useRef(null);

    useEffect(() => {
        if (tab.url) {
            loadPage(tab.url);
        }
    }, [tab.url, tab.id]);

    const loadPage = async (url) => {
        updateTab(tab.id, { loading: true, error: null });
        
        if (!security.checkRateLimit('page_load', 60, 60000)) {
            const errorHTML = createErrorPage(429, 'Too many requests');
            setContent(errorHTML);
            updateTab(tab.id, { loading: false, error: 'Rate limited' });
            return;
        }

        const cached = cache.get(url);
        if (cached) {
            console.log('📦 Loading from cache:', url);
            setContent(cached.html);
            updateTab(tab.id, { 
                loading: false, 
                title: cached.title || url,
                content: cached.html
            });
            return;
        }
        
        try {
            const result = await window.agrest.fetch({ 
                domain: url.replace(/^agrest:\/\//, ''),
                path: '/' 
            });
            
            if (result.success && result.data) {
                const { content, assets, meta, status } = result.data;
                
                if (status === 200) {
                    const fullHTML = buildSecureHTML(content, assets, url);
                    setContent(fullHTML);
                    
                    cache.set(url, '/', {
                        html: fullHTML,
                        title: meta?.title || url
                    });
                    
                    updateTab(tab.id, { 
                        loading: false, 
                        title: meta?.title || url,
                        content: fullHTML,
                        error: null
                    });
                } else {
                    setContent(result.data.content || createErrorPage(status, 'Page not found'));
                    updateTab(tab.id, { loading: false, title: 'Error', error: 'Page not found' });
                }
            } else {
                throw new Error(result.error || 'Failed to load page');
            }
        } catch (error) {
            console.error('Load error:', error);
            const errorHTML = createErrorPage(500, error.message);
            setContent(errorHTML);
            updateTab(tab.id, { loading: false, title: 'Error', error: error.message });
        }
    };

    const buildSecureHTML = (htmlContent, assets, baseUrl) => {
        let css = '';
        if (assets) {
            assets.filter(a => a.type === 'css').forEach(a => {
                css += a.content + '\n';
            });
        }

        let js = '';
        const settings = JSON.parse(localStorage.getItem('agrest_settings') || '{}');
        if (settings.enableJS !== false && assets) {
            assets.filter(a => a.type === 'js').forEach(a => {
                js += a.content + '\n';
            });
        }
        
        return security.createSandboxedHTML(htmlContent, css, js);
    };

    const createErrorPage = (code, message) => {
        return `
            <!DOCTYPE html>
            <html lang="fa" dir="rtl">
            <head>
                <meta charset="UTF-8">
                <style>
                    * { margin: 0; padding: 0; box-sizing: border-box; }
                    body {
                        font-family: 'Segoe UI', sans-serif;
                        background: linear-gradient(135deg, #1a1a2e, #16213e);
                        min-height: 100vh;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        color: #fff;
                    }
                    .error-box {
                        text-align: center;
                        padding: 50px;
                        background: rgba(255,255,255,0.05);
                        border-radius: 20px;
                        border: 1px solid rgba(255,255,255,0.1);
                    }
                    .error-code {
                        font-size: 80px;
                        font-weight: bold;
                        background: linear-gradient(45deg, #ff6b6b, #ee5a5a);
                        -webkit-background-clip: text;
                        -webkit-text-fill-color: transparent;
                    }
                    .error-msg { color: #aaa; margin-top: 15px; }
                </style>
            </head>
            <body>
                <div class="error-box">
                    <div class="error-code">${code}</div>
                    <p class="error-msg">${message}</p>
                </div>
            </body>
            </html>
        `;
    };

    useEffect(() => {
        const handleMessage = (event) => {
            if (event.data?.type === 'navigate') {
                const url = security.sanitizeURL(event.data.url);
                if (security.isValidAgrestURL(url)) {
                    navigate(activeTabId, url);
                }
            }
        };
        
        window.addEventListener('message', handleMessage);
        return () => window.removeEventListener('message', handleMessage);
    }, [activeTabId, navigate]);

    return (
        <div className="webview">
            {tab.loading && (
                <div className="webview-loading">
                    <div className="loading-spinner"></div>
                    <span>Loading...</span>
                </div>
            )}
            <iframe
                ref={iframeRef}
                srcDoc={content}
                sandbox="allow-scripts allow-same-origin allow-forms"
                title={tab.title || 'Agrest Page'}
                className="webview-frame"
            />
        </div>
    );
}

export default WebView;