// agrest-registry/utils/indexer.js
const fs = require('fs');
const path = require('path');
const config = require('../config/config');

const SEARCH_INDEX_PATH = path.join(config.DATABASE_PATH, 'search_index.json');

const loadIndex = () => {
    try {
        if (fs.existsSync(SEARCH_INDEX_PATH)) {
            const data = fs.readFileSync(SEARCH_INDEX_PATH, 'utf8');
            return JSON.parse(data);
        }
    } catch (error) {
        console.error('Error loading search index:', error);
    }
    
    return {
        metadata: {
            version: '1.0.0',
            last_indexed: new Date().toISOString(),
            total_indexed: 0
        },
        index: []
    };
};

const saveIndex = (indexData) => {
    try {
        indexData.metadata.last_indexed = new Date().toISOString();
        indexData.metadata.total_indexed = indexData.index.length;
        
        fs.writeFileSync(SEARCH_INDEX_PATH, JSON.stringify(indexData, null, 2));
        return true;
    } catch (error) {
        console.error('Error saving search index:', error);
        return false;
    }
};

const addToIndex = (domainData) => {
    const indexData = loadIndex();
    
    const existingIndex = indexData.index.findIndex(
        item => item.domain === domainData.domain
    );
    
    const indexEntry = {
        domain: domainData.domain,
        title: domainData.title,
        description: domainData.description,
        keywords: extractKeywords(domainData),
        content_preview: domainData.description.substring(0, 200),
        indexed_at: new Date().toISOString(),
        rank: 50 
    };
    
    if (existingIndex !== -1) {
        indexData.index[existingIndex] = indexEntry;
    } else {
        indexData.index.push(indexEntry);
    }
    
    return saveIndex(indexData);
};

const removeFromIndex = (domain) => {
    const indexData = loadIndex();
    indexData.index = indexData.index.filter(item => item.domain !== domain);
    return saveIndex(indexData);
};

const extractKeywords = (data) => {
    const keywords = new Set();

    const domainName = data.domain.replace('.agrest', '');
    keywords.add(domainName);
    domainName.split('-').forEach(part => keywords.add(part));

    if (data.title) {
        data.title.split(/\s+/).forEach(word => {
            if (word.length > 2) keywords.add(word.toLowerCase());
        });
    }
    
    if (data.description) {
        data.description.split(/\s+/).forEach(word => {
            if (word.length > 3) keywords.add(word.toLowerCase());
        });
    }
    
    if (data.keywords && Array.isArray(data.keywords)) {
        data.keywords.forEach(kw => keywords.add(kw.toLowerCase()));
    }
    
    return Array.from(keywords).slice(0, 20);
};

const search = (query) => {
    const indexData = loadIndex();
    query = query.toLowerCase().trim();
    
    if (!query) return [];
    
    const results = indexData.index
        .map(item => {
            let score = 0;
            
            if (item.domain.includes(query)) {
                score += 100;
                if (item.domain.startsWith(query)) score += 50;
            }

            if (item.title && item.title.toLowerCase().includes(query)) {
                score += 50;
            }

            if (item.description && item.description.toLowerCase().includes(query)) {
                score += 25;
            }
            
            if (item.keywords && item.keywords.some(kw => kw.includes(query))) {
                score += 30;
            }
            
            return { ...item, score };
        })
        .filter(item => item.score > 0)
        .sort((a, b) => b.score - a.score);
    
    return results;
};

module.exports = {
    loadIndex,
    saveIndex,
    addToIndex,
    removeFromIndex,
    search
};