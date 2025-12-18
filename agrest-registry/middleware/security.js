// agrest-registry/middleware/security.js
const config = require('../config/config');

const requestCounts = new Map();
const RATE_LIMIT_WINDOW = 60 * 1000; 
const RATE_LIMIT_MAX = 30;

setInterval(() => {
    const now = Date.now();
    for (const [ip, data] of requestCounts) {
        if (now - data.timestamp > RATE_LIMIT_WINDOW) {
            requestCounts.delete(ip);
        }
    }
}, RATE_LIMIT_WINDOW);

const rateLimiter = (req, res, next) => {
    const ip = req.ip || req.connection.remoteAddress || 'unknown';
    const now = Date.now();
    
    const current = requestCounts.get(ip);
    
    if (!current || now - current.timestamp > RATE_LIMIT_WINDOW) {
        requestCounts.set(ip, { count: 1, timestamp: now });
        return next();
    }
    
    if (current.count >= RATE_LIMIT_MAX) {
        return res.status(429).json({
            success: false,
            error: 'Too many requests. Please wait a moment.'
        });
    }
    
    current.count++;
    next();
};

const validateContentType = (allowedTypes) => {
    return (req, res, next) => {
        if (req.method === 'POST' || req.method === 'PUT') {
            const contentType = req.headers['content-type'] || '';
            const isValid = allowedTypes.some(type => contentType.includes(type));
            
            if (!isValid) {
                return res.status(400).json({
                    success: false,
                    error: 'Invalid request content type'
                });
            }
        }
        next();
    };
};

const sanitizeBody = (req, res, next) => {
    if (req.body && typeof req.body === 'object') {
        for (const key in req.body) {
            if (typeof req.body[key] === 'string') {
                req.body[key] = req.body[key]
                    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
                    .replace(/javascript:/gi, '')
                    .replace(/on\w+\s*=/gi, '');
            }
        }
    }
    next();
};

const securityHeaders = (req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    next();
};

module.exports = {
    rateLimiter,
    validateContentType,
    sanitizeBody,
    securityHeaders
};