// agrest-registry/controllers/domainController.js
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const config = require('../config/config');
const { validateDomainName, validateSiteInfo } = require('../utils/validator');
const { addToIndex, removeFromIndex, search } = require('../utils/indexer');

const DOMAINS_DB_PATH = path.join(config.DATABASE_PATH, 'domains.json');

const loadDomainsDB = () => {
    try {
        if (fs.existsSync(DOMAINS_DB_PATH)) {
            return JSON.parse(fs.readFileSync(DOMAINS_DB_PATH, 'utf8'));
        }
    } catch (error) {
        console.error('Error loading domains DB:', error);
    }
    
    return {
        metadata: {
            version: '1.0.0',
            created: new Date().toISOString(),
            last_updated: new Date().toISOString(),
            total_domains: 0
        },
        tlds: { '.agrest': { status: 'active' } },
        domains: {}
    };
};

const saveDomainsDB = (db) => {
    db.metadata.last_updated = new Date().toISOString();
    db.metadata.total_domains = Object.keys(db.domains).length;
    fs.writeFileSync(DOMAINS_DB_PATH, JSON.stringify(db, null, 2));
};

const checkAvailability = (req, res) => {
    try {
        const { domain } = req.params;
        const validation = validateDomainName(domain);
        
        if (!validation.valid) {
            return res.json({
                domain: domain,
                available: false,
                reason: validation.errors[0]
            });
        }
        
        const fullDomain = validation.normalizedName + '.agrest';
        const db = loadDomainsDB();
        const exists = db.domains.hasOwnProperty(fullDomain);
        
        res.json({
            domain: fullDomain,
            available: !exists,
            reason: exists ? 'Domain is already registered' : null
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

const listDomains = (req, res) => {
    try {
        const db = loadDomainsDB();
        const domains = Object.entries(db.domains)
            .filter(([_, d]) => d.status === 'active' && d.settings?.public !== false)
            .map(([domain, data]) => ({
                domain,
                title: data.meta?.title || domain,
                description: data.meta?.description || '',
                created: data.created
            }));
        
        res.json({
            success: true,
            total: domains.length,
            domains
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

const getDomainInfo = (req, res) => {
    try {
        const { domain } = req.params;
        const db = loadDomainsDB();
        
        let fullDomain = domain.toLowerCase();
        if (!fullDomain.endsWith('.agrest')) {
            fullDomain += '.agrest';
        }
        
        const domainData = db.domains[fullDomain];
        
        if (!domainData) {
            return res.status(404).json({
                success: false,
                error: 'Domain not found'
            });
        }
        
        res.json({
            success: true,
            domain: fullDomain,
            data: {
                id: domainData.id,
                owner: domainData.owner,
                created: domainData.created,
                status: domainData.status,
                meta: domainData.meta
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

const registerDomain = (req, res) => {
    try {
        const { domain, title, description, owner_id, keywords } = req.body;
        
        const domainValidation = validateDomainName(domain);
        if (!domainValidation.valid) {
            return res.status(400).json({
                success: false,
                errors: domainValidation.errors
            });
        }
        
        const siteValidation = validateSiteInfo({ title, description });
        if (!siteValidation.valid) {
            return res.status(400).json({
                success: false,
                errors: siteValidation.errors
            });
        }
        
        const fullDomain = domainValidation.normalizedName + '.agrest';
        const db = loadDomainsDB();
        
        if (db.domains[fullDomain]) {
            return res.status(409).json({
                success: false,
                error: 'This domain is already registered'
            });
        }
        
        const domainId = 'ag-' + uuidv4().substring(0, 8);
        const now = new Date().toISOString();
        
        const domainData = {
            id: domainId,
            owner: 'user',
            owner_id: owner_id || 'anonymous',
            path: `./sites/${fullDomain}`,
            created: now,
            updated: now,
            status: 'pending',
            verified: false,
            meta: {
                title: title.trim(),
                description: description.trim(),
                keywords: keywords || [],
                icon: '/favicon.ico'
            },
            settings: {
                indexable: true,
                public: true
            }
        };
        
        db.domains[fullDomain] = domainData;
        saveDomainsDB(db);
        
        const sitePath = path.join(config.SITES_PATH, fullDomain);
        if (!fs.existsSync(sitePath)) {
            fs.mkdirSync(sitePath, { recursive: true });
        }
        
        res.status(201).json({
            success: true,
            message: 'Domain reserved successfully. Please upload your files.',
            domain: fullDomain,
            id: domainId
        });
        
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

const activateDomain = (domain) => {
    try {
        const db = loadDomainsDB();
        
        if (db.domains[domain]) {
            db.domains[domain].status = 'active';
            db.domains[domain].updated = new Date().toISOString();
            saveDomainsDB(db);

            addToIndex({
                domain,
                title: db.domains[domain].meta.title,
                description: db.domains[domain].meta.description,
                keywords: db.domains[domain].meta.keywords
            });
            
            return true;
        }
        return false;
    } catch (error) {
        console.error('Error activating domain:', error);
        return false;
    }
};

const searchDomains = (req, res) => {
    try {
        const { q } = req.query;
        
        if (!q || q.length < 1) {
            return res.json({ success: true, results: [] });
        }
        
        const results = search(q);
        
        res.json({
            success: true,
            query: q,
            count: results.length,
            results: results.map(r => ({
                domain: r.domain,
                title: r.title,
                description: r.description,
                score: r.score
            }))
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

module.exports = {
    checkAvailability,
    listDomains,
    getDomainInfo,
    registerDomain,
    activateDomain,
    searchDomains
};