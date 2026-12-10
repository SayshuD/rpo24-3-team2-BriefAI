const form = document.getElementById('uploadForm');
const fileInput = document.getElementById('fileInput');
const textInput = document.getElementById('textInput');
const fileNameDisplay = document.getElementById('fileName');
const formCard = document.getElementById('formCard');
const loadingState = document.getElementById('loadingState');
const errorState = document.getElementById('errorState');
const resultState = document.getElementById('resultState');
const resultText = document.getElementById('resultText');
const errorText = document.getElementById('errorText');
const dropZone = document.getElementById('dropZone');
const historyList = document.getElementById('historyList');
const chatInput = document.getElementById('chatInput');

let currentMode = 'file';
let currentSummaryHtml = '';
let originalTextForChat = '';

function formatSummaryToHtml(data) {
    let html = '';

    if (data.theme) {
        html += `<h2>${data.theme}</h2>`;
    }
    if (data.definitions && data.definitions.length > 0) {
        html += `<h3>Définitions</h3><ul>`;
        data.definitions.forEach(item => { html += `<li>${item}</li>`; });
        html += `</ul>`;
    }
    if (data.examples && data.examples.length > 0) {
        html += `<h3>Exemples</h3><ul>`;
        data.examples.forEach(item => { html += `<li>${item}</li>`; });
        html += `</ul>`;
    }
    if (data.conclusions && data.conclusions.length > 0) {
        html += `<h3>Conclusions</h3><ul>`;
        data.conclusions.forEach(item => { html += `<li>${item}</li>`; });
        html += `</ul>`;
    }
    return html;
}

// --- УПРАВЛЕНИЕ ТЕМАМИ ---
function setTheme(themeName, btnElement) {
    document.body.className = themeName;
    localStorage.setItem('briefai_theme', themeName);
    document.querySelectorAll('.theme-btn').forEach(btn => btn.classList.remove('active'));
    btnElement.classList.add('active');
}

window.addEventListener('DOMContentLoaded', () => {
    const savedTheme = localStorage.getItem('briefai_theme') || 'theme-light';
    document.body.className = savedTheme;
    
    document.querySelectorAll('.theme-btn').forEach(btn => {
        if (btn.getAttribute('onclick').includes(savedTheme)) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });
    loadHistory();
});

// --- ИСТОРИЯ ---
function loadHistory() {
    const history = JSON.parse(localStorage.getItem('briefai_history') || '[]');
    if (history.length === 0) {
        historyList.innerHTML = '<p style="color: #64748B; font-size: 14px; text-align: center; margin-top: 20px;">История пуста...</p>';
        return;
    }
    historyList.innerHTML = history.map((item, index) => `
        <div class="history-item" onclick="loadFromHistory(${index})">
            <div class="history-item-title">Конспект #${history.length - index}</div>
            <span class="history-item-date">${item.date}</span>
            <div class="history-item-text">${item.text.replace(/<[^>]*>?/gm, '')}</div>
            <button class="btn-del" onclick="event.stopPropagation(); deleteHistory(${index})">Удалить</button>
        </div>
    `).join('');
}

function saveHistory(htmlText) {
    const history = JSON.parse(localStorage.getItem('briefai_history') || '[]');
    const now = new Date();
    const dateStr = now.toLocaleDateString('ru-RU') + ' ' + now.toLocaleTimeString('ru-RU', {hour: '2-digit', minute:'2-digit'});
    history.unshift({ text: htmlText, date: dateStr });
    if (history.length > 10) history.pop();
    localStorage.setItem('briefai_history', JSON.stringify(history));
    loadHistory();
}

function deleteHistory(index) {
    const history = JSON.parse(localStorage.getItem('briefai_history') || '[]');
    history.splice(index, 1);
    localStorage.setItem('briefai_history', JSON.stringify(history));
    loadHistory();
}

function loadFromHistory(index) {
    const history = JSON.parse(localStorage.getItem('briefai_history') || '[]');
    const item = history[index];
    if (item) {
        currentSummaryHtml = item.text;
        resultText.innerHTML = currentSummaryHtml;
        formCard.style.display = 'none';
        loadingState.style.display = 'none';
        errorState.style.display = 'none';
        resultState.style.display = 'block';
    }
}

// --- РАБОТА С ФОРМОЙ ---
function switchTab(mode) {
    currentMode = mode;
    document.getElementById('tabFile').classList.toggle('active', mode === 'file');
    document.getElementById('tabText').classList.toggle('active', mode === 'text');
    document.getElementById('fileSection').style.display = mode === 'file' ? 'block' : 'none';
    document.getElementById('textSection').style.display = mode === 'text' ? 'block' : 'none';
}

fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
        fileNameDisplay.textContent = "Выбран: " + e.target.files[0].name;
        fileNameDisplay.style.display = 'block';
    }
});

dropZone.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.classList.add('dragover'); });
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('dragover');
    if (e.dataTransfer.files.length > 0) {
        fileInput.files = e.dataTransfer.files;
        fileNameDisplay.textContent = "Выбран: " + e.dataTransfer.files[0].name;
        fileNameDisplay.style.display = 'block';
    }
});

form.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    let formData = new FormData();
    if (currentMode === 'file') {
        if (!fileInput.files.length) return alert('Выберите файл!');
        formData.append('file', fileInput.files[0]);
    } else {
        if (!textInput.value.trim()) return alert('Введите текст!');
        originalTextForChat = textInput.value;
        const blob = new Blob([textInput.value], { type: 'text/plain' });
        formData.append('file', blob, 'text.txt');
    }

    formCard.style.display = 'none';
    loadingState.style.display = 'block';
    errorState.style.display = 'none';
    resultState.style.display = 'none';

    try {
        // ВАЖНО: полный путь к серверу для отдельного фронтенда
        const response = await fetch('http://127.0.0.1:8000/api/summarize', {
            method: 'POST',
            body: formData
        });

        // Если сервер вернул ошибку (400 или 500)
        if (!response.ok) {
            let errorMessage = `Ошибка сервера (${response.status})`;
            try {
                const errorData = await response.json();
                errorMessage = errorData.detail || errorMessage;
            } catch (e) {
                errorMessage = await response.text() || errorMessage;
            }
            throw new Error(errorMessage);
        }

        const data = await response.json();
        
        currentSummaryHtml = formatSummaryToHtml(data);
        resultText.innerHTML = currentSummaryHtml;
        
        if (currentMode === 'file') {
            originalTextForChat = data.original_text || "Текст из файла";
        }
        
        saveHistory(currentSummaryHtml); // Сохраняем в историю ТОЛЬКО если успех

        loadingState.style.display = 'none';
        resultState.style.display = 'block';

    } catch (error) {
        loadingState.style.display = 'none';
        errorState.style.display = 'block';
        errorText.textContent = error.message; // Показываем нормальный текст ошибки
    }
});

// --- ЧАТ ---
async function refineSummary() {
    const request = chatInput.value.trim();
    if (!request) return alert('Напишите, что нужно изменить!');
    if (!currentSummaryHtml) return alert('Сначала сгенерируйте конспект!');
    
    const textToRefine = originalTextForChat || resultText.innerText;

    chatInput.disabled = true;
    const originalBtnText = document.querySelector('.btn-chat').innerText;
    document.querySelector('.btn-chat').innerText = '...';
    
    try {
        // ВАЖНО: полный путь к серверу для отдельного фронтенда
        const response = await fetch('http://127.0.0.1:8000/api/refine', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                original_text: textToRefine,
                user_request: request
            })
        });

        if (!response.ok) throw new Error('Ошибка сервера');

        const data = await response.json();
        
        if (data.error) throw new Error(data.error);
        
        currentSummaryHtml = formatSummaryToHtml(data);
        resultText.innerHTML = currentSummaryHtml;
        
        saveHistory(currentSummaryHtml);
        chatInput.value = '';

    } catch (error) {
        alert('Ошибка: ' + error.message);
    } finally {
        chatInput.disabled = false;
        document.querySelector('.btn-chat').innerText = originalBtnText;
    }
}

// --- ДЕЙСТВИЯ ---
function copyText() {
    navigator.clipboard.writeText(resultText.innerText).then(() => {
        alert('Текст скопирован в буфер обмена!');
    });
}

function downloadTxt() {
    const cleanText = resultText.innerText;
    const blob = new Blob([cleanText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'konspekt.txt';
    a.click();
    URL.revokeObjectURL(url);
}

function downloadDocx() {
    if (typeof docx === 'undefined') return alert('Библиотека загружается, подождите...');
    const { Document, Packer, Paragraph, TextRun } = docx;
    const text = resultText.innerText;
    const paragraphs = text.split('\n').map(line => new Paragraph({ children: [new TextRun(line)], spacing: { after: 200 } }));
    const doc = new Document({ sections: [{ children: paragraphs }] });
    Packer.toBlob(doc).then(blob => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'konspekt.docx';
        a.click();
        URL.revokeObjectURL(url);
    });
}

function downloadPdf() {
    const element = document.getElementById('resultText');
    const opt = {
        margin: 10, filename: 'konspekt.pdf',
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, scrollY: 0 },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
        pagebreak: { mode: ['avoid-all', 'css', 'legacy'] }
    };
    html2pdf().set(opt).from(element).save();
}

function resetForm() {
    form.reset();
    fileNameDisplay.style.display = 'none';
    textInput.value = '';
    formCard.style.display = 'block';
    loadingState.style.display = 'none';
    errorState.style.display = 'none';
    resultState.style.display = 'none';
    originalTextForChat = '';
    loadHistory();
}