// DOM Elements
const modalWrite = document.getElementById('modal-write');
const modalLogin = document.getElementById('modal-login');
const userDisplay = document.getElementById('user-display');

// LocalStorage Keys
const KEY_USERS = 'qna_users';
const KEY_QUESTIONS = 'qna_questions';
const KEY_CURRENT_USER = 'qna_current_user';

// State
let currentUser = null;
let questions = [];
let currentFilter = '전체보기';

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    loadUser();
    loadQuestions();
    setupKeywordFilters();
});

function setupKeywordFilters() {
    const keywords = document.querySelectorAll('.keyword-item');
    keywords.forEach(el => {
        el.addEventListener('click', () => {
            // Remove active class from all
            keywords.forEach(k => k.classList.remove('active'));
            // Add active to clicked
            el.classList.add('active');

            // Update filter
            currentFilter = el.textContent.replace('#', '');
            renderQuestions();
        });
    });
}

// --- User Management ---
// --- User Management ---
function loadUser() {
    const storedUser = localStorage.getItem(KEY_CURRENT_USER);
    if (storedUser) {
        currentUser = JSON.parse(storedUser);
        updateUserUI();
    }
}

function handleLogin() {
    const nameInput = document.getElementById('login-name');
    const name = nameInput.value.trim();
    if (!name) return alert('이름을 입력해주세요!');

    currentUser = { name: name, id: Date.now() };
    localStorage.setItem(KEY_CURRENT_USER, JSON.stringify(currentUser));

    updateUserUI();
    closeModals();
}

function updateUserUI() {
    if (currentUser) {
        userDisplay.textContent = `반가워요, ${currentUser.name}님!`;
        userDisplay.classList.remove('hidden');
    }
}

function logout() {
    if (confirm('로그아웃 하시겠습니까?')) {
        localStorage.removeItem(KEY_CURRENT_USER);
        location.reload();
    }
}
userDisplay.onclick = logout; // Allow logout on click

const modalDetail = document.getElementById('modal-detail');
let currentQuestionId = null;

// --- Modal Control ---
function openLoginModal() {
    modalLogin.classList.remove('hidden');
    modalLogin.classList.add('flex');
}

function openQuestionModal() {
    if (!currentUser) {
        alert('먼저 로그인을 해주세요!');
        return openLoginModal();
    }
    modalWrite.classList.remove('hidden');
    modalWrite.classList.add('flex');
}

function openDetailModal(id) {
    const q = questions.find(item => item.id === id);
    if (!q) return;

    currentQuestionId = id;
    renderDetail(q);

    modalDetail.classList.remove('hidden');
    modalDetail.classList.add('flex');
}

function closeModals() {
    modalWrite.classList.add('hidden');
    modalWrite.classList.remove('flex');
    modalLogin.classList.add('hidden');
    modalLogin.classList.remove('flex');
    modalDetail.classList.add('hidden');
    modalDetail.classList.remove('flex');

    document.getElementById('question-form').reset();
    currentQuestionId = null;
}

// --- Detail & Comment Logic ---
function renderDetail(q) {
    const contentDiv = document.getElementById('detail-content');
    contentDiv.innerHTML = `
        <div class="flex justify-between items-start mb-3">
            <span class="inline-block bg-mint-100 text-mint-500 text-xs px-2 py-1 rounded-full font-bold">#${q.subject}</span>
            <span class="text-gray-400 text-sm">${getRelativeTime(q.timestamp)}</span>
        </div>
        <h2 class="text-2xl font-bold mb-2 text-gray-800">${escapeHtml(q.title)}</h2>
        <div class="flex items-center gap-2 mb-4 text-sm text-gray-500">
            <span>👤 ${q.user}</span>
        </div>
        <p class="text-gray-700 whitespace-pre-wrap leading-relaxed">${escapeHtml(q.content)}</p>
    `;

    renderComments(q.comments);
}

function renderComments(comments) {
    const list = document.getElementById('comment-list');
    list.innerHTML = '';

    if (comments.length === 0) {
        list.innerHTML = '<li class="text-center text-gray-400 text-sm py-4">아직 댓글이 없어요. 첫 번째 답변을 달아주세요!</li>';
        return;
    }

    comments.forEach(c => {
        const li = document.createElement('li');
        li.className = 'flex gap-3';
        li.innerHTML = `
            <div class="w-8 h-8 rounded-full bg-yellow-100 flex items-center justify-center text-yellow-600 text-xs font-bold flex-shrink-0">
                ${c.user[0]}
            </div>
            <div class="bg-white p-3 rounded-tr-xl rounded-br-xl rounded-bl-xl shadow-sm border border-gray-100 flex-grow">
                <div class="flex justify-between items-center mb-1">
                    <span class="font-bold text-sm text-gray-700">${c.user}</span>
                    <span class="text-xs text-gray-400">${getRelativeTime(c.timestamp)}</span>
                </div>
                <p class="text-gray-600 text-sm">${escapeHtml(c.content)}</p>
            </div>
        `;
        list.appendChild(li);
    });
}

// Comment Submit
document.getElementById('comment-form').addEventListener('submit', function (e) {
    e.preventDefault();
    if (!currentUser) return alert('로그인이 필요합니다.');
    if (!currentQuestionId) return;

    const input = this.querySelector('input');
    const content = input.value.trim();
    if (!content) return;

    const qIndex = questions.findIndex(q => q.id === currentQuestionId);
    if (qIndex === -1) return;

    const newComment = {
        id: Date.now(),
        user: currentUser.name,
        content: content,
        timestamp: new Date().toISOString()
    };

    questions[qIndex].comments.push(newComment);
    saveQuestions();

    // Rerender detail view and clear input
    renderDetail(questions[qIndex]);
    input.value = '';
});

// Update renderQuestions to include onclick
function renderQuestions() {
    const feed = document.getElementById('question-feed');
    feed.innerHTML = '';

    let filteredQuestions = questions;
    if (currentFilter !== '전체보기') {
        filteredQuestions = questions.filter(q => q.subject === currentFilter);
    }

    if (filteredQuestions.length === 0) {
        feed.innerHTML = `<div class="text-center text-gray-400 py-10">
            '${currentFilter}' 관련 질문이 아직 없어요.<br>
            첫 번째 질문을 남겨보세요!
        </div>`;
        return;
    }

    filteredQuestions.forEach(q => {
        const el = document.createElement('article');
        el.className = 'bg-white p-5 rounded-xl shadow-sm hover:shadow-md transition border border-gray-100 cursor-pointer';
        el.onclick = () => openDetailModal(q.id); // Add click handler
        el.innerHTML = `
            <div class="flex justify-between items-start mb-2">
                <span class="inline-block bg-mint-100 text-mint-500 text-xs px-2 py-1 rounded-full font-bold">#${q.subject}</span>
                <span class="text-gray-400 text-sm">${getRelativeTime(q.timestamp)}</span>
            </div>
            <h3 class="text-lg font-bold mb-1">${escapeHtml(q.title)}</h3>
            <p class="text-gray-600 text-sm line-clamp-2 mb-3">${escapeHtml(q.content)}</p>
            <div class="flex items-center justify-between text-sm text-gray-500 border-t border-gray-100 pt-3">
                <span class="flex items-center gap-1">👤 ${q.user}</span>
                <div class="flex items-center gap-1">
                    <span>💬 댓글 ${q.comments.length}</span>
                </div>
            </div>
        `;
        feed.appendChild(el);
    });
}


// Utility: Relative Time
function getRelativeTime(isoString) {
    const date = new Date(isoString);
    const now = new Date();
    const diff = Math.floor((now - date) / 1000); // seconds

    if (diff < 60) return '방금 전';
    if (diff < 3600) return `${Math.floor(diff / 60)}분 전`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}시간 전`;
    return `${date.getMonth() + 1}월 ${date.getDate()}일`;
}

// Hall of Fame Logic
function updateHallOfFame() {
    const userCounts = {};

    questions.forEach(q => {
        q.comments.forEach(c => {
            userCounts[c.user] = (userCounts[c.user] || 0) + 1;
            // Bonus points for question author? Maybe later.
        });
    });

    const sortedUsers = Object.entries(userCounts)
        .sort((a, b) => b[1] - a[1]) // Descending order
        .slice(0, 3); // Top 3

    const list = document.getElementById('hall-of-fame-list');
    list.innerHTML = '';

    if (sortedUsers.length === 0) {
        list.innerHTML = '<li class="text-xs text-gray-400">아직 답변왕이 없어요.</li>';
        return;
    }

    const medals = ['🥇', '🥈', '🥉'];

    sortedUsers.forEach((item, index) => {
        const [name, count] = item;
        const li = document.createElement('li');
        li.className = 'flex items-center gap-3';
        li.innerHTML = `
            <span class="text-xl">${medals[index] || (index + 1)}</span>
            <div>
                <p class="font-bold text-sm">${name}</p>
                <p class="text-xs text-gray-500">답변 ${count}개 도움</p>
            </div>
        `;
        list.appendChild(li);
    });
}

// Call updateHallOfFame whenever we render
const originalRenderQuestions = renderQuestions;
renderQuestions = function () {
    originalRenderQuestions();
    updateHallOfFame();
};

// Utility: Escape HTML to prevent XSS
function escapeHtml(text) {
    if (!text) return '';
    if (typeof text !== 'string') return text;
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

// Close modal on outside click
window.onclick = function (event) {
    if (event.target == modalWrite) {
        closeModals();
    }
    if (event.target == modalLogin) {
        closeModals();
    }
}
