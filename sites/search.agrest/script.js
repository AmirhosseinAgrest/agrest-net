// sites/search.agrest/script.js

const searchForm = document.getElementById('searchForm');
const searchInput = document.getElementById('searchInput');
const suggestions = document.getElementById('suggestions');
const searchHero = document.getElementById('searchHero');
const searchResults = document.getElementById('searchResults');
const resultsList = document.getElementById('resultsList');
const noResults = document.getElementById('noResults');
const searchQuerySpan = document.getElementById('searchQuery');
const resultsCountSpan = document.getElementById('resultsCount');
const browseAll = document.getElementById('browseAll');
const allSitesGrid = document.getElementById('allSitesGrid');
const loadingIndicator = document.getElementById('loadingIndicator');

const sampleSites = [
    {
        domain: 'home.agrest',
        title: 'Agrest Net - Home',
        description: 'Homepage of the Agrest Network — independent, secure, and free internet',
        keywords: ['home', 'agrest', 'network'],
        verified: true,
        icon: '🏠'
    },
    {
        domain: 'search.agrest',
        title: 'Agrest Search',
        description: 'Agrest Network search engine — search across all sites',
        keywords: ['search', 'find'],
        verified: true,
        icon: '🔍'
    },
    {
        domain: 'register.agrest',
        title: 'Domain Registration',
        description: 'Register a free .agrest domain — build your website',
        keywords: ['register', 'domain'],
        verified: true,
        icon: '📝'
    },
    {
        domain: 'news.agrest',
        title: 'Agrest News',
        description: 'Latest news and updates from the Agrest Network',
        keywords: ['news', 'updates'],
        verified: true,
        icon: '📰'
    },
    {
        domain: 'docs.agrest',
        title: 'Documentation',
        description: 'Complete guide to using the Agrest Network and building websites',
        keywords: ['docs', 'guide', 'tutorial'],
        verified: true,
        icon: '📚'
    }
];


document.addEventListener('DOMContentLoaded', function () {
    loadAllSites();
    initSearch();
    initQuickTags();
});

async function loadAllSites() {
    loadingIndicator.classList.add('active');
    allSitesGrid.innerHTML = '';

    try {
        let sites = sampleSites;

        await new Promise(resolve => setTimeout(resolve, 500));

        sites.forEach(site => {
            const card = createSiteCard(site);
            allSitesGrid.appendChild(card);
        });

    } catch (error) {
        console.error('Error loading sites:', error);
        sampleSites.forEach(site => {
            const card = createSiteCard(site);
            allSitesGrid.appendChild(card);
        });
    }

    loadingIndicator.classList.remove('active');
}

function createSiteCard(site) {
    const card = document.createElement('div');
    card.className = 'site-card';
    card.innerHTML = `
        <div class="site-icon">${site.icon || '🌐'}</div>
        <h3>${site.domain}</h3>
        <p>${site.description}</p>
    `;
    card.addEventListener('click', () => navigateTo(site.domain));
    return card;
}

function initSearch() {
    searchForm.addEventListener('submit', function (e) {
        e.preventDefault();
        performSearch(searchInput.value);
    });

    let debounceTimer;
    searchInput.addEventListener('input', function () {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
            showSuggestions(this.value);
        }, 200);
    });

    searchInput.addEventListener('blur', function () {
        setTimeout(() => {
            suggestions.classList.remove('active');
        }, 200);
    });

    searchInput.addEventListener('focus', function () {
        if (this.value.length > 0) {
            showSuggestions(this.value);
        }
    });
}

function showSuggestions(query) {
    if (!query || query.length < 1) {
        suggestions.classList.remove('active');
        return;
    }

    const results = searchSites(query).slice(0, 5);

    if (results.length === 0) {
        suggestions.classList.remove('active');
        return;
    }

    suggestions.innerHTML = results.map(site => `
        <div class="suggestion-item" data-domain="${site.domain}">
            <span class="suggestion-icon">${site.icon || '🌐'}</span>
            <div class="suggestion-info">
                <h4>${site.title}</h4>
                <p>${site.domain}</p>
            </div>
        </div>
    `).join('');

    suggestions.querySelectorAll('.suggestion-item').forEach(item => {
        item.addEventListener('click', function () {
            const domain = this.dataset.domain;
            navigateTo(domain);
        });
    });

    suggestions.classList.add('active');
}

function performSearch(query) {
    if (!query || query.trim().length === 0) {
        return;
    }

    query = query.trim();

    if (query.endsWith('.agrest')) {
        navigateTo(query);
        return;
    }

    const results = searchSites(query);

    searchQuerySpan.textContent = query;
    searchHero.style.padding = '30px 0';
    document.querySelector('.search-logo').style.display = 'none';
    browseAll.style.display = 'none';
    searchResults.classList.add('active');

    if (results.length === 0) {
        resultsList.style.display = 'none';
        noResults.classList.add('active');
        resultsCountSpan.textContent = 'No results found';
    } else {
        noResults.classList.remove('active');
        resultsList.style.display = 'flex';
        resultsCountSpan.textContent = `${results.length} results found`;

        resultsList.innerHTML = results.map(site => `
        <div class="result-item" data-domain="${site.domain}">
            <div class="result-domain">
                <span>🌐</span>
                <span>agrest://${site.domain}</span>
                ${site.verified ? '<span class="verified">✓</span>' : ''}
            </div>
            <h3 class="result-title">${site.title}</h3>
            <p class="result-description">${site.description}</p>
            <div class="result-meta">
                <span>📁 Website</span>
            </div>
        </div>
    `).join('');

        resultsList.querySelectorAll('.result-item').forEach(item => {
            item.addEventListener('click', function () {
                navigateTo(this.dataset.domain);
            });
        });
    }
}

function searchSites(query) {
    query = query.toLowerCase();

    return sampleSites.filter(site => {
        if (site.domain.toLowerCase().includes(query)) return true;

        if (site.title.toLowerCase().includes(query)) return true;

        if (site.description.toLowerCase().includes(query)) return true;

        if (site.keywords.some(k => k.toLowerCase().includes(query))) return true;

        return false;
    }).sort((a, b) => {
        if (a.domain.includes(query) && !b.domain.includes(query)) return -1;
        if (b.domain.includes(query) && !a.domain.includes(query)) return 1;
        return 0;
    });
}

function initQuickTags() {
    document.querySelectorAll('.quick-tag').forEach(tag => {
        tag.addEventListener('click', function () {
            const query = this.dataset.query;
            searchInput.value = query;
            performSearch(query);
        });
    });
}

function navigateTo(domain) {
    domain = domain.replace(/^agrest:\/\//, '');

    if (window.parent !== window) {
        window.parent.postMessage({
            type: 'navigate',
            url: domain
        }, '*');
    } else {
        window.location.href = `agrest://${domain}`;
    }
}

function resetSearch() {
    searchInput.value = '';
    searchResults.classList.remove('active');
    noResults.classList.remove('active');
    document.querySelector('.search-logo').style.display = 'block';
    searchHero.style.padding = '60px 0';
    browseAll.style.display = 'block';
}

document.addEventListener('keydown', function (e) {
    if (e.key === '/' && document.activeElement !== searchInput) {
        e.preventDefault();
        searchInput.focus();
    }

    if (e.key === 'Escape') {
        resetSearch();
        searchInput.blur();
    }
});

console.log(`
%c🔍 Agrest Search %c

Search the Agrest Network

Type / to focus search
Press Escape to reset

`,
    'color: #00d4ff; font-size: 18px; font-weight: bold;',
    'color: #a0a0b0; font-size: 12px;'
);