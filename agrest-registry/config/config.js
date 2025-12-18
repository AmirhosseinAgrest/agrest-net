// agrest-registry/config/config.js
const path = require('path');

module.exports = {
    PORT: 5382,
    HOST: '127.0.0.1',
    
    DNS_URL: 'http://127.0.0.1:5380',
    
    SITES_PATH: path.join(__dirname, '..', '..', 'sites'),
    DATABASE_PATH: path.join(__dirname, '..', '..', 'database'),
    UPLOADS_PATH: path.join(__dirname, '..', 'uploads'),
    
    MAX_FILE_SIZE: 10 * 1024 * 1024, // 10MB
    MAX_FILES: 10,
    
    ALLOWED_EXTENSIONS: ['.html', '.css', '.js', '.json', '.png', '.jpg', '.jpeg', '.gif', '.svg', '.ico', '.woff', '.woff2', '.ttf'],

    RESERVED_DOMAINS: [
        'home', 'search', 'register', 'news', 'docs',
        'admin', 'api', 'system', 'www', 'mail', 'ftp',
        'agrest', 'test', 'dev', 'staging', 'prod'
    ],

    DOMAIN_MIN_LENGTH: 3,
    DOMAIN_MAX_LENGTH: 30,
    DOMAIN_PATTERN: /^[a-z0-9][a-z0-9-]*[a-z0-9]$|^[a-z0-9]{1,2}$/
};