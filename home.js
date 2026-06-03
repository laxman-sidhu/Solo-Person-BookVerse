import CONFIG from './config.js';

let allBooks = [];
let readlist = [];

// Initialize application
document.addEventListener('DOMContentLoaded', () => {
    lucide.createIcons();
    fetchData();
    setupEventListeners();
    initEmailJS();
    initScrollEffects();
});

// Data fetching and processing
async function fetchData() {
    try {
        const mainUrl = `${CONFIG.BASE_URL}&gid=${CONFIG.GIDS.MAIN_BOOKS}`;
        const readlistUrl = `${CONFIG.BASE_URL}&gid=${CONFIG.GIDS.READLIST}`;

        const [mainRes, readRes] = await Promise.all([
            fetch(mainUrl).then(r => r.text()),
            fetch(readlistUrl).then(r => r.text())
        ]);

        allBooks = parseCSV(mainRes);
        readlist = parseCSV(readRes);

        console.log("Main Books:", allBooks);
        console.log("Readlist:", readlist);

        renderGrid(allBooks, 'mainGrid');
        renderGrid(readlist, 'readlistGrid');
        updateStats();
        populateGenres();
    } catch (error) {
        console.error("Data Fetch Error:", error);
        document.getElementById('mainGrid').innerHTML = "<p>Failed to load books. Please check your Sheet publishing settings.</p>";
    }
}

function parseCSV(text) {
    if (!text) return [];

    const result = Papa.parse(text, {
        header: false,
        skipEmptyLines: true,
        delimiter: ','
    });

    if (result.errors.length > 0) {
        console.error('CSV parsing errors:', result.errors);
    }

    const lines = result.data;
    console.log("Total parsed lines:", lines.length);
    console.log("Raw lines:", lines);

    // Ensure there is at least header + 1 row
    if (lines.length < 2) {
        console.warn("Not enough lines in CSV (need at least 2)");
        return [];
    }

    // Extract headers manually
    const headers = lines[0].map(h => h.replace(/"/g, '').trim().toLowerCase());
    console.log("Extracted headers:", headers);

    // Helper to find column index
    const getIndex = (key) => {
        return headers.findIndex(h => h.includes(key));
    };

    const titleIdx = getIndex('title');
    const authorIdx = getIndex('author');
    const genreIdx = getIndex('genre');
    const linkIdx = getIndex('link');
    const summaryIdx = getIndex('summary');

    console.log("Column indices:", { titleIdx, authorIdx, genreIdx, linkIdx, summaryIdx });

    // Build rows safely
    const books = lines.slice(1).map((line, idx) => {
        const book = {
            title: line[titleIdx]?.trim(),
            author: line[authorIdx]?.trim(),
            genre: line[genreIdx]?.trim(),
            link: line[linkIdx]?.trim(),
            summary: line[summaryIdx]?.trim()
        };
        if (idx === 0) console.log("First book before filter:", book);
        return book;
    });

    console.log("Books before filtering:", books);

    // Remove broken rows
    const filtered = books.filter(book => book.title && book.author);
    console.log("Books after filtering:", filtered);

    return filtered;
}

// UI Rendering
function renderGrid(data, containerId) {
    const container = document.getElementById(containerId);
    container.innerHTML = "";

    if (data.length === 0) {
        container.innerHTML = `<div class="empty-state">No books found matching your criteria.</div>`;
        return;
    }

    data.forEach(book => {
        const card = document.createElement('div');
        card.className = 'book-card';
        card.innerHTML = `
            <img src="${book.link || 'https://via.placeholder.com/300x450'}" alt="${book.title}" onerror="this.src='https://via.placeholder.com/300x450'">
            <div class="book-info">
                <h3>${book.title}</h3>
                <p>${book.author}</p>
                <span class="genre-tag">${book.genre}</span>
            </div>
        `;
        card.onclick = () => openModal(book);
        container.appendChild(card);
    });
}

// Modal functionality
function openModal(book) {
    const modal = document.getElementById('bookModal');
    document.getElementById('modalCover').src = book.link;
    document.getElementById('modalTitle').innerText = book.title;
    document.getElementById('modalAuthor').innerText = `By ${book.author}`;
    document.getElementById('modalGenre').innerText = book.genre;
    document.getElementById('modalSummary').innerText = book.summary || "No summary available.";

    modal.style.display = "block";
}

// Close modal logic
document.querySelector('.close-modal').onclick = () => {
    document.getElementById('bookModal').style.display = "none";
};

window.onclick = (event) => {
    if (event.target == document.getElementById('bookModal')) {
        document.getElementById('bookModal').style.display = "none";
    }
};

// Event listeners setup
function setupEventListeners() {
    // Search
    document.getElementById('searchInput').addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase();
        const filtered = allBooks.filter(b =>
            (b.title || "").toLowerCase().includes(query) ||
            (b.author || "").toLowerCase().includes(query)
        );
        renderGrid(filtered, 'mainGrid');
    });

    // Filter
    document.getElementById('genreFilter').addEventListener('change', (e) => {
        const genre = e.target.value;
        const filtered = genre === 'all' ? allBooks : allBooks.filter(b => (b.genre || "") === genre);
        renderGrid(filtered, 'mainGrid');
    });

    // Form
    document.getElementById('suggestForm').onsubmit = handleFormSubmit;
}

// Utility functions
function populateGenres() {
    const genres = [...new Set(allBooks.map(b => b.genre).filter(Boolean))];
    const select = document.getElementById('genreFilter');

    genres.forEach(g => {
        const opt = document.createElement('option');
        opt.value = g;
        opt.innerText = g;
        select.appendChild(opt);
    });
}

function updateStats() {
    document.getElementById('stat-total').innerText = allBooks.length;
    document.getElementById('stat-readlist').innerText = readlist.length;
}

// EmailJS Integration
function initEmailJS() {
    emailjs.init(CONFIG.EMAILJS.PUBLIC_KEY);
}

async function handleFormSubmit(e) {
    e.preventDefault();
    const btn = document.getElementById('submitBtn');
    const successMsg = document.getElementById('successMessage');
    btn.innerText = "Sending...";
    btn.disabled = true;
    successMsg.style.display = 'none';

    try {
        await emailjs.sendForm(CONFIG.EMAILJS.SERVICE_ID, CONFIG.EMAILJS.TEMPLATE_ID, this);
        successMsg.style.display = 'block';
        this.reset();
        setTimeout(() => successMsg.style.display = 'none', 5000); // Hide after 5 seconds
    } catch (error) {
        alert("Failed to send. Please try again.");
    } finally {
        btn.innerText = "Send Recommendation";
        btn.disabled = false;
    }
}

// Scroll Effects - Navbar Enhancement
function initScrollEffects() {
    const navbar = document.querySelector('.navbar');
    const navLinks = document.querySelectorAll('.nav-links a');
    const sections = document.querySelectorAll('section, header, main');
    
    // Navbar scroll effect
    let lastScrollTop = 0;
    window.addEventListener('scroll', () => {
        const scrollTop = window.scrollY;
        
        // Add scrolled class when scrolled past 50px
        if (scrollTop > 50) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }
        
        lastScrollTop = scrollTop;
        
        // Update active nav link based on scroll position
        updateActiveNavLink();
    }, { passive: true });
    
    // Smooth scroll handler for nav links
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            const href = link.getAttribute('href');
            if (href.startsWith('#')) {
                e.preventDefault();
                const target = document.querySelector(href);
                if (target) {
                    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    // Update active link
                    navLinks.forEach(l => l.style.color = '');
                    link.style.color = '#a29bfe';
                }
            }
        });
    });
}

// Update active navigation link
function updateActiveNavLink() {
    const navLinks = document.querySelectorAll('.nav-links a');
    const sections = {
        '#home': document.getElementById('home'),
        '#library': document.getElementById('library'),
        '#readlist': document.getElementById('readlist'),
        '#suggest': document.getElementById('suggest')
    };
    
    let current = '';
    for (const [id, element] of Object.entries(sections)) {
        if (element) {
            const elementTop = element.offsetTop;
            if (window.scrollY >= elementTop - 100) {
                current = id;
            }
        }
    }
    
    navLinks.forEach(link => {
        link.style.color = '';
        if (link.getAttribute('href') === current) {
            link.style.color = '#a29bfe';
        }
    });
}