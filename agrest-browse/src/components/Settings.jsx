// agrest-browser/src/components/Settings.jsx
import React, { useState, useEffect } from 'react';
import cache from '../services/cache';

function Settings({ onClose }) {
    const [cacheStats, setCacheStats] = useState({ entries: 0, hits: 0, sizeKB: 0 });
    const [services, setServices] = useState({ dns: false, gateway: false, registry: false });
    const [settings, setSettings] = useState({
        enableCache: true,
        enableJS: true,
        homePage: 'home.agrest'
    });

    useEffect(() => {
        setCacheStats(cache.stats());

        checkServicesStatus();

        const saved = localStorage.getItem('agrest_settings');
        if (saved) {
            setSettings(JSON.parse(saved));
        }
    }, []);

    const checkServicesStatus = async () => {
        try {
            const status = await window.agrest.checkServices();
            setServices(status);
        } catch (e) {
            console.error('Failed to check services:', e);
        }
    };

    const handleClearCache = () => {
        cache.clear();
        setCacheStats(cache.stats());
    };

    const handleSaveSettings = () => {
        localStorage.setItem('agrest_settings', JSON.stringify(settings));
        onClose();
    };

    return (
        <div className="settings-overlay">
            <div className="settings-modal">
                <div className="settings-header">
                    <h2>⚙️ Settings</h2>
                    <button className="close-btn" onClick={onClose}>✕</button>
                </div>

                <div className="settings-content">

                    {/* Services Status */}
                    <section className="settings-section">
                        <h3>📡 Service Status</h3>

                        <div className="services-grid">
                            <div className={`service-item ${services.dns ? 'online' : 'offline'}`}>
                                <span className="dot"></span>
                                <span>DNS Server</span>
                                <span className="status">{services.dns ? 'Online' : 'Offline'}</span>
                            </div>

                            <div className={`service-item ${services.gateway ? 'online' : 'offline'}`}>
                                <span className="dot"></span>
                                <span>Gateway</span>
                                <span className="status">{services.gateway ? 'Online' : 'Offline'}</span>
                            </div>

                            <div className={`service-item ${services.registry ? 'online' : 'offline'}`}>
                                <span className="dot"></span>
                                <span>Registry</span>
                                <span className="status">{services.registry ? 'Online' : 'Offline'}</span>
                            </div>
                        </div>

                        <button className="btn-refresh" onClick={checkServicesStatus}>
                            🔄 Refresh Status
                        </button>
                    </section>

                    {/* Cache */}
                    <section className="settings-section">
                        <h3>💾 Cache</h3>

                        <div className="cache-stats">
                            <div className="stat">
                                <span className="value">{cacheStats.entries}</span>
                                <span className="label">Pages</span>
                            </div>

                            <div className="stat">
                                <span className="value">{cacheStats.hits}</span>
                                <span className="label">Hits</span>
                            </div>

                            <div className="stat">
                                <span className="value">{cacheStats.sizeKB} KB</span>
                                <span className="label">Size</span>
                            </div>
                        </div>

                        <div className="setting-row">
                            <label>
                                <input
                                    type="checkbox"
                                    checked={settings.enableCache}
                                    onChange={e => setSettings({ ...settings, enableCache: e.target.checked })}
                                />
                                Enable Cache
                            </label>
                        </div>

                        <button className="btn-danger" onClick={handleClearCache}>
                            🗑️ Clear Cache
                        </button>
                    </section>

                    {/* General Settings */}
                    <section className="settings-section">
                        <h3>🔧 General Settings</h3>

                        <div className="setting-row">
                            <label>Home Page:</label>
                            <input
                                type="text"
                                value={settings.homePage}
                                onChange={e => setSettings({ ...settings, homePage: e.target.value })}
                                placeholder="home.agrest"
                            />
                        </div>

                        <div className="setting-row">
                            <label>
                                <input
                                    type="checkbox"
                                    checked={settings.enableJS}
                                    onChange={e => setSettings({ ...settings, enableJS: e.target.checked })}
                                />
                                Enable JavaScript
                            </label>
                        </div>
                    </section>

                    {/* About */}
                    <section className="settings-section about">
                        <h3>ℹ️ About</h3>

                        <div className="about-content">
                            <p><strong>🌐 Agrest Browser</strong></p>
                            <p>Version 1.0.0</p>
                            <p>Designed by <strong>Amirhossein Agrest</strong></p>
                        </div>
                    </section>

                </div>

                <div className="settings-footer">
                    <button className="btn-secondary" onClick={onClose}>Cancel</button>
                    <button className="btn-primary" onClick={handleSaveSettings}>Save Settings</button>
                </div>
            </div>

            <style>{`
                .settings-overlay {
                    position: fixed;
                    inset: 0;
                    background: rgba(0,0,0,0.8);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    z-index: 9999;
                }
                .settings-modal {
                    background: #12121a;
                    border-radius: 16px;
                    width: 90%;
                    max-width: 500px;
                    max-height: 80vh;
                    display: flex;
                    flex-direction: column;
                    border: 1px solid rgba(255,255,255,0.1);
                }
                .settings-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: 20px;
                    border-bottom: 1px solid rgba(255,255,255,0.1);
                }
                .settings-header h2 { margin: 0; font-size: 20px; }
                .close-btn {
                    background: none;
                    border: none;
                    color: #888;
                    font-size: 20px;
                    cursor: pointer;
                }
                .close-btn:hover { color: #fff; }
                .settings-content {
                    flex: 1;
                    overflow-y: auto;
                    padding: 20px;
                }
                .settings-section {
                    margin-bottom: 25px;
                    padding-bottom: 20px;
                    border-bottom: 1px solid rgba(255,255,255,0.05);
                }
                .settings-section:last-child { border-bottom: none; }
                .settings-section h3 {
                    font-size: 15px;
                    color: #888;
                    margin-bottom: 15px;
                }
                .services-grid {
                    display: flex;
                    flex-direction: column;
                    gap: 10px;
                    margin-bottom: 15px;
                }
                .service-item {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    padding: 10px 15px;
                    background: rgba(255,255,255,0.03);
                    border-radius: 8px;
                }
                .service-item .dot {
                    width: 10px;
                    height: 10px;
                    border-radius: 50%;
                }
                .service-item.online .dot { background: #4ade80; box-shadow: 0 0 10px #4ade80; }
                .service-item.offline .dot { background: #f87171; }
                .service-item .status { margin-right: auto; color: #888; font-size: 13px; }
                .cache-stats {
                    display: flex;
                    gap: 20px;
                    margin-bottom: 15px;
                }
                .cache-stats .stat {
                    text-align: center;
                    padding: 15px 20px;
                    background: rgba(255,255,255,0.03);
                    border-radius: 8px;
                    flex: 1;
                }
                .cache-stats .value {
                    display: block;
                    font-size: 24px;
                    font-weight: bold;
                    color: #00d4ff;
                }
                .cache-stats .label {
                    font-size: 12px;
                    color: #888;
                }
                .setting-row {
                    margin-bottom: 15px;
                }
                .setting-row label {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    cursor: pointer;
                }
                .setting-row input[type="text"] {
                    flex: 1;
                    padding: 10px;
                    background: rgba(255,255,255,0.05);
                    border: 1px solid rgba(255,255,255,0.1);
                    border-radius: 8px;
                    color: #fff;
                    margin-right: 10px;
                }
                .setting-row input[type="checkbox"] {
                    width: 18px;
                    height: 18px;
                    accent-color: #00d4ff;
                }
                .btn-refresh, .btn-danger {
                    padding: 10px 20px;
                    border: none;
                    border-radius: 8px;
                    cursor: pointer;
                    font-size: 14px;
                    transition: all 0.3s;
                }
                .btn-refresh {
                    background: rgba(0,212,255,0.1);
                    color: #00d4ff;
                }
                .btn-danger {
                    background: rgba(248,113,113,0.1);
                    color: #f87171;
                }
                .about-content {
                    text-align: center;
                    color: #888;
                }
                .about-content p { margin: 5px 0; }
                .settings-footer {
                    display: flex;
                    gap: 15px;
                    padding: 20px;
                    border-top: 1px solid rgba(255,255,255,0.1);
                }
                .settings-footer button {
                    flex: 1;
                    padding: 12px;
                    border-radius: 8px;
                    font-size: 15px;
                    cursor: pointer;
                    transition: all 0.3s;
                }
                .btn-secondary {
                    background: rgba(255,255,255,0.05);
                    border: 1px solid rgba(255,255,255,0.1);
                    color: #fff;
                }
                .btn-primary {
                    background: linear-gradient(45deg, #00d4ff, #7b2cbf);
                    border: none;
                    color: #fff;
                }
            `}</style>
        </div>
    );
}

export default Settings;