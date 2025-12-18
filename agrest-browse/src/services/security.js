// agrest-browser/src/services/security.js

const CSP_RULES = {
    'default-src': ["'self'"],
    'script-src': ["'self'", "'unsafe-inline'"],
    'style-src': ["'self'", "'unsafe-inline'"],
    'img-src': ["'self'", 'data:', 'blob:'],
    'connect-src': ["'self'", 'http://127.0.0.1:*'],
    'frame-src': ["'none'"],
    'object-src': ["'none'"]
};

const DANGEROUS_PATTERNS = [
    /javascript:/gi,
    /vbscript:/gi,
    /data:text\/html/gi,
    /<script[^>]*>.*?eval\s*\(/gis,
    /on\w+\s*=\s*["']?javascript:/gi,
    /document\.cookie/gi,
    /document\.write/gi,
    /window\.location\s*=(?!.*agrest:)/gi,
    /\.innerHTML\s*=.*<script/gi
];

// Blocked tags
const BLOCKED_TAGS = ['iframe', 'object', 'embed', 'applet'];

class SecurityService {
    sanitizeHTML(html) {
        if (!html) return '';
        
        let sanitized = html;
        
        DANGEROUS_PATTERNS.forEach(pattern => {
            sanitized = sanitized.replace(pattern, '');
        });
        
        BLOCKED_TAGS.forEach(tag => {
            const regex = new RegExp(`<${tag}[^>]*>.*?</${tag}>`, 'gis');
            sanitized = sanitized.replace(regex, '');
            const selfClose = new RegExp(`<${tag}[^>]*/?>`, 'gi');
            sanitized = sanitized.replace(selfClose, '');
        });
        
        return sanitized;
    }

    isValidAgrestURL(url) {
        if (!url) return false;

        if (url.startsWith('agrest://')) return true;
        if (url.startsWith('/') || url.startsWith('./')) return true;
        if (url.startsWith('#')) return true;

        if (url.startsWith('http://') || url.startsWith('https://')) {
            return url.includes('127.0.0.1');
        }
        
        if (url.match(/^[a-z0-9-]+\.agrest/)) return true;
        
        return false;
    }

    sanitizeURL(url) {
        if (!url) return '';
        
        url = url.replace(/^javascript:/i, '');
        url = url.replace(/^vbscript:/i, '');
        url = url.replace(/^data:/i, '');
        
        return url;
    }

    getCSP() {
        return Object.entries(CSP_RULES)
            .map(([key, values]) => `${key} ${values.join(' ')}`)
            .join('; ');
    }

    isContentSafe(content) {
        if (!content) return true;
        
        for (const pattern of DANGEROUS_PATTERNS) {
            if (pattern.test(content)) {
                return false;
            }
        }
        
        return true;
    }

    createSandboxedHTML(html, css = '', js = '') {
        html = this.sanitizeHTML(html);
        
        return `
            <!DOCTYPE html>
            <html lang="fa" dir="rtl">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <meta http-equiv="Content-Security-Policy" content="${this.getCSP()}">
                <style>${css}</style>
            </head>
            <body>
                ${html}
                <script>
                    // Block external navigation
                    document.addEventListener('click', function(e) {
                        const link = e.target.closest('a');
                        if (link) {
                            const href = link.getAttribute('href');
                            if (href && !href.startsWith('agrest://') && !href.startsWith('#') && !href.startsWith('/')) {
                                if (href.startsWith('http')) {
                                    e.preventDefault();
                                    console.warn('External links blocked:', href);
                                    return false;
                                }
                            }
                            if (href && (href.startsWith('agrest://') || href.match(/^[a-z0-9-]+\\.agrest/))) {
                                e.preventDefault();
                                const domain = href.replace('agrest://', '');
                                window.parent.postMessage({ type: 'navigate', url: domain }, '*');
                            }
                        }
                    });
                    
                    // Block window.open
                    window.open = function() {
                        console.warn('window.open blocked');
                        return null;
                    };
                    
                    // User script (sandboxed)
                    try {
                        ${js}
                    } catch(e) {
                        console.error('Script error:', e);
                    }
                </script>
            </body>
            </html>
        `;
    }

    checkRateLimit(key, maxRequests = 30, windowMs = 60000) {
        const now = Date.now();
        const storageKey = `ratelimit_${key}`;
        
        let data = { requests: [], windowStart: now };
        
        try {
            const stored = sessionStorage.getItem(storageKey);
            if (stored) {
                data = JSON.parse(stored);
            }
        } catch (e) {}
        
        if (now - data.windowStart > windowMs) {
            data = { requests: [], windowStart: now };
        }
        
        data.requests = data.requests.filter(t => now - t < windowMs);
        
        if (data.requests.length >= maxRequests) {
            return false;
        }
        
        data.requests.push(now);
        sessionStorage.setItem(storageKey, JSON.stringify(data));
        
        return true;
    }
}

export default new SecurityService();