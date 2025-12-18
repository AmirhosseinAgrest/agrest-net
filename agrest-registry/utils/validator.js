// agrest-registry/utils/validator.js
const config = require('../config/config');
const sanitizeHtml = require('sanitize-html');

const validateDomainName = (name) => {
    const errors = [];

    if (!name || typeof name !== 'string') {
        return { valid: false, errors: ['Domain name is required'] };
    }

    name = name.toLowerCase().trim();

    name = name.replace(/\.agrest$/, '');

    if (name.length < config.DOMAIN_MIN_LENGTH) {
        errors.push(`Domain name must be at least ${config.DOMAIN_MIN_LENGTH} characters long`);
    }

    if (name.length > config.DOMAIN_MAX_LENGTH) {
        errors.push(`Domain name must not exceed ${config.DOMAIN_MAX_LENGTH} characters`);
    }

    if (!/^[a-z0-9-]+$/.test(name)) {
        errors.push('Domain name may only contain English letters, numbers, and hyphens');
    }

    if (name.startsWith('-') || name.endsWith('-')) {
        errors.push('Domain name cannot start or end with a hyphen');
    }

    if (name.includes('--')) {
        errors.push('Domain name cannot contain consecutive hyphens');
    }

    if (config.RESERVED_DOMAINS.includes(name)) {
        errors.push('This domain name is reserved');
    }

    return {
        valid: errors.length === 0,
        errors,
        normalizedName: name
    };
};

const validateFileExtension = (filename) => {
    const ext = '.' + filename.split('.').pop().toLowerCase();
    return config.ALLOWED_EXTENSIONS.includes(ext);
};

const sanitizeHtmlContent = (html) => {
    return sanitizeHtml(html, {
        allowedTags: sanitizeHtml.defaults.allowedTags.concat([
            'html', 'head', 'body', 'meta', 'title', 'link', 'style',
            'script', 'nav', 'header', 'footer', 'main', 'section',
            'article', 'aside', 'figure', 'figcaption', 'img', 'video',
            'audio', 'source', 'canvas', 'svg', 'path', 'circle', 'rect',
            'input', 'button', 'form', 'label', 'select', 'option', 'textarea'
        ]),
        allowedAttributes: {
            '*': ['class', 'id', 'style', 'dir', 'lang', 'title', 'data-*'],
            'a': ['href', 'target', 'rel'],
            'img': ['src', 'alt', 'width', 'height'],
            'link': ['rel', 'href', 'type'],
            'meta': ['charset', 'name', 'content', 'viewport'],
            'script': ['src', 'type'],
            'input': ['type', 'name', 'value', 'placeholder', 'required'],
            'form': ['action', 'method'],
            'video': ['src', 'controls', 'autoplay', 'loop'],
            'audio': ['src', 'controls']
        },
        allowedSchemes: ['agrest', 'data'],
        allowVulnerableTags: true
    });
};

const validateSiteInfo = (data) => {
    const errors = [];

    if (!data.title || data.title.trim().length < 2) {
        errors.push('Site title is required (minimum 2 characters)');
    }

    if (!data.description || data.description.trim().length < 10) {
        errors.push('Site description is required (minimum 10 characters)');
    }

    if (data.title && data.title.length > 100) {
        errors.push('Site title must not exceed 100 characters');
    }

    if (data.description && data.description.length > 500) {
        errors.push('Site description must not exceed 500 characters');
    }

    return {
        valid: errors.length === 0,
        errors
    };
};

module.exports = {
    validateDomainName,
    validateFileExtension,
    sanitizeHtmlContent,
    validateSiteInfo
};