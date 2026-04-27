// NewsAPI Configuration
const API_KEY = 'https://newsapi.org/v2/everything?q=tesla&from=2026-03-27&sortBy=publishedAt&apiKey=API_KEY'; // Get free key from newsapi.org
const AAJ_TAK_SOURCES = 'aaj-tak'; // Aaj Tak source ID
const BASE_URL = 'https://newsapi.org/v2';

// DOM Elements
const newsGrid = document.getElementById('newsGrid');
const featuredNews = document.getElementById('featuredNews');
const newsTitle = document.getElementById('newsTitle');
const searchInput = document.getElementById('searchInput');
const navLinks = document.querySelectorAll('.nav-link');
const loadingSpinner = document.getElementById('loadingSpinner');
const articleModal = document.getElementById('articleModal');
const tickerContent = document.getElementById('tickerContent');
const sidebar = document.getElementById('sidebar');
const bookmarksList = document.getElementById('bookmarksList');

// State
let allArticles = [];
let currentCategory = 'general';
let currentPage = 1;
let searchQuery = '';
let isDarkMode = false;
let bookmarks = JSON.parse(localStorage.getItem('newsBookmarks')) || [];

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
    initApp();
});

async function initApp() {
    setupEventListeners();
    await loadBreakingNews();
    loadTickerNews();
    renderBookmarks();
    setInterval(loadTickerNews, 30000); // Refresh ticker every 30s
}

function setupEventListeners() {
    // Navigation
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const category = link.dataset.category;
            if (category) {
                currentCategory = category;
                loadNews(category);
                updateActiveNav(link);
            }
        });
    });

    // Search
    searchInput.addEventListener('input', debounce(handleSearch, 500));

    // Controls
    document.getElementById('prevBtn').addEventListener('click', () => loadPrevPage());
    document.getElementById('nextBtn').addEventListener('click', () => loadNextPage());
    document.getElementById('sortBtn').addEventListener('click', toggleSort);

    // Modals & Sidebar
    document.querySelector('.close').addEventListener('click', () => {
        articleModal.style.display = 'none';
    });

    document.getElementById('sidebarToggle').addEventListener('click', toggleSidebar);

    // Dark mode
    document.querySelector('.mode-toggle').addEventListener('click', toggleDarkMode);

    // Mobile menu
    document.querySelector('.hamburger').addEventListener('click', toggleMobileMenu);
}

async function loadNews(category = 'general', query = '') {
    showLoading(true);
    
    try {
        let url;
        if (query) {
            url = `${BASE_URL}/everything?q=${encodeURIComponent(query)}&apiKey=${API_KEY}&sortBy=publishedAt&pageSize=20`;
        } else if (category === 'aajtak') {
            url = `${BASE_URL}/everything?sources=${AAJ_TAK_SOURCES}&apiKey=${API_KEY}&language=hi&pageSize=20`;
        } else {
            url = `${BASE_URL}/top-headlines?category=${category}&country=in&apiKey=${API_KEY}&pageSize=20`;
        }

        const response = await fetch(url);
        const data = await response.json();

        if (data.status === 'ok') {
            allArticles = data.articles.filter(article => article.urlToImage);
            renderNews(allArticles.slice(0, 12));
            updateNewsTitle(category, query);
        } else {
            showError('Failed to load news. Please try again.');
        }
    } catch (error) {
        console.error('Error:', error);
        showError('Network error. Check your connection.');
        renderSampleNews(); // Fallback
    } finally {
        showLoading(false);
    }
}

async function loadBreakingNews() {
    try {
        const response = await fetch(`${BASE_URL}/top-headlines?country=in&apiKey=${API_KEY}&pageSize=5`);
        const data = await response.json();
        
        if (data.status === 'ok') {
            const featured = data.articles.slice(0, 3);
            renderFeaturedNews(featured);
        }
    } catch (error) {
        console.error('Breaking news error:', error);
    }
}

async function loadTickerNews() {
    try {
        const response = await fetch(`${BASE_URL}/top-headlines?country=in&apiKey=${API_KEY}&pageSize=10`);
        const data = await response.json();
        
        if (data.status === 'ok' && data.articles.length) {
            const tickerText = data.articles.map(article => 
                `🔴 ${article.title} | `
            ).join('').slice(0, -2);
            tickerContent.textContent = tickerText;
        }
    } catch (error) {
        console.error('Ticker error:', error);
    }
}

function renderNews(articles) {
    newsGrid.innerHTML = articles.map(article => createNewsCard(article)).join('');
}

function renderFeaturedNews(articles) {
    featuredNews.innerHTML = articles.map(article => createFeaturedCard(article)).join('');
}

function createNewsCard(article) {
    const date = new Date(article.publishedAt).toLocaleDateString('en-IN');
    const source = article.source.name || 'Unknown';
    
    return `
        <article class="news-card" onclick="openArticle('${article.url}', ${JSON.stringify(article).replace(/'/g, "\\'")})">
            <img class="news-image" src="${article.urlToImage || 'https://via.placeholder.com/400x200?text=News'}" 
                 alt="${article.title}" loading="lazy">
            <div class="news-content">
                <span class="news-category">${article.category || 'General'}</span>
                <h3 class="news-title">${article.title}</h3>
                <div class="news-meta">
                    <span class="news-source">${source}</span>
                    <span>${date}</span>
                </div>
            </div>
        </article>
    `;
}

function createFeaturedCard(article) {
    return `
        <div class="news-card featured-card" onclick="openArticle('${article.url}', ${JSON.stringify(article).replace(/'/g, "\\'")})">
            <img class="news-image" src="${article.urlToImage || 'https://via.placeholder.com/400x250?text=Featured'}" alt="${article.title}">
            <div class="news-content">
                <span class="news-category">🔥 Breaking</span>
                <h3 class="news-title">${article.title}</h3>
            </div>
        </div>
    `;
}

function openArticle(url, article) {
    document.getElementById('modalImage').src = article.urlToImage || 'https://via.placeholder.com/800x400?text=No+Image';
    document.getElementById('modalTitle').textContent = article.title;
    document.getElementById('modalSource').textContent = article.source.name;
    document.getElementById('modalTime').textContent = new Date(article.publishedAt).toLocaleString();
    document.getElementById('modalContent').innerHTML = `
        <p>${article.description || 'No description available.'}</p>
        <p><strong>Content:</strong> ${article.content ? article.content.split('[+')[0] : 'Full article available at source.'}</p>
        <div style="margin-top: 2rem;">
            <a href="${url}" target="_blank" class="action-btn" style="background: var(--primary); color: white; text-decoration: none;">
                Read Full Article
            </a>
        </div>
    `;
    
    articleModal.style.display = 'block';
    
    // Article actions
    setupArticleActions(article);
}

function setupArticleActions(article) {
    const bookmarkBtn = document.getElementById('bookmarkBtn');
    const shareBtn = document.getElementById('shareBtn');
    const audioBtn = document.getElementById('audioBtn');

    // Bookmark
    const isBookmarked = bookmarks.some(b => b.url === article.url);
    bookmarkBtn.innerHTML = isBookmarked ? '<i class="fas fa-bookmark"></i> Saved' : '<i class="far fa-bookmark"></i> Save';
    bookmarkBtn.classList.toggle('active', isBookmarked);

    bookmarkBtn.onclick = (e) => {
        e.stopPropagation();
        toggleBookmark(article);
    };

    // Share
    shareBtn.onclick = (e) => {
        e.stopPropagation();
        shareArticle(article);
    };

    // Read Aloud
    audioBtn.onclick = (e) => {
        e.stopPropagation();
        readAloud(article.title + '. ' + (article.description || ''));
    };
}

function toggleBookmark(article) {
    const index = bookmarks.findIndex(b => b.url === article.url);
    if (index > -1) {
        bookmarks.splice(index, 1);
    } else {
        bookmarks.unshift(article);
    }
    localStorage.setItem('newsBookmarks', JSON.stringify(bookmarks));
    renderBookmarks();
    showNotification(index > -1 ? 'Removed from bookmarks' : 'Saved to bookmarks!');
}

function shareArticle(article) {
    if (navigator.share) {
        navigator.share({
            title: article.title,
            text: article.description,
            url: article.url
        });
    } else {
        navigator.clipboard.writeText(`${article.title}\n${article.url}`);
        showNotification('Link copied to clipboard!');
    }
}

function readAloud(text) {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.9;
    utterance.pitch = 1;
    speechSynthesis.speak(utterance);
}

function renderBookmarks() {
    if (bookmarks.length === 0) {
        bookmarksList.innerHTML = '<p style="color: var(--text-secondary);">No saved articles</p>';
        return;
    }
    
    bookmarksList.innerHTML = bookmarks.slice(0, 5).map(article => `
        <div class="bookmark-item" onclick="openArticle('${article.url}', ${JSON.stringify(article).replace(/'/g, "\\'")})">
            <h4>${article.title}</h4>
            <span>${article.source.name}</span>
        </div>
    `).join('');
}

function updateActiveNav(activeLink) {
    navLinks.forEach(link => link.classList.remove('active'));
    activeLink.classList.add('active');
}

function updateNewsTitle(category, query = '') {
    const titles = {
        general: 'Top Headlines',
        business: 'Business News',
        entertainment: 'Entertainment',
        sports: 'Sports',
        technology: 'Technology',
        india: 'India News',
        aajtak: 'Aaj Tak Live'
    };
    
    newsTitle.textContent = query ? `Search: "${query}"` : titles[category] || 'Latest News';
}

function handleSearch() {
    const query = searchInput.value.trim();
    if (query) {
        loadNews('general', query);
    } else {
        loadNews(currentCategory);
    }
}

function showLoading(show = true) {
    loadingSpinner.classList.toggle('show', show);
}

function showError(message) {
    showNotification(message, 'error');
}

function showNotification(message, type = 'success') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.style.cssText = `
        position: fixed;
        top: 100px;
        right: 20px;
        background: ${type === 'error' ? '#f44336' : '#4caf50'};
        color: white;
        padding: 15px 25px;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 3000;
        transform: translateX(400px);
        transition: transform 0.3s;
    `;
    notification.textContent = message;
    document.body.appendChild(notification);
    
    setTimeout(() => notification.style.transform = 'translateX(0)', 100);
    setTimeout(() => {
        notification.style.transform = 'translateX(400px)';
        setTimeout(() => document.body.removeChild(notification), 300);
    }, 3000);
}

// Fallback sample news (when API fails)
function renderSampleNews() {
    const sampleNews = [
        {
            title: "Breaking: Major Announcement Expected Today",
            description: "Stay tuned for live updates from Aaj Tak and global sources.",
            urlToImage: "https://via.placeholder.com/400x200/d32f2f/ffffff?text=Breaking+News",
            source: {name: "NewsHub"},
            publishedAt: new Date().toISOString()
        }
    ];
    renderNews(sampleNews);
}

// Utility Functions
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

function toggleSort() {
    const sortBtn = document.getElementById('sortBtn');
    const isLatest = sortBtn.textContent.includes('Latest');
    
    allArticles.sort((a, b) => 
        isLatest 
            ? new Date(b.publishedAt) - new Date(a.publishedAt)
            : new Date(a.publishedAt) - new Date(b.publishedAt)
    );
    
    renderNews(allArticles.slice(0, 12));
    sortBtn.innerHTML = `<span>${isLatest ? 'Oldest' : 'Latest'}</span> <i class="fas fa-sort"></i>`;
}

function loadPrevPage() {
    currentPage = Math.max(1, currentPage - 1);
    loadNews(currentCategory);
}

function loadNextPage() {
    currentPage++;
    loadNews(currentCategory);
}

function toggleDarkMode() {
    isDarkMode = !isDarkMode;
    document.documentElement.setAttribute('data-theme', isDarkMode ? 'dark' : 'light');
    localStorage.setItem('darkMode', isDarkMode);
}

function toggleSidebar() {
    sidebar.classList.toggle('open');
}

function toggleMobileMenu() {
    document.querySelector('.nav-menu').classList.toggle('active');
}

// Expose functions globally for HTML onclick
window.loadCategory = loadNews;
window.loadBreakingNews = loadBreakingNews;
window.openArticle = openArticle;
window.toggleDarkMode = toggleDarkMode;
window.toggleBookmark = toggleBookmark;

// Initialize dark mode preference
if (localStorage.getItem('darkMode') === 'true') {
    document.documentElement.setAttribute('data-theme', 'dark');
}