// src/App.jsx
import React, { useEffect, useState } from 'react';
import Browser from './components/Browser';
import './styles/browser.css';

function App() {
  const [servicesReady, setServicesReady] = useState(false);
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    checkServices();
  }, []);

  const checkServices = async () => {
    setChecking(true);
    try {
      const status = await window.agrest.checkServices();
      if (status.dns && status.gateway) {
        setServicesReady(true);
        setError(null);
      } else {
        setError({
          dns: !status.dns,
          gateway: !status.gateway
        });
      }
    } catch (err) {
      setError({ dns: true, gateway: true });
    }
    setChecking(false);
  };

  if (checking) {
    return (
      <div className="startup-screen">
        <div className="startup-content">
          <div className="startup-logo">🌐 Agrest</div>
          <div className="startup-text">Checking services...</div>
          <div className="startup-spinner"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="startup-screen error">
        <div className="startup-content">
          <div className="startup-logo">🌐 Agrest</div>

          <div className="startup-error">
            <h2>Error Connecting to Services</h2>

            <div className="service-status">
              <div className={`service ${error.dns ? 'offline' : 'online'}`}>
                <span className="dot"></span>
                DNS Server: {error.dns ? 'Offline' : 'Online'}
              </div>

              <div className={`service ${error.gateway ? 'offline' : 'online'}`}>
                <span className="dot"></span>
                Gateway Server: {error.gateway ? 'Offline' : 'Online'}
              </div>
            </div>

            <p>Please make sure the DNS and Gateway servers are running.</p>

            <button onClick={checkServices} className="retry-btn">
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return <Browser />;
}

export default App;