let currentUser = null;
let currentArea = null;
let currentChar = null;
let selectedGrade = '1A';
let activeIslandId = 'all';

// Load Library Data from LocalStorage if available
const CUSTOM_LIB_KEY = 'characterQuest_customLibrary';
function loadLibrary() {
    const saved = localStorage.getItem(CUSTOM_LIB_KEY);
    if (saved) {
        const customChars = JSON.parse(saved);
        libraryData.characters = { ...libraryData.characters, ...customChars };
    }
}
loadLibrary();

// Drawing State... (existing unchanged code)
let isDrawing = false;
let ctx = null;
let currentTool = 'brush';
let currentColor = '#000000';

const STORAGE_PREFIX = 'characterQuest_user_';
const USERLIST_KEY = 'characterQuest_allStudentNames';

document.addEventListener('DOMContentLoaded', () => {
    loadSession();
    initCanvas();
    // Populate form selects
    const compSelect = document.getElementById('edit-comp-input');
    if (compSelect) {
        libraryData.components.forEach(c => {
            const opt = document.createElement('option');
            opt.value = c.id; opt.innerText = `${c.symbol} ${c.name}`;
            compSelect.appendChild(opt);
        });
    }
    const gradeSelect = document.getElementById('edit-grade-input');
    if (gradeSelect) {
        libraryData.grades.forEach(g => {
            const opt = document.createElement('option');
            opt.value = g.id; opt.innerText = g.name;
            gradeSelect.appendChild(opt);
        });
    }
});

function loadSession() {
    const activeUserId = sessionStorage.getItem('characterQuestCurrentUserId');
    if (activeUserId === 'teacher') {
        currentUser = { name: '導師', role: 'teacher', id: 'teacher' };
        showDashboard();
    } else if (activeUserId) {
        const saved = localStorage.getItem(STORAGE_PREFIX + activeUserId);
        if (saved) {
            currentUser = JSON.parse(saved);
            selectedGrade = currentUser.grade || '1A';
            showDashboard();
        }
    }
}

function selectGrade(grade, btn) {
    selectedGrade = grade;
    document.querySelectorAll('.btn-grade').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
}

function login(role) {
    const nameInput = document.getElementById('usernameInput').value.trim();
    const name = nameInput || '匿名冒險者';
    
    if (role === 'teacher') {
        document.getElementById('password-modal').style.display = 'flex';
        document.getElementById('teacher-pwd-input').focus();
        return;
    }

    let savedUser = localStorage.getItem(STORAGE_PREFIX + name);
    if (savedUser) {
        currentUser = JSON.parse(savedUser);
        currentUser.grade = selectedGrade;
    } else {
        currentUser = {
            name: name, role: 'student', grade: selectedGrade,
            level: 1, xp: 0, mastered: [], drawings: {}, lastActive: Date.now()
        };
        saveUser();
        addToUserList(name);
    }
    sessionStorage.setItem('characterQuestCurrentUserId', name);
    showDashboard();
}

function checkTeacherPassword() {
    const pwd = document.getElementById('teacher-pwd-input').value;
    if (pwd === '123') {
        sessionStorage.setItem('characterQuestCurrentUserId', 'teacher');
        currentUser = { name: '導師', role: 'teacher', id: 'teacher' };
        closePasswordModal();
        showDashboard();
    } else {
        alert('密碼錯誤！');
        document.getElementById('teacher-pwd-input').value = '';
    }
}

function closePasswordModal() {
    document.getElementById('password-modal').style.display = 'none';
    document.getElementById('teacher-pwd-input').value = '';
}

function addToUserList(name) {
    let list = JSON.parse(localStorage.getItem(USERLIST_KEY) || '[]');
    if (!list.includes(name)) {
        list.push(name);
        localStorage.setItem(USERLIST_KEY, JSON.stringify(list));
    }
}

function logout() { sessionStorage.removeItem('characterQuestCurrentUserId'); currentUser = null; location.reload(); }
function saveUser() { if (currentUser && currentUser.role === 'student') { localStorage.setItem(STORAGE_PREFIX + currentUser.name, JSON.stringify(currentUser)); } }

function showDashboard() {
    document.getElementById('login-screen').classList.remove('active');
    document.getElementById('navbar').style.display = 'flex';
    document.getElementById('userName').innerText = `${currentUser.name} (${selectedGrade})`;
    if (currentUser.role === 'teacher') { showScreen('teacher-screen'); renderTeacherDashboard(); }
    else { updateStats(); showScreen('map-screen'); renderMap(); }
}

function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    const el = document.getElementById(screenId);
    if (el) el.classList.add('active');
}

function updateStats() {
    document.getElementById('user-level').innerText = currentUser.level;
    document.getElementById('user-xp').innerText = `${currentUser.xp} / ${currentUser.level * 100}`;
}

function renderMap() {
    const mapContainer = document.getElementById('area-map');
    if (!mapContainer) return;
    mapContainer.innerHTML = '';
    libraryData.components.forEach(comp => {
        const wordsInGrade = Object.keys(libraryData.characters).filter(char => {
            const data = libraryData.characters[char];
            return data.comp === comp.id && data.grade === currentUser.grade;
        });
        if (wordsInGrade.length === 0 && comp.id !== 'extra') return;
        const card = document.createElement('div');
        card.className = `area-card`;
        card.innerHTML = `<div class="area-img" style="background-color: ${comp.color}; opacity: 0.6"></div>
            <div class="area-info"><div class="area-title">${comp.symbol} ${comp.name}</div>
            <p style="font-size: 0.85rem; color: #94a3b8;">${comp.meaning}</p>
            <p style="font-size: 0.8rem; color: var(--text-gold); margin-top: 5px;">本學期共 ${wordsInGrade.length} 字</p></div>`;
        card.onclick = () => showLibrary(comp);
        mapContainer.appendChild(card);
    });
}

function showLibrary(area) {
    currentArea = area;
    showScreen('library-screen');
    document.getElementById('area-title-display').innerText = `${area.symbol} ${area.name}`;
    const charList = document.getElementById('char-list');
    charList.innerHTML = '';
    const availableChars = Object.keys(libraryData.characters).filter(char => {
        const data = libraryData.characters[char];
        return data.comp === area.id && data.grade === currentUser.grade;
    });
    availableChars.forEach(char => {
        const isMastered = currentUser.mastered.includes(char);
        const card = document.createElement('div');
        card.className = 'character-card';
        if (isMastered) card.style.borderColor = 'var(--primary-color)';
        card.innerHTML = `<div class="char-glyph">${char}</div><div style="font-size: 0.8rem; color: #94a3b8;">${isMastered ? '✅ 已掌握' : '未學習'}</div>`;
        card.onclick = () => openCharModal(char);
        charList.appendChild(card);
    });
}

function openCharModal(char) {
    currentChar = char;
    const modal = document.getElementById('char-modal');
    const body = document.getElementById('modal-body');
    const data = libraryData.characters[char];
    const isMastered = currentUser.mastered.includes(char);

    body.innerHTML = `
        <div style="display: flex; gap: 2rem; align-items: start;">
            <div style="flex: 1; text-align: center;">
                <div style="font-size: 6rem; color: var(--text-gold); line-height: 1; margin-bottom: 0.5rem;">${char}</div>
                <div style="font-size: 1.8rem; color: #94a3b8; font-weight: bold; margin-bottom: 1.5rem;">[ ${data.zhuyin} ]</div>
                ${data.image ? `<div class="char-illustration-container"><img src="${data.image}" class="char-illustration"></div>` : 
                `<div class="char-illustration-placeholder">繪本插圖陸續增加中...</div>`}
            </div>
            <div style="flex: 1.5;">
                <div class="mnemonic-container" style="grid-template-columns: 1fr;">
                    <div class="mnemonic-box box-logic" style="margin-bottom: 1rem;">
                        <div class="box-label">💡 部件大奧祕 (字理)</div>
                        <div class="box-content">${data.logic || "這是一個特別的合體字！"}</div>
                    </div>
                    <div class="mnemonic-box box-story">
                        <div class="box-label">📖 識字小故事</div>
                        <div class="box-content">${data.story || "相傳在古老的文字森林中..."}</div>
                    </div>
                </div>

                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-top: 1.5rem;">
                    <div style="background: rgba(34, 197, 94, 0.1); padding: 1.2rem; border-radius: 12px; border: 1px solid rgba(34, 197, 94, 0.2);">
                        <h3 style="color: #4ade80; margin-bottom: 0.5rem; font-size: 1rem;">🍎 造詞小天地</h3>
                        <p style="font-size: 1.1rem; line-height: 1.6;">${Array.isArray(data.phrases) ? data.phrases.join('、') : data.phrases}</p>
                    </div>
                    <div style="background: rgba(59, 130, 246, 0.1); padding: 1.2rem; border-radius: 12px; border: 1px solid rgba(59, 130, 246, 0.2);">
                        <h3 style="color: #60a5fa; margin-bottom: 0.5rem; font-size: 1rem;">✍️ 造句練習場</h3>
                        <p style="font-size: 1.1rem; line-height: 1.6;">${data.sentence}</p>
                    </div>
                </div>

                <div style="background: rgba(0,0,0,0.2); padding: 1rem; border-radius: 10px; margin-top: 1rem; text-align: center;">
                    <p><strong style="color: var(--text-gold);">他的意思是：</strong>${data.definition}</p>
                </div>

                <div style="text-align: center; margin-top: 1.5rem; display: flex; gap: 10px; justify-content: center;">
                    <button class="btn" onclick="masterCharacter('${char}')" style="margin: 0;">${isMastered ? '再挑戰測驗' : '接受挑戰 (+20 XP)'}</button>
                    ${isMastered ? `<button class="btn btn-secondary" onclick="startDrawing('${char}')" style="margin: 0;">🎨 裝飾島嶼</button>` : ''}
                </div>
            </div>
        </div>
    `;
    modal.style.display = 'flex';
}

function closeModal() { document.getElementById('char-modal').style.display = 'none'; }
function masterCharacter(char) { if (!currentUser.mastered.includes(char)) startQuiz(char); else closeModal(); }

function startQuiz(char) {
    currentChar = char; const charData = libraryData.characters[char]; closeModal();
    const modal = document.getElementById('quiz-modal');
    document.getElementById('quiz-question-title').innerText = `「${char}」的小故事告訴我們，它的意思是？`;
    document.getElementById('quiz-feedback').innerText = '';
    const optionsDiv = document.getElementById('quiz-options'); optionsDiv.innerHTML = '';
    modal.style.display = 'flex';

    const correctDef = charData.definition;
    let allDefs = Object.values(libraryData.characters).map(c => c.definition).filter(d => d !== correctDef);
    allDefs = [...new Set(allDefs)].sort(() => 0.5 - Math.random()).slice(0, 3);
    const options = [correctDef, ...allDefs].sort(() => 0.5 - Math.random());

    options.forEach(opt => {
        const btn = document.createElement('div'); btn.className = 'quiz-option'; btn.innerText = opt;
        btn.onclick = () => {
            if (opt === correctDef) {
                btn.classList.add('correct');
                document.getElementById('quiz-feedback').innerText = '✨ 太棒了！你完美掌握了這個字！';
                setTimeout(() => { 
                    modal.style.display = 'none'; 
                    if (!currentUser.mastered.includes(char)) { currentUser.mastered.push(char); gainXP(20); }
                    showLibrary(currentArea);
                }, 1500);
            } else {
                btn.classList.add('incorrect');
                document.getElementById('quiz-feedback').innerText = `❌ 不太對喔，回想一下：${charData.logic}`;
                setTimeout(() => startQuiz(char), 2000);
            }
        };
        optionsDiv.appendChild(btn);
    });
}

// Teacher System Functions
function showTeacherSection(sec) {
    document.getElementById('teacher-stats-section').style.display = sec === 'stats' ? 'block' : 'none';
    document.getElementById('teacher-library-section').style.display = sec === 'library' ? 'block' : 'none';
    if (sec === 'library') renderLibraryManager();
}

function renderTeacherDashboard() {
    const tbody = document.getElementById('student-table-body'); if (!tbody) return; tbody.innerHTML = '';
    const names = JSON.parse(localStorage.getItem(USERLIST_KEY) || '[]');
    names.forEach(name => {
        const s = JSON.parse(localStorage.getItem(STORAGE_PREFIX + name));
        if (s) {
            const tr = document.createElement('tr');
            tr.innerHTML = `<td style="padding: 1rem;">${s.name} (${s.grade})</td><td>Lvl ${s.level}</td><td>${s.xp}</td><td>${s.mastered.length} 字</td><td>穩定成長</td>`;
            tbody.appendChild(tr);
        }
    });
}

function renderLibraryManager() {
    const list = document.getElementById('library-manager-list');
    const search = document.getElementById('libSearchInput').value.toLowerCase();
    list.innerHTML = '';
    
    Object.keys(libraryData.characters).forEach(char => {
        if (char.includes(search)) {
            const data = libraryData.characters[char];
            const div = document.createElement('div');
            div.className = 'lib-manage-card';
            div.innerHTML = `<div style="font-size: 1.5rem; font-weight: bold;">${char}</div>
                <div style="font-size: 0.8rem; color: #94a3b8;">${data.zhuyin}</div>
                <div style="margin-top: 5px;">
                    <button class="btn-sm" onclick="openEditModal('${char}')">編輯</button>
                </div>`;
            list.appendChild(div);
        }
    });
}

function openEditModal(char) {
    const modal = document.getElementById('edit-modal');
    const form = document.getElementById('edit-char-form');
    const title = document.getElementById('edit-modal-title');
    const delBtn = document.getElementById('delete-char-btn');
    
    form.reset();
    if (char) {
        title.innerText = `編輯生字：${char}`;
        const d = libraryData.characters[char];
        form.char.value = char;
        form.char.readOnly = true;
        form.zhuyin.value = d.zhuyin;
        form.comp.value = d.comp;
        form.grade.value = d.grade;
        form.definition.value = d.definition;
        form.logic.value = d.logic || '';
        form.story.value = d.story || '';
        form.breakdown.value = (d.breakdown || []).join(',');
        form.phrases.value = (Array.isArray(d.phrases) ? d.phrases : [d.phrases]).join(',');
        form.sentence.value = d.sentence;
        form.image.value = d.image || '';
        delBtn.style.display = 'inline-block';
        delBtn.onclick = () => deleteCharacter(char);
    } else {
        title.innerText = '新增生字';
        form.char.readOnly = false;
        delBtn.style.display = 'none';
    }
    modal.style.display = 'flex';
}

function closeEditModal() { document.getElementById('edit-modal').style.display = 'none'; }

function saveCharacterEdit(e) {
    e.preventDefault();
    const fd = new FormData(e.target);
    const char = fd.get('char');
    const newCharData = {
        grade: fd.get('grade'),
        zhuyin: fd.get('zhuyin'),
        comp: fd.get('comp'),
        definition: fd.get('definition'),
        phrases: fd.get('phrases').split(','),
        sentence: fd.get('sentence'),
        breakdown: fd.get('breakdown').split(','),
        logic: fd.get('logic'),
        story: fd.get('story'),
        image: fd.get('image')
    };

    libraryData.characters[char] = newCharData;
    
    // Save to LocalStorage
    saveLibraryToLocal();
    closeEditModal();
    renderLibraryManager();
    alert('儲存成功！');
}

function deleteCharacter(char) {
    if (confirm(`確定要刪除「${char}」嗎？`)) {
        delete libraryData.characters[char];
        saveLibraryToLocal();
        closeEditModal();
        renderLibraryManager();
    }
}

function saveLibraryToLocal() {
    const customOnly = {};
    // Optional: only save diffs, but for simplicity we save the modified library state
    localStorage.setItem(CUSTOM_LIB_KEY, JSON.stringify(libraryData.characters));
}

function exportLibraryData() {
    const code = `const updatedCharacters = ${JSON.stringify(libraryData.characters, null, 2)};`;
    const blob = new Blob([code], { type: 'text/javascript' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'updated_characters_data.js';
    a.click();
    alert('已產出更新代碼檔案。您可以下載後將內容貼入 data.js 的 characters 部分。');
}

// Island & Atmosphere Logic ... (unchanged)
function showIsland() { showScreen('island-screen'); activeIslandId = 'all'; renderIslandSidebar(); renderIsland(); }

function renderIslandSidebar() {
    const nav = document.getElementById('island-navigator'); if (!nav) return; nav.innerHTML = '';
    const allItem = document.createElement('div');
    allItem.className = `nav-item ${activeIslandId === 'all' ? 'active' : ''}`;
    allItem.innerHTML = `<span class="nav-symbol">🌍</span> 傳說大陸`;
    allItem.onclick = () => { activeIslandId = 'all'; renderIslandSidebar(); renderIsland(); };
    nav.appendChild(allItem);

    libraryData.components.forEach(comp => {
        const masteredInComp = currentUser.mastered.filter(char => libraryData.characters[char]?.comp === comp.id);
        if (masteredInComp.length === 0) return;
        const item = document.createElement('div');
        item.className = `nav-item ${activeIslandId === comp.id ? 'active' : ''}`;
        item.innerHTML = `<span class="nav-symbol">${comp.symbol}</span> ${comp.symbol}部小島`;
        item.onclick = () => { activeIslandId = comp.id; renderIslandSidebar(); renderIsland(); };
        nav.appendChild(item);
    });
}

function renderIsland() {
    const base = document.getElementById('island-base');
    const screen = document.getElementById('island-screen');
    const atmosphere = document.getElementById('island-atmosphere');
    if (!base) return;
    base.innerHTML = ''; atmosphere.innerHTML = '';
    
    screen.className = 'screen active'; 
    base.className = 'island-base';

    if (activeIslandId === 'all') {
        screen.classList.add('theme-all-island');
        document.getElementById('island-title').innerText = '黃金傳說大陸';
    } else {
        const comp = libraryData.components.find(c => c.id === activeIslandId);
        document.getElementById('island-title').innerText = `${comp.symbol}部小島`;
        base.classList.add(comp.id === 'water' ? 'water' : comp.id === 'wood' ? 'wood' : comp.id === 'sun' ? 'sun' : '');
        screen.classList.add(`theme-${comp.id === 'water'?'water':comp.id === 'wood'?'wood':comp.id === 'sun'?'sun':'person'}-island`);
        applyAtmosphere(comp.id, atmosphere);
    }

    const charsToDisplay = Object.keys(currentUser.drawings).filter(char => 
        activeIslandId === 'all' || libraryData.characters[char]?.comp === activeIslandId
    );

    charsToDisplay.forEach(char => {
        const obj = document.createElement('div'); obj.className = 'island-object';
        obj.style.left = `${15 + Math.random() * 70}%`; obj.style.top = `${15 + Math.random() * 60}%`;
        obj.innerHTML = `<img src="${currentUser.drawings[char]}" class="stamped-img"><div class="stamped-char">${char}</div>`;
        obj.onclick = () => openCharModal(char);
        base.appendChild(obj);
    });
}

function applyAtmosphere(type, container) {
    if (type === 'water') {
        for(let i=0; i<15; i++) {
            const b = document.createElement('div'); b.className = 'bubble';
            const size = 10 + Math.random() * 20;
            b.style.width = b.style.height = `${size}px`;
            b.style.left = `${Math.random() * 100}%`;
            b.style.animationDelay = `${Math.random() * 4}s`;
            container.appendChild(b);
        }
    } else if (type === 'wood') {
        for(let i=0; i<12; i++) {
            const l = document.createElement('div'); l.className = 'leaf';
            l.style.left = `${Math.random() * 100}%`;
            l.style.animationDelay = `${Math.random() * 6}s`;
            container.appendChild(l);
        }
    } else if (type === 'sun') {
        const r = document.createElement('div'); r.className = 'sunray';
        container.appendChild(r);
    }
}

// Drawing logic
function initCanvas() {
    const canvas = document.getElementById('drawing-canvas'); if (!canvas) return; ctx = canvas.getContext('2d');
    canvas.addEventListener('mousedown', (e) => { isDrawing = true; paint(e); });
    canvas.addEventListener('mousemove', paint);
    canvas.addEventListener('mouseup', () => { isDrawing = false; ctx.beginPath(); });
}
function startDrawing(char) { currentChar = char; closeModal(); showScreen('drawing-screen'); clearCanvas(); }
function paint(e) { if (!isDrawing) return; const rect = e.target.getBoundingClientRect(); const x = e.clientX - rect.left; const y = e.clientY - rect.top; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.strokeStyle = currentTool === 'eraser' ? 'white' : currentColor; if(currentTool==='eraser') ctx.lineWidth = 20; ctx.lineTo(x, y); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, y); }
function setTool(tool) { currentTool = tool; document.querySelectorAll('.tool-item').forEach(i => i.classList.remove('active')); document.getElementById(`tool-${tool}`).classList.add('active'); }
function setColor(color) { currentColor = color; currentTool = 'brush'; setTool('brush'); }
function clearCanvas() { ctx.fillStyle = 'white'; ctx.fillRect(0, 0, 800, 600); }
function saveDrawing() { currentUser.drawings[currentChar] = document.getElementById('drawing-canvas').toDataURL(); gainXP(30); saveUser(); showIsland(); }
function gainXP(amount) { currentUser.xp += amount; if (currentUser.xp >= currentUser.level * 100) { currentUser.xp -= currentUser.level * 100; currentUser.level++; } saveUser(); updateStats(); }
