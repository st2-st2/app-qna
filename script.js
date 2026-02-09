// DOM Elements
const modalWrite = document.getElementById('modal-write');
const modalLogin = document.getElementById('modal-login');
const userDisplay = document.getElementById('user-display');

// LocalStorage Keys
const KEY_USERS = 'qna_users';
const KEY_QUESTIONS = 'qna_questions';
const KEY_CURRENT_USER = 'qna_current_user';
const KEY_KEYWORDS = 'qna_keywords';

// State
let currentUser = null;
let questions = [];
let keywords = []; // Dynamic keyword list
let currentFilter = '전체보기';

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    loadUser();
    loadQuestions();
    loadKeywords();
});

// --- Keyword Management Logic ---
function loadKeywords() {
    const stored = localStorage.getItem(KEY_KEYWORDS);
    const defaults = ['국어', '수학', '사회', '과학'];

    if (stored) {
        keywords = JSON.parse(stored);
    } else {
        keywords = defaults;
        saveKeywords();
    }
    renderKeywordSidebar();
    updateQuestionSelect();
}

function saveKeywords() {
    localStorage.setItem(KEY_KEYWORDS, JSON.stringify(keywords));
    renderKeywordSidebar();
    updateQuestionSelect();
}

function renderKeywordSidebar() {
    const sidebarList = document.getElementById('keyword-list');
    const mobileList = document.getElementById('mobile-keyword-list');
    if (!sidebarList) return;

    sidebarList.innerHTML = '';
    if (mobileList) mobileList.innerHTML = '';

    // helper to create mobile items
    const createMobileItem = (kw) => {
        const isActive = currentFilter === kw;
        const el = document.createElement('span');
        el.className = `inline-block px-3 py-1 rounded-full text-sm mr-2 cursor-pointer transition ${isActive ? 'bg-mint-500 text-white' : 'bg-white border border-gray-200 text-gray-600'}`;
        el.textContent = `#${kw}`;
        el.onclick = () => filterByKeyword(kw);
        return el;
    };

    // Add "전체보기" Special Case
    const totalEl = document.createElement('li');
    totalEl.className = `group flex items-center justify-between p-2 px-3 rounded-lg cursor-pointer transition ${currentFilter === '전체보기' ? 'bg-mint-500 text-white font-bold' : 'hover:bg-gray-50 text-gray-600'}`;
    totalEl.innerHTML = `<span class="flex-grow">#전체보기</span>`;
    totalEl.onclick = () => filterByKeyword('전체보기');
    sidebarList.appendChild(totalEl);
    if (mobileList) mobileList.appendChild(createMobileItem('전체보기'));

    keywords.forEach((kw, index) => {
        const isActive = currentFilter === kw;
        const li = document.createElement('li');
        li.className = `group flex items-center justify-between p-2 px-3 rounded-lg cursor-pointer transition ${isActive ? 'bg-mint-100 text-mint-700 font-bold border-l-4 border-mint-500' : 'hover:bg-gray-50 text-gray-600'}`;
        li.setAttribute('draggable', 'true');
        li.dataset.index = index;

        li.innerHTML = `
            <div class="flex items-center gap-2 flex-grow overflow-hidden">
                <span class="text-gray-300 opacity-0 group-hover:opacity-100 transition cursor-grab">⋮⋮</span>
                <span class="text-sm truncate" onclick="event.stopPropagation(); filterByKeyword('${kw}')">#${kw}</span>
            </div>
            <div class="hidden group-hover:flex items-center gap-1 opacity-60 hover:opacity-100 transition" onclick="event.stopPropagation()">
                <button onclick="editKeyword(${index})" class="p-0.5 hover:bg-blue-100 text-blue-500 rounded text-xs px-1" title="수정">✎</button>
                <button onclick="removeKeyword(${index})" class="p-0.5 hover:bg-red-100 text-red-500 rounded text-xs px-1" title="삭제">✕</button>
            </div>
        `;

        // Drag and Drop Events
        li.addEventListener('dragstart', handleDragStart);
        li.addEventListener('dragover', handleDragOver);
        li.addEventListener('dragleave', handleDragLeave);
        li.addEventListener('drop', handleDrop);
        li.addEventListener('dragend', handleDragEnd);

        li.onclick = () => filterByKeyword(kw);
        sidebarList.appendChild(li);

        if (mobileList) mobileList.appendChild(createMobileItem(kw));
    });
}

let dragSrcIndex = null;

function handleDragStart(e) {
    dragSrcIndex = this.dataset.index;
    this.classList.add('opacity-50', 'scale-95');
    e.dataTransfer.effectAllowed = 'move';
}

function handleDragOver(e) {
    if (e.preventDefault) e.preventDefault();
    this.classList.add('bg-mint-50', 'border-t-2', 'border-mint-500');
    return false;
}

function handleDragLeave() {
    this.classList.remove('bg-mint-50', 'border-t-2', 'border-mint-500');
}

function handleDrop(e) {
    if (e.stopPropagation) e.stopPropagation();

    const targetIndex = this.dataset.index;
    if (dragSrcIndex !== targetIndex) {
        // Reorder keywords array
        const draggedItem = keywords.splice(dragSrcIndex, 1)[0];
        keywords.splice(targetIndex, 0, draggedItem);
        saveKeywords();
    }
    return false;
}

function handleDragEnd() {
    this.classList.remove('opacity-50', 'scale-95');
    renderKeywordSidebar(); // Refresh to clean up styles
}

function addNewKeyword() {
    const val = prompt('새로운 주제(과목) 이름을 입력하세요:');
    if (!val) return;
    const trimmed = val.trim();
    if (!trimmed) return;
    if (keywords.includes(trimmed)) return alert('이미 존재하는 주제입니다!');

    keywords.push(trimmed);
    saveKeywords();
}

function filterByKeyword(kw) {
    currentFilter = kw;
    renderKeywordSidebar();
    renderQuestions();
}

function updateQuestionSelect() {
    const select = document.querySelector('#question-form select');
    if (!select) return;
    const currentValue = select.value;
    select.innerHTML = '';

    keywords.forEach(kw => {
        const opt = document.createElement('option');
        opt.value = kw;
        opt.textContent = kw;
        select.appendChild(opt);
    });

    const otherOpt = document.createElement('option');
    otherOpt.value = '기타';
    otherOpt.textContent = '기타';
    select.appendChild(otherOpt);

    if (keywords.includes(currentValue) || currentValue === '기타') {
        select.value = currentValue;
    }
}


function removeKeyword(index) {
    if (!confirm(`'${keywords[index]}' 주제를 삭제하시겠습니까?\n이 주제로 작성된 질문은 '전체보기'에서만 확인할 수 있게 됩니다.`)) return;
    keywords.splice(index, 1);
    saveKeywords();
}

function editKeyword(index) {
    const newVal = prompt('수정할 주제 이름을 입력하세요:', keywords[index]);
    if (newVal === null) return;
    const trimmed = newVal.trim();
    if (!trimmed) return;
    if (keywords.includes(trimmed) && trimmed !== keywords[index]) return alert('이미 존재하는 주제입니다!');

    const oldVal = keywords[index];
    keywords[index] = trimmed;

    questions.forEach(q => {
        if (q.subject === oldVal) q.subject = trimmed;
    });

    if (currentFilter === oldVal) currentFilter = trimmed;

    saveQuestions();
    saveKeywords();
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
