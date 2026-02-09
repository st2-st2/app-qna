// DOM Elements
const modalWrite = document.getElementById('modal-write');
const modalLogin = document.getElementById('modal-login');
const userDisplay = document.getElementById('user-display');

// LocalStorage Keys
const KEY_USERS = 'qna_users';
const KEY_QUESTIONS = 'qna_questions';
const KEY_CURRENT_USER = 'qna_current_user';
const KEY_KEYWORDS = 'qna_keywords';
const KEY_NOTICES = 'qna_notices';

// Animal Personas List
const ANIMAL_PERSONAS = [
    { name: '용감한 사자', emoji: '🦁' }, { name: '지혜로운 올빼미', emoji: '🦉' },
    { name: '빠른 치타', emoji: '🐆' }, { name: '귀여운 판다', emoji: '🐼' },
    { name: '똑똑한 돌고래', emoji: '🐬' }, { name: '부지런한 꿀벌', emoji: '🐝' },
    { name: '행복한 코끼리', emoji: '🐘' }, { name: '깜찍한 토끼', emoji: '🐰' },
    { name: '듬직한 곰', emoji: '🐻' }, { name: '날렵한 여우', emoji: '🦊' },
    { name: '노래하는 새', emoji: '🐦' }, { name: '느긋한 거북이', emoji: '🐢' }
];

// State
let currentUser = null;
let questions = [];
let keywords = []; // Dynamic keyword list
let notices = []; // Dynamic notice list
let currentFilter = '전체보기';

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    loadUser();
    loadQuestions();
    loadKeywords();
    loadNotices();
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

// Image Preview Logic
document.addEventListener('DOMContentLoaded', () => {
    // For Question Modal
    const writeImgInput = document.getElementById('write-image-input');
    const writeImgPreview = document.getElementById('write-image-preview');
    if (writeImgInput) {
        writeImgInput.addEventListener('change', function () {
            handleImagePreview(this, writeImgPreview);
        });
    }

    // For Comment In Detail
    const commentImgInput = document.getElementById('comment-image-input');
    const commentImgPreview = document.getElementById('comment-image-preview');
    if (commentImgInput) {
        commentImgInput.addEventListener('change', function () {
            handleImagePreview(this, commentImgPreview);
        });
    }
});

function handleImagePreview(input, previewContainer) {
    previewContainer.innerHTML = '';
    if (input.files && input.files[0]) {
        const reader = new FileReader();
        reader.onload = function (e) {
            const img = document.createElement('img');
            img.src = e.target.result;
            img.className = 'w-full h-full object-cover rounded-2xl border border-gray-100';

            const removeBtn = document.createElement('button');
            removeBtn.innerHTML = '✕';
            removeBtn.className = 'absolute -top-2 -right-2 bg-red-500 text-white w-6 h-6 rounded-full text-xs flex items-center justify-center shadow-md';
            removeBtn.onclick = (e) => {
                e.preventDefault();
                input.value = '';
                previewContainer.classList.add('hidden');
                previewContainer.innerHTML = '';
            };

            previewContainer.appendChild(img);
            previewContainer.appendChild(removeBtn);
            previewContainer.classList.remove('hidden');
            previewContainer.classList.add('flex');
        };
        reader.readAsDataURL(input.files[0]);
    }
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

// --- Notice Management Logic ---
function loadNotices() {
    const stored = localStorage.getItem(KEY_NOTICES);
    const defaults = [{ id: Date.now(), content: '지식 톡톡에 오신 것을 환영합니다! 😊', date: new Date().toISOString() }];

    if (stored) {
        notices = JSON.parse(stored);
    } else {
        notices = defaults;
        saveNotices();
    }
    renderNotices();
}

function saveNotices() {
    // Sort by date ascending (오름차순)
    notices.sort((a, b) => new Date(a.date) - new Date(b.date));
    localStorage.setItem(KEY_NOTICES, JSON.stringify(notices));
    renderNotices();
}

function renderNotices() {
    const list = document.getElementById('notice-list');
    if (!list) return;
    list.innerHTML = '';

    notices.forEach((notice, index) => {
        const div = document.createElement('div');
        div.className = 'group bg-warm-yellow p-3 px-4 rounded-xl shadow-sm border border-orange-100 relative overflow-hidden transition hover:shadow-md';
        const isTeacher = currentUser && currentUser.role === 'teacher';
        div.innerHTML = `
            <div class="absolute -right-4 -top-4 w-12 h-12 bg-orange-200 rounded-full opacity-30"></div>
            <p class="text-sm text-orange-900 relative z-10 leading-relaxed">${escapeHtml(notice.content)}</p>
            <div class="mt-2 flex justify-between items-center relative z-10">
                <span class="text-[10px] text-orange-400 font-sans">${new Date(notice.date).toLocaleDateString()}</span>
                ${isTeacher ? `
                <div class="hidden group-hover:flex gap-1">
                    <button onclick="editNotice(${index})" class="text-[10px] bg-white/50 px-1.5 py-0.5 rounded text-orange-600 hover:bg-white transition">수정</button>
                    <button onclick="removeNotice(${index})" class="text-[10px] bg-white/50 px-1.5 py-0.5 rounded text-red-500 hover:bg-white transition">삭제</button>
                </div>
                ` : ''}
            </div>
        `;
        list.appendChild(div);
    });
}

function addNotice() {
    if (!currentUser || currentUser.role !== 'teacher') return alert('선생님만 이용할 수 있는 기능입니다.');
    const content = prompt('새로운 공지사항을 입력하세요:');
    if (!content || !content.trim()) return;

    const notice = {
        id: Date.now(),
        content: content.trim(),
        date: new Date().toISOString()
    };
    notices.push(notice);
    saveNotices();
}

function editNotice(index) {
    if (!currentUser || currentUser.role !== 'teacher') return alert('선생님만 이용할 수 있는 기능입니다.');
    const newVal = prompt('공지사항을 수정하세요:', notices[index].content);
    if (newVal === null) return;
    if (!newVal.trim()) return removeNotice(index);

    notices[index].content = newVal.trim();
    saveNotices();
}

function removeNotice(index) {
    if (!currentUser || currentUser.role !== 'teacher') return alert('선생님만 이용할 수 있는 기능입니다.');
    if (!confirm('이 공지사항을 삭제하시겠습니까?')) return;
    notices.splice(index, 1);
    saveNotices();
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



// --- Core Data Logic ---
function loadQuestions() {
    const stored = localStorage.getItem(KEY_QUESTIONS);
    if (stored) {
        questions = JSON.parse(stored);
        renderQuestions();
    }
}

function saveQuestions() {
    localStorage.setItem(KEY_QUESTIONS, JSON.stringify(questions));
    renderQuestions();
}

// Question Submit Handler
document.getElementById('question-form').addEventListener('submit', function (e) {
    e.preventDefault();
    if (!currentUser) return alert('로그인이 필요합니다!');

    const subject = this.querySelector('select').value;
    const title = this.querySelector('input').value.trim();
    const content = this.querySelector('textarea').value.trim();

    if (!title || !content) return alert('제목과 내용을 모두 입력해주세요!');

    const imageInput = document.getElementById('write-image-input');
    const file = imageInput.files[0];

    if (file) {
        const reader = new FileReader();
        reader.onload = function (e) {
            submitQuestion(subject, title, content, e.target.result);
        };
        reader.readAsDataURL(file);
    } else {
        submitQuestion(subject, title, content, null);
    }
});

function submitQuestion(subject, title, content, imageData) {
    const newQuestion = {
        id: Date.now(),
        subject: subject,
        title: title,
        content: content,
        image: imageData, // New: Base64 image data
        user: currentUser.name,
        userAnimal: currentUser.animal,
        timestamp: new Date().toISOString(),
        comments: [],
        reactions: { like: 0, curious: 0, thinking: 0 },
        reactionUsers: { like: [], curious: [], thinking: [] }
    };

    questions.unshift(newQuestion);
    saveQuestions();

    // Reset image preview
    document.getElementById('write-image-input').value = '';
    document.getElementById('write-image-preview').classList.add('hidden');
    document.getElementById('write-image-preview').innerHTML = '';

    closeModals();
}

// Reaction Logic
function toggleReaction(qId, type) {
    if (!currentUser) return alert('로그인이 필요합니다!');

    const qIndex = questions.findIndex(q => q.id === qId);
    if (qIndex === -1) return;

    const q = questions[qIndex];
    if (!q.reactionUsers) {
        q.reactionUsers = { like: [], curious: [], thinking: [] };
        q.reactions = { like: 0, curious: 0, thinking: 0 };
    }

    const userKey = currentUser.name + currentUser.id;
    const userIndex = q.reactionUsers[type].indexOf(userKey);

    if (userIndex === -1) {
        q.reactionUsers[type].push(userKey);
        q.reactions[type]++;
    } else {
        q.reactionUsers[type].splice(userIndex, 1);
        q.reactions[type]--;
    }

    saveQuestions();

    // Update modal if open
    if (currentQuestionId === qId) {
        renderDetail(q);
    }
}

// Resolution Logic
function toggleResolved(qId) {
    if (!currentUser) return alert('로그인이 필요합니다!');

    const qIndex = questions.findIndex(q => q.id === qId);
    if (qIndex === -1) return;

    const q = questions[qIndex];
    if (q.user !== currentUser.name) {
        return alert('질문을 작성한 사람만 "궁금증이 풀렸어요"를 표시할 수 있습니다.');
    }

    q.isResolved = !q.isResolved;
    saveQuestions();

    if (currentQuestionId === qId) {
        renderDetail(q);
    }
}

// --- User Management ---
function loadUser() {
    const storedUser = localStorage.getItem(KEY_CURRENT_USER);
    if (storedUser) {
        currentUser = JSON.parse(storedUser);
        updateUserUI();
    }
}

function checkTeacherMode(val) {
    const pwdArea = document.getElementById('teacher-password-area');
    if (val.trim() === '선생님') {
        pwdArea.classList.remove('hidden');
    } else {
        pwdArea.classList.add('hidden');
    }
}

function handleLogin() {
    const nameInput = document.getElementById('login-name');
    const pwdInput = document.getElementById('login-password');
    const name = nameInput.value.trim();

    if (!name) return alert('이름을 입력해주세요!');

    let role = 'student';
    let animal = ANIMAL_PERSONAS[Math.floor(Math.random() * ANIMAL_PERSONAS.length)];

    if (name === '선생님') {
        if (pwdInput.value !== '2026') {
            return alert('비밀번호가 틀렸습니다! 선생님이 아니신가요?');
        }
        role = 'teacher';
        animal = { name: '관리자 올빼미', emoji: '🦉' };
    }

    currentUser = {
        name: name,
        id: Date.now(),
        animal: animal,
        role: role
    };
    localStorage.setItem(KEY_CURRENT_USER, JSON.stringify(currentUser));

    updateUserUI();
    renderNotices(); // Refresh to hide/show manage buttons
    closeModals();
}

function updateUserUI() {
    if (currentUser) {
        const isTeacher = currentUser.role === 'teacher';
        userDisplay.innerHTML = `
            <div class="flex items-center gap-2 cursor-pointer hover:bg-gray-50 p-2 px-4 rounded-full transition border border-gray-100 shadow-sm bg-white">
                <span class="text-xl">${isTeacher ? '👑' : currentUser.animal.emoji}</span>
                <span class="font-bold ${isTeacher ? 'text-blue-600' : 'text-gray-700'}">
                    ${isTeacher ? '선생님' : currentUser.animal.name}
                </span>
                <span class="text-xs text-gray-300 ml-1">로그아웃</span>
            </div>
        `;
        userDisplay.classList.remove('hidden');

        // Hide/Show Notice Add Button (global)
        const addNoticeBtn = document.querySelector('button[onclick="addNotice()"]');
        if (addNoticeBtn) {
            addNoticeBtn.style.display = isTeacher ? 'block' : 'none';
        }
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
    const animal = q.userAnimal || { name: '비밀 친구', emoji: '❓' };
    const reactions = q.reactions || { like: 0, curious: 0, thinking: 0 };
    const userKey = currentUser ? currentUser.name + currentUser.id : '';

    contentDiv.innerHTML = `
        <div class="flex justify-between items-start mb-6">
            <div class="flex items-center gap-3">
                <div class="w-14 h-14 rounded-full bg-gray-50 flex items-center justify-center text-3xl shadow-inner border border-gray-100">
                    ${animal.emoji}
                </div>
                <div>
                    <div class="text-lg font-bold text-gray-800">${animal.name}</div>
                    <div class="text-sm text-gray-400">${getRelativeTime(q.timestamp)}</div>
                </div>
            </div>
            <span class="bg-mint-100 text-mint-600 px-3 py-1 rounded-full font-bold text-sm">#${q.subject}</span>
        </div>
        
        <h2 class="text-2xl font-bold mb-4 text-gray-900">${escapeHtml(q.title)}</h2>
        ${q.image ? `<div class="mb-6 rounded-2xl overflow-hidden border border-gray-100 shadow-sm"><img src="${q.image}" class="w-full h-auto"></div>` : ''}
        <p class="text-gray-700 text-lg whitespace-pre-wrap leading-relaxed mb-6">${escapeHtml(q.content)}</p>
        
        ${currentUser && currentUser.name === q.user ? `
        <div class="mb-6">
            <button onclick="toggleResolved(${q.id})" class="w-full py-3 rounded-2xl font-bold transition flex items-center justify-center gap-2 ${q.isResolved ? 'bg-green-500 text-white hover:bg-green-600' : 'bg-gray-100 text-gray-600 hover:bg-mint-50 hover:text-mint-600'}">
                ${q.isResolved ? '✅ 궁금증이 해결되었어요!' : '💡 궁금증이 풀렸나요?'}
            </button>
        </div>
        ` : ''}

        <div class="flex items-center gap-6 p-4 bg-gray-50 rounded-2xl justify-center mb-6">
            <button onclick="toggleReaction(${q.id}, 'like')" class="flex flex-col items-center gap-1 group hover:scale-110 transition">
                <span class="text-3xl">${reactions.like > 0 ? '❤️' : '🤍'}</span>
                <span class="text-xs font-bold ${q.reactionUsers && q.reactionUsers.like.includes(userKey) ? 'text-red-500' : 'text-gray-500'}">나도 좋아 ${reactions.like}</span>
            </button>
            <button onclick="toggleReaction(${q.id}, 'curious')" class="flex flex-col items-center gap-1 group hover:scale-110 transition">
                <span class="text-3xl">👀</span>
                <span class="text-xs font-bold ${q.reactionUsers && q.reactionUsers.curious.includes(userKey) ? 'text-blue-500' : 'text-gray-500'}">나도 궁금 ${reactions.curious}</span>
            </button>
            <button onclick="toggleReaction(${q.id}, 'thinking')" class="flex flex-col items-center gap-1 group hover:scale-110 transition">
                <span class="text-3xl">🤔</span>
                <span class="text-xs font-bold ${q.reactionUsers && q.reactionUsers.thinking.includes(userKey) ? 'text-yellow-500' : 'text-gray-500'}">생각 중 ${reactions.thinking}</span>
            </button>
        </div>
    `;

    renderComments(q.comments);
}

function renderComments(comments) {
    const list = document.getElementById('comment-list');
    list.innerHTML = '';

    if (comments.length === 0) {
        list.innerHTML = '<li class="text-center text-gray-400 text-sm py-10 bg-white rounded-xl border border-dashed border-gray-200">아직 친구들의 답변이 없네요. 멋진 생각을 남겨볼까요?</li>';
        return;
    }

    comments.forEach(c => {
        const animal = c.userAnimal || { name: '비밀 친구', emoji: '❓' };
        const li = document.createElement('li');
        li.className = 'flex gap-3 mb-4';
        li.innerHTML = `
            <div class="w-10 h-10 rounded-full bg-white shadow-sm border border-gray-100 flex items-center justify-center text-xl flex-shrink-0">
                ${animal.emoji}
            </div>
            <div class="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex-grow relative">
                <div class="flex justify-between items-center mb-1">
                    <span class="font-bold text-sm text-gray-800">${animal.name}</span>
                    <span class="text-[10px] text-gray-400 font-sans">${getRelativeTime(c.timestamp)}</span>
                </div>
                ${c.image ? `<div class="mb-2 rounded-xl overflow-hidden border border-gray-50"><img src="${c.image}" class="w-full h-auto"></div>` : ''}
                <p class="text-gray-600 text-sm leading-relaxed">${escapeHtml(c.content)}</p>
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

    const imageInput = document.getElementById('comment-image-input');
    const file = imageInput.files[0];

    if (file) {
        const reader = new FileReader();
        reader.onload = function (e) {
            submitComment(qIndex, content, e.target.result);
        };
        reader.readAsDataURL(file);
    } else {
        submitComment(qIndex, content, null);
    }
});

function submitComment(qIndex, content, imageData) {
    const newComment = {
        id: Date.now(),
        user: currentUser.name,
        userAnimal: currentUser.animal,
        content: content,
        image: imageData, // New: Base64 image data
        timestamp: new Date().toISOString()
    };

    questions[qIndex].comments.push(newComment);
    saveQuestions();

    // Reset image preview
    document.getElementById('comment-image-input').value = '';
    document.getElementById('comment-image-preview').classList.add('hidden');
    document.getElementById('comment-image-preview').innerHTML = '';

    const input = document.querySelector('#comment-form input');
    if (input) input.value = '';

    closeModals();
}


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
        const animal = q.userAnimal || { name: '비밀 친구', emoji: '❓' };
        const reactions = q.reactions || { like: 0, curious: 0, thinking: 0 };

        const el = document.createElement('article');
        el.className = 'bg-white rounded-2xl shadow-sm hover:shadow-md transition border border-gray-100 cursor-pointer overflow-hidden';
        el.onclick = () => openDetailModal(q.id);

        el.innerHTML = `
            <div class="p-5">
                <div class="flex justify-between items-center mb-4">
                    <div class="flex items-center gap-3">
                        <div class="w-12 h-12 rounded-full bg-gray-50 flex items-center justify-center text-2xl shadow-inner border border-gray-100">
                            ${animal.emoji}
                        </div>
                        <div>
                            <div class="flex items-center gap-2">
                                <div class="font-bold text-gray-800">${animal.name}</div>
                                ${q.isResolved ? '<span class="bg-green-100 text-green-600 text-[10px] px-2 py-0.5 rounded-full font-bold">✓ 해결됨</span>' : ''}
                            </div>
                            <div class="text-xs text-gray-400 font-sans">${getRelativeTime(q.timestamp)}</div>
                        </div>
                    </div>
                    <span class="inline-block bg-mint-100 text-mint-600 text-xs px-3 py-1 rounded-full font-bold">#${q.subject}</span>
                </div>
                
                <h3 class="text-xl font-bold mb-2 text-gray-900 leading-tight">${escapeHtml(q.title)}</h3>
                <p class="text-gray-600 text-sm line-clamp-3 mb-4 leading-relaxed">${escapeHtml(q.content)}</p>
                
                <div class="flex items-center gap-4 text-xs text-gray-400 border-t border-gray-50 pt-4">
                    <div class="flex items-center gap-1 group" onclick="event.stopPropagation(); toggleReaction(${q.id}, 'like')">
                        <span class="text-lg group-hover:scale-125 transition">❤️</span>
                        <span class="${q.reactionUsers && q.reactionUsers.like.includes(currentUser ? currentUser.name + currentUser.id : '') ? 'text-red-500 font-bold' : ''}">${reactions.like}</span>
                    </div>
                    <div class="flex items-center gap-1 group" onclick="event.stopPropagation(); toggleReaction(${q.id}, 'curious')">
                        <span class="text-lg group-hover:scale-125 transition">👀</span>
                        <span class="${q.reactionUsers && q.reactionUsers.curious.includes(currentUser ? currentUser.name + currentUser.id : '') ? 'text-blue-500 font-bold' : ''}">${reactions.curious}</span>
                    </div>
                    <div class="flex items-center gap-1 group" onclick="event.stopPropagation(); toggleReaction(${q.id}, 'thinking')">
                        <span class="text-lg group-hover:scale-125 transition">🤔</span>
                        <span class="${q.reactionUsers && q.reactionUsers.thinking.includes(currentUser ? currentUser.name + currentUser.id : '') ? 'text-yellow-500 font-bold' : ''}">${reactions.thinking}</span>
                    </div>
                    <div class="ml-auto flex items-center gap-1">
                        <span>💬 댓글 ${q.comments.length}</span>
                    </div>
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
