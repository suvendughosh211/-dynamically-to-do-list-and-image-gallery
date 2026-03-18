// --- AUDIO CONTEXT FOR ALARM ---
let audioCtx;
let alarmIntervalSound;

function initAudio() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
}

function startAlarmSound() {
    initAudio();
    alarmIntervalSound = setInterval(() => {
        if(audioCtx) {
            const osc = audioCtx.createOscillator();
            const gn = audioCtx.createGain();
            osc.connect(gn);
            gn.connect(audioCtx.destination);
            osc.frequency.value = 880; 
            osc.start();
            gn.gain.exponentialRampToValueAtTime(0.00001, audioCtx.currentTime + 0.5);
            osc.stop(audioCtx.currentTime + 0.5);
        }
    }, 600);
}

function stopAlarmSound() {
    if (alarmIntervalSound) {
        clearInterval(alarmIntervalSound);
        alarmIntervalSound = null;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    
    document.body.addEventListener('click', initAudio, { once: true });

    // --- DEMO TASK LIST LOGIC ---
    const demoInput = document.getElementById('demoTaskInput');
    const demoAddBtn = document.getElementById('demoAddBtn');
    const demoList = document.getElementById('demoTaskList');

    function addDemoTask() {
        const text = demoInput.value.trim();
        if (!text) return;
        const li = document.createElement('li');
        li.className = 'demo-task-item';
        li.innerHTML = `<div class="demo-checkbox"></div><div class="demo-text">${text}</div>`;
        const checkbox = li.querySelector('.demo-checkbox');
        checkbox.addEventListener('click', () => {
            if (!li.classList.contains('completed')) {
                li.classList.add('completed');
                checkbox.classList.add('checked');
                checkbox.innerHTML = '<i class="fa-solid fa-check"></i>';
                setTimeout(() => {
                    li.classList.add('fade-out');
                    li.addEventListener('transitionend', () => li.remove());
                }, 800);
            }
        });
        demoList.appendChild(li);
        demoInput.value = '';
    }
    demoAddBtn.addEventListener('click', addDemoTask);
    demoInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') addDemoTask(); });

    // --- GALLERY LOGIC (FILE & URL) ---
    const mainGallery = document.getElementById('mainGallery');
    const modalGallery = document.getElementById('modalGallery');

    // Helper to create gallery item
    function createGalleryItem(src) {
        const div = document.createElement('div');
        div.className = 'gallery-item';
        div.innerHTML = `
            <img src="${src}" alt="Gallery Image" onerror="this.src='https://via.placeholder.com/300?text=Invalid+Image'">
            <button class="delete-img-btn" onclick="this.parentElement.remove()"><i class="fa-solid fa-trash"></i></button>
        `;
        return div;
    }

    // Initialize with placeholders
    function addInitialImages() {
        const urls = [
            'https://images.unsplash.com/photo-1497215728101-856f4ea42174?auto=format&fit=crop&w=300&q=80',
            'https://images.unsplash.com/photo-1484480974693-6ca0a78fb36b?auto=format&fit=crop&w=300&q=80'
        ];
        urls.forEach(url => mainGallery.appendChild(createGalleryItem(url)));
    }
    addInitialImages();

    // 1. Handle File Upload (Main Gallery)
    window.handleFileSelect = function(event) {
        const file = event.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = function(e) {
                const item = createGalleryItem(e.target.result);
                mainGallery.appendChild(item);
                syncModalGallery();
            };
            reader.readAsDataURL(file);
        }
        event.target.value = '';
    }

    // 2. Handle URL Input (Main Gallery)
    window.addImageFromUrl = function() {
        const input = document.getElementById('imgUrlInput');
        const url = input.value.trim();
        if(!url) { alert("Please enter a URL"); return; }
        
        const item = createGalleryItem(url);
        mainGallery.appendChild(item);
        input.value = '';
        syncModalGallery();
    }

    // 3. Handle File Upload (Modal)
    window.handleModalFileSelect = function(event) {
        const file = event.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = function(e) {
                const item = createGalleryItem(e.target.result);
                modalGallery.appendChild(item);
                mainGallery.appendChild(item.cloneNode(true));
            };
            reader.readAsDataURL(file);
        }
        event.target.value = '';
    }

    // 4. Handle URL Input (Modal)
    window.addModalImageFromUrl = function() {
        const input = document.getElementById('modalUrlInput');
        const url = input.value.trim();
        if(!url) { alert("Please enter a URL"); return; }
        
        const item = createGalleryItem(url);
        modalGallery.appendChild(item);
        mainGallery.appendChild(item.cloneNode(true));
        input.value = '';
    }

    function syncModalGallery() {
        if(document.getElementById('gallery-modal').style.display === 'block') {
            modalGallery.innerHTML = '';
            mainGallery.childNodes.forEach(node => {
                if(node.nodeType === 1) modalGallery.appendChild(node.cloneNode(true));
            });
        }
    }

    // --- MODAL LOGIC ---
    window.openModal = function(modalId) {
        document.getElementById(modalId).style.display = 'block';
        if(modalId === 'gallery-modal') syncModalGallery();
    }
    window.closeModal = function(modalId) {
        document.getElementById(modalId).style.display = 'none';
        if(pomoInterval) clearInterval(pomoInterval);
        if(alarmInterval) clearInterval(alarmInterval);
        stopAlarmSound();
    }
    window.onclick = function(event) {
        if (event.target.classList.contains('modal')) {
            event.target.style.display = 'none';
            if(pomoInterval) clearInterval(pomoInterval);
            if(alarmInterval) clearInterval(alarmInterval);
            stopAlarmSound();
        }
    }

    // --- POMODORO LOGIC ---
    let pomoInterval;
    let pomoSecondsTotal = 25 * 60;

    window.updatePomoPreview = function() {
        const m = parseInt(document.getElementById('pomo-min').value) || 0;
        const s = parseInt(document.getElementById('pomo-sec').value) || 0;
        pomoSecondsTotal = (m * 60) + s;
        const display = document.getElementById('pomo-display');
        const preview = document.getElementById('pomo-preview');
        const fmt = (t) => `${Math.floor(t/60)<10?'0'+Math.floor(t/60):Math.floor(t/60)}:${t%60<10?'0'+t%60:t%60}`;
        display.textContent = fmt(pomoSecondsTotal);
        if(preview) preview.textContent = fmt(pomoSecondsTotal);
    }

    window.startTimer = function(displayId) {
        clearInterval(pomoInterval);
        let timeLeft = pomoSecondsTotal;
        const display = document.getElementById(displayId);
        updatePomoPreview();
        pomoInterval = setInterval(() => {
            const m = Math.floor(timeLeft / 60);
            const s = timeLeft % 60;
            display.textContent = `${m < 10 ? '0'+m : m}:${s < 10 ? '0'+s : s}`;
            if (timeLeft <= 0) {
                clearInterval(pomoInterval);
                alert("Pomodoro Complete!");
                resetTimer(displayId);
            }
            timeLeft--;
        }, 1000);
    }

    window.resetTimer = function(displayId) {
        clearInterval(pomoInterval);
        updatePomoPreview();
    }

    // --- SMART ALARM LOGIC ---
    let alarmInterval;
    window.setAlarm = function() {
        const input = document.getElementById('alarm-input').value;
        const countdownBox = document.getElementById('alarm-countdown-box');
        const ringingBox = document.getElementById('alarm-ringing-box');
        const preview = document.getElementById('alarm-preview');
        if(!input) { alert("Select time"); return; }
        
        clearInterval(alarmInterval);
        stopAlarmSound();
        ringingBox.style.display = 'none';
        countdownBox.style.display = 'block';
        preview.textContent = input;

        const now = new Date();
        const alarmTime = new Date();
        const [hours, mins] = input.split(':');
        alarmTime.setHours(hours);
        alarmTime.setMinutes(mins);
        alarmTime.setSeconds(0);
        let diff = alarmTime - now;
        if(diff < 0) diff += 86400000; 

        const countdownDisplay = document.getElementById('alarm-countdown');
        alarmInterval = setInterval(() => {
            diff -= 1000;
            if(diff <= 0) { clearInterval(alarmInterval); triggerAlarm(); return; }
            const h = Math.floor(diff / 3600000);
            const m = Math.floor((diff % 3600000) / 60000);
            const s = Math.floor((diff % 60000) / 1000);
            countdownDisplay.textContent = `${h<10?'0'+h:h}:${m<10?'0'+m:m}:${s<10?'0'+s:s}`;
        }, 1000);
    }

    function triggerAlarm() {
        document.getElementById('alarm-countdown-box').style.display = 'none';
        document.getElementById('alarm-ringing-box').style.display = 'block';
        startAlarmSound();
    }

    window.stopAlarm = function() {
        stopAlarmSound();
        document.getElementById('alarm-ringing-box').style.display = 'none';
        document.getElementById('alarm-countdown-box').style.display = 'none';
        document.getElementById('alarm-preview').textContent = "--:--";
        alert("Alarm stopped.");
    }

    // --- CONTACT FORM ---
    const form = document.getElementById('feedbackForm');
    const validators = [
        { input: document.getElementById('name'), errorId: 'nameError', validate: (v) => v.trim().length > 1 },
        { input: document.getElementById('email'), errorId: 'emailError', validate: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) },
        { input: document.getElementById('message'), errorId: 'messageError', validate: (v) => v.trim().length > 5 }
    ];
    function showError(input, errorId, show) {
        const parent = input.parentElement;
        const errorEl = document.getElementById(errorId);
        if (show) { parent.classList.add('input-error'); errorEl.style.display = 'block'; return false; }
        else { parent.classList.remove('input-error'); errorEl.style.display = 'none'; return true; }
    }
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        let isValid = true;
        validators.forEach(item => { if (!showError(item.input, item.errorId, !item.validate(item.input.value))) isValid = false; });
        if (isValid) {
            const btn = form.querySelector('button');
            const original = btn.innerHTML;
            btn.innerHTML = '<i class="fa-solid fa-check"></i> Sent!';
            btn.style.backgroundColor = '#10B981';
            setTimeout(() => { form.reset(); btn.innerHTML = original; btn.style.backgroundColor = ''; validators.forEach(i => showError(i.input, i.errorId, false)); alert("Thanks!"); }, 2000);
        }
    });
});