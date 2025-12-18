// agrest-browser/src/services/agrestProtocol.js
const GATEWAY_URL = 'http://127.0.0.1:5381';
const DNS_URL = 'http://127.0.0.1:5380';
const REGISTRY_URL = 'http://127.0.0.1:5382';

const TIMEOUT = 10000;

const fetchWithTimeout = async (url, options = {}, timeout = TIMEOUT) => {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), timeout);
    
    try {
        const response = await fetch(url, {
            ...options,
            signal: controller.signal
        });
        clearTimeout(id);
        return response;
    } catch (error) {
        clearTimeout(id);
        throw error;
    }
};

const AgrestProtocol = {
    async resolve(domain) {
        try {
            const response = await fetchWithTimeout(`${DNS_URL}/api/lookup/${domain}`);
            return await response.json();
        } catch (error) {
            console.error('DNS resolve error:', error);
            return { success: false, error: error.message };
        }
    },

    async fetchPage(domain, path = '/') {
        try {
            const response = await fetchWithTimeout(`${GATEWAY_URL}/api/page`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    version: '1.0',
                    type: 'PAGE_REQUEST',
                    domain,
                    path,
                    method: 'GET',
                    headers: { 'User-Agent': 'Agrest Browser/1.0' },
                    timestamp: Date.now()
                })
            });
            return await response.json();
        } catch (error) {
            console.error('Gateway fetch error:', error);
            return { success: false, error: error.message };
        }
    },

    async checkDomain(domain) {
        try {
            const response = await fetchWithTimeout(`${REGISTRY_URL}/api/domains/check/${domain}`);
            return await response.json();
        } catch (error) {
            return { available: false, error: error.message };
        }
    },

    async registerDomain(data) {
        try {
            const response = await fetchWithTimeout(`${REGISTRY_URL}/api/domains/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
            return await response.json();
        } catch (error) {
            return { success: false, error: error.message };
        }
    },

    async uploadFiles(domain, files) {
        try {
            const response = await fetchWithTimeout(`${REGISTRY_URL}/api/upload/inline`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ domain, files })
            }, 30000);
            return await response.json();
        } catch (error) {
            return { success: false, error: error.message };
        }
    },

    async search(query) {
        try {
            const response = await fetchWithTimeout(`${REGISTRY_URL}/api/domains/search?q=${encodeURIComponent(query)}`);
            const data = await response.json();
            return { success: true, results: data.results || [] };
        } catch (error) {
            return { success: false, results: [], error: error.message };
        }
    },

    async getDomains() {
        try {
            const response = await fetchWithTimeout(`${DNS_URL}/api/domains`);
            return await response.json();
        } catch (error) {
            return { success: false, domains: [], error: error.message };
        }
    },

    async checkServices() {
        const results = { dns: false, gateway: false, registry: false };
        
        try {
            const dnsRes = await fetchWithTimeout(`${DNS_URL}/api/health`, {}, 3000);
            results.dns = dnsRes.ok;
        } catch (e) { results.dns = false; }
        
        try {
            const gwRes = await fetchWithTimeout(`${GATEWAY_URL}/api/health`, {}, 3000);
            results.gateway = gwRes.ok;
        } catch (e) { results.gateway = false; }
        
        try {
            const regRes = await fetchWithTimeout(`${REGISTRY_URL}/api/health`, {}, 3000);
            results.registry = regRes.ok;
        } catch (e) { results.registry = false; }
        
        return results;
    }
};

export default AgrestProtocol;