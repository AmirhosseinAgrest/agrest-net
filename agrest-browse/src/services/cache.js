// agrest-browser/src/services/cache.js

const CACHE_PREFIX = 'agrest_cache_';
const CACHE_EXPIRY = 5 * 60 * 1000; 
const MAX_CACHE_SIZE = 50; 

class AgrestCache {
    constructor() {
        this.memoryCache = new Map();
        this.loadFromStorage();
    }

    _key(domain, path = '/') {
        return `${CACHE_PREFIX}${domain}${path}`;
    }

    loadFromStorage() {
        try {
            const keys = Object.keys(localStorage).filter(k => k.startsWith(CACHE_PREFIX));
            keys.forEach(key => {
                const data = JSON.parse(localStorage.getItem(key));
                if (data && !this._isExpired(data.timestamp)) {
                    this.memoryCache.set(key, data);
                } else {
                    localStorage.removeItem(key);
                }
            });
        } catch (e) {
            console.warn('Cache load error:', e);
        }
    }

    _isExpired(timestamp) {
        return Date.now() - timestamp > CACHE_EXPIRY;
    }

    get(domain, path = '/') {
        const key = this._key(domain, path);
        const cached = this.memoryCache.get(key);
        
        if (cached && !this._isExpired(cached.timestamp)) {
            cached.hits = (cached.hits || 0) + 1;
            return cached.data;
        }
        
        if (cached) {
            this.remove(domain, path);
        }
        
        return null;
    }

    set(domain, path = '/', data) {
        const key = this._key(domain, path);
        
        if (this.memoryCache.size >= MAX_CACHE_SIZE) {
            this._evictOldest();
        }
        
        const entry = {
            data,
            timestamp: Date.now(),
            hits: 0
        };
        
        this.memoryCache.set(key, entry);
        
        try {
            localStorage.setItem(key, JSON.stringify(entry));
        } catch (e) {
            console.warn('Cache save error:', e);
        }
    }

    remove(domain, path = '/') {
        const key = this._key(domain, path);
        this.memoryCache.delete(key);
        localStorage.removeItem(key);
    }

    _evictOldest() {
        let oldest = null;
        let oldestKey = null;
        
        for (const [key, value] of this.memoryCache) {
            if (!oldest || value.timestamp < oldest.timestamp) {
                oldest = value;
                oldestKey = key;
            }
        }
        
        if (oldestKey) {
            this.memoryCache.delete(oldestKey);
            localStorage.removeItem(oldestKey);
        }
    }

    clear() {
        const keys = Object.keys(localStorage).filter(k => k.startsWith(CACHE_PREFIX));
        keys.forEach(k => localStorage.removeItem(k));
        this.memoryCache.clear();
    }

    stats() {
        let totalHits = 0;
        let totalSize = 0;
        
        for (const [_, value] of this.memoryCache) {
            totalHits += value.hits || 0;
            totalSize += JSON.stringify(value.data).length;
        }
        
        return {
            entries: this.memoryCache.size,
            hits: totalHits,
            sizeKB: Math.round(totalSize / 1024)
        };
    }
}

export default new AgrestCache();