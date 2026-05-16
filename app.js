let appData = null;
let currentCourse = null;
let currentUnit = null;
let currentWordIndex = 0;
let currentReviewWord = null;
let dictationQuestions = [];
let currentDictationIndex = 0;
let dictationScore = 0;
let dictationResults = [];
let studyStartTime = Date.now();

const MASTERY_LEVELS = ['不认识', '模糊', '认识', '熟练'];

async function loadData() {
    const response = await fetch('/api/data');
    appData = await response.json();
    initializeApp();
}

async function saveData() {
    await fetch('/api/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(appData)
    });
}

function initializeApp() {
    updateStats();
    renderCourses();
    renderReviewQueue();
    renderProgress();
    setupTabs();
    checkStreak();
    startStudyTimer();
}

function setupTabs() {
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const tab = btn.dataset.tab;
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
            btn.classList.add('active');
            document.getElementById(tab).classList.add('active');
            
            if (tab === 'review') renderReviewQueue();
            if (tab === 'progress') renderProgress();
        });
    });
}

function getDateDaysAgo(days) {
    const date = new Date();
    date.setDate(date.getDate() - days);
    return date.toISOString().split('T')[0];
}

function calculateStreak() {
    const dailyReviews = appData.learningStats.dailyReviews || {};
    const reviewDates = Object.keys(dailyReviews).filter(date => dailyReviews[date] > 0).sort().reverse();
    
    if (reviewDates.length === 0) {
        return 0;
    }
    
    const today = new Date().toISOString().split('T')[0];
    const yesterday = getDateDaysAgo(1);
    
    let streak = 0;
    let daysAgo = 0;
    
    while (true) {
        const checkDate = getDateDaysAgo(daysAgo);
        if (dailyReviews[checkDate] && dailyReviews[checkDate] > 0) {
            streak++;
            daysAgo++;
        } else {
            break;
        }
    }
    
    return streak;
}

function checkStreak() {
    const today = new Date().toISOString().split('T')[0];
    const lastStudy = appData.learningStats.lastStudyDate;
    
    if (lastStudy !== today) {
        appData.learningStats.lastStudyDate = today;
        if (!appData.learningStats.dailyReviews[today]) {
            appData.learningStats.dailyReviews[today] = 0;
        }
        saveData();
    }
    
    appData.learningStats.streak = calculateStreak();
    saveData();
}

function startStudyTimer() {
    studyStartTime = Date.now();
    setInterval(() => {
        const elapsed = Math.floor((Date.now() - studyStartTime) / 60000);
        if (elapsed > 0 && elapsed % 5 === 0) {
            appData.learningStats.totalStudyTime += 5;
            saveData();
            updateStats();
        }
    }, 60000);
}

function updateStats() {
    document.getElementById('streak').textContent = appData.learningStats.streak;
    document.getElementById('studyTime').textContent = appData.learningStats.totalStudyTime;
    
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('todayReviews').textContent = appData.learningStats.dailyReviews[today] || 0;
}

function renderCourses() {
    const container = document.getElementById('courseButtons');
    container.innerHTML = '';
    
    Object.entries(appData.courses).forEach(([key, course]) => {
        const btn = document.createElement('button');
        btn.className = 'course-btn';
        btn.textContent = course.name;
        btn.onclick = () => selectCourse(key);
        container.appendChild(btn);
    });
}

function selectCourse(courseKey) {
    currentCourse = courseKey;
    renderUnits();
}

function renderUnits() {
    document.querySelector('.course-selector').style.display = 'none';
    document.getElementById('unitList').style.display = 'block';
    document.getElementById('wordStudy').style.display = 'none';
    
    const container = document.getElementById('unitList');
    const course = appData.courses[currentCourse];
    
    container.innerHTML = `
        <button class="back-btn" onclick="backToCourses()">← 返回课程选择</button>
        <h2>${course.name} - 单元列表</h2>
    `;
    
    course.units.forEach((unit, index) => {
        const totalWords = unit.words.length;
        const studiedWords = unit.words.filter(w => 
            appData.wordProgress[`${currentCourse}-${w.id}`]
        ).length;
        
        const div = document.createElement('div');
        div.className = 'unit-item';
        div.innerHTML = `
            <h3>${unit.name}</h3>
            <p>单词数: ${studiedWords}/${totalWords}</p>
        `;
        div.onclick = () => selectUnit(index);
        container.appendChild(div);
    });
}

function backToCourses() {
    currentCourse = null;
    currentUnit = null;
    document.querySelector('.course-selector').style.display = 'block';
    document.getElementById('unitList').style.display = 'none';
    document.getElementById('wordStudy').style.display = 'none';
}

function selectUnit(unitIndex) {
    currentUnit = unitIndex;
    currentWordIndex = 0;
    renderWordStudy();
}

function renderWordStudy() {
    document.getElementById('unitList').style.display = 'none';
    document.getElementById('wordStudy').style.display = 'block';
    
    const course = appData.courses[currentCourse];
    const unit = course.units[currentUnit];
    const word = unit.words[currentWordIndex];
    const wordKey = `${currentCourse}-${word.id}`;
    const progress = appData.wordProgress[wordKey] || null;
    
    const container = document.getElementById('wordStudy');
    container.innerHTML = `
        <div class="word-nav">
            <button class="btn" onclick="backToUnits()">← 返回单元</button>
            <span class="word-progress">${currentWordIndex + 1} / ${unit.words.length}</span>
            <button class="btn" onclick="nextWord()" ${currentWordIndex >= unit.words.length - 1 ? 'disabled' : ''}>下一个 →</button>
        </div>
        <div class="word-card">
            <h2>${word.word}</h2>
            <p class="phonetic">${word.phonetic}</p>
            <p class="meaning">${word.meaning}</p>
            <p class="example">例句: ${word.example}</p>
            ${progress ? `<p style="margin-top:15px;color:#667eea;">当前掌握程度: ${MASTERY_LEVELS[progress.mastery]}</p>` : '<p style="margin-top:15px;color:#999;">尚未学习</p>'}
        </div>
        <div class="mastery-buttons">
            <button class="mastery-btn level-0" onclick="rateWord(${currentWordIndex}, 0)">❌ 不认识</button>
            <button class="mastery-btn level-1" onclick="rateWord(${currentWordIndex}, 1)">⚠️ 模糊</button>
            <button class="mastery-btn level-2" onclick="rateWord(${currentWordIndex}, 2)">💡 认识</button>
            <button class="mastery-btn level-3" onclick="rateWord(${currentWordIndex}, 3)">✅ 熟练</button>
        </div>
    `;
}

function backToUnits() {
    document.getElementById('wordStudy').style.display = 'none';
    renderUnits();
}

function nextWord() {
    const course = appData.courses[currentCourse];
    const unit = course.units[currentUnit];
    if (currentWordIndex < unit.words.length - 1) {
        currentWordIndex++;
        renderWordStudy();
    }
}

function masteryToQuality(mastery) {
    const qualityMap = [1, 2, 3, 5];
    return qualityMap[mastery] || 1;
}

function rateWord(wordIndex, mastery) {
    const course = appData.courses[currentCourse];
    const unit = course.units[currentUnit];
    const word = unit.words[wordIndex];
    const wordKey = `${currentCourse}-${word.id}`;
    
    let progress = appData.wordProgress[wordKey];
    if (!progress) {
        progress = {
            easinessFactor: 2.5,
            intervalDays: 0,
            repetitions: 0,
            nextReview: null,
            mastery: mastery,
            lastReview: null
        };
    } else {
        progress.mastery = mastery;
    }
    
    const quality = masteryToQuality(mastery);
    progress = calculateSM2(progress, quality);
    
    appData.wordProgress[wordKey] = progress;
    saveData();
    
    if (mastery >= 2) {
        const today = new Date().toISOString().split('T')[0];
        if (!appData.learningStats.dailyReviews[today]) {
            appData.learningStats.dailyReviews[today] = 0;
        }
        appData.learningStats.dailyReviews[today]++;
        saveData();
        updateStats();
    }
    
    if (wordIndex < unit.words.length - 1) {
        currentWordIndex++;
        renderWordStudy();
    } else {
        renderWordStudy();
    }
}

function calculateSM2(progress, quality) {
    let { easinessFactor, intervalDays, repetitions } = progress;
    
    if (quality >= 3) {
        if (repetitions === 0) {
            intervalDays = 1;
        } else if (repetitions === 1) {
            intervalDays = 6;
        } else {
            intervalDays = Math.round(intervalDays * easinessFactor);
        }
        repetitions++;
    } else {
        repetitions = 0;
        intervalDays = 1;
    }
    
    easinessFactor = easinessFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
    if (easinessFactor < 1.3) easinessFactor = 1.3;
    
    const nextReview = new Date();
    nextReview.setDate(nextReview.getDate() + intervalDays);
    
    return {
        easinessFactor,
        intervalDays,
        repetitions,
        nextReview: nextReview.toISOString().split('T')[0],
        mastery: progress.mastery,
        lastReview: new Date().toISOString().split('T')[0]
    };
}

function renderReviewQueue() {
    const today = new Date().toISOString().split('T')[0];
    const dueWords = [];
    
    Object.entries(appData.courses).forEach(([courseKey, course]) => {
        course.units.forEach(unit => {
            unit.words.forEach(word => {
                const wordKey = `${courseKey}-${word.id}`;
                const progress = appData.wordProgress[wordKey];
                if (progress && progress.nextReview && progress.nextReview <= today) {
                    dueWords.push({
                        ...word,
                        courseKey,
                        courseName: course.name,
                        wordKey,
                        nextReview: progress.nextReview
                    });
                }
            });
        });
    });
    
    dueWords.sort((a, b) => a.nextReview.localeCompare(b.nextReview));
    const limitedDueWords = dueWords.slice(0, 100);
    
    const container = document.getElementById('reviewQueue');
    const emptyState = document.getElementById('noReviewWords');
    
    if (limitedDueWords.length === 0) {
        container.innerHTML = '';
        emptyState.style.display = 'block';
    } else {
        emptyState.style.display = 'none';
        container.innerHTML = '';
        limitedDueWords.forEach(word => {
            const div = document.createElement('div');
            div.className = 'review-word-card';
            div.innerHTML = `
                <h3>${word.word}</h3>
                <p>${word.meaning}</p>
                <p style="font-size:0.8rem;color:#888;">${word.courseName}</p>
            `;
            div.onclick = () => openReviewModal(word);
            container.appendChild(div);
        });
    }
}

function openReviewModal(word) {
    currentReviewWord = word;
    document.getElementById('reviewWord').textContent = word.word;
    document.getElementById('reviewPhonetic').textContent = word.phonetic;
    document.getElementById('reviewMeaning').textContent = word.meaning;
    document.getElementById('reviewExample').textContent = '例句: ' + word.example;
    document.getElementById('reviewModal').style.display = 'flex';
}

function closeReviewModal() {
    document.getElementById('reviewModal').style.display = 'none';
    currentReviewWord = null;
    renderReviewQueue();
}

function rateReview(mastery) {
    if (!currentReviewWord) return;
    
    const wordKey = currentReviewWord.wordKey;
    let progress = appData.wordProgress[wordKey];
    
    progress.mastery = mastery;
    const quality = masteryToQuality(mastery);
    progress = calculateSM2(progress, quality);
    appData.wordProgress[wordKey] = progress;
    
    const today = new Date().toISOString().split('T')[0];
    if (!appData.learningStats.dailyReviews[today]) {
        appData.learningStats.dailyReviews[today] = 0;
    }
    appData.learningStats.dailyReviews[today]++;
    updateStats();
    
    saveData();
    closeReviewModal();
}

function startDictation() {
    const allWords = [];
    
    Object.entries(appData.courses).forEach(([courseKey, course]) => {
        course.units.forEach(unit => {
            unit.words.forEach(word => {
                allWords.push({
                    ...word,
                    courseKey
                });
            });
        });
    });
    
    const shuffled = allWords.sort(() => Math.random() - 0.5);
    dictationQuestions = shuffled.slice(0, Math.min(5, shuffled.length));
    currentDictationIndex = 0;
    dictationScore = 0;
    dictationResults = [];
    
    document.getElementById('dictationStart').style.display = 'none';
    document.getElementById('dictationResult').style.display = 'none';
    document.getElementById('dictationQuiz').style.display = 'block';
    
    showDictationQuestion();
}

function showDictationQuestion() {
    const question = dictationQuestions[currentDictationIndex];
    document.getElementById('currentQuestion').textContent = currentDictationIndex + 1;
    document.getElementById('dictationMeaning').textContent = question.meaning;
    document.getElementById('dictationInput').value = '';
    document.getElementById('dictationInput').focus();
    document.getElementById('dictationFeedback').textContent = '';
    document.getElementById('dictationFeedback').className = 'dictation-feedback';
    
    const progress = (currentDictationIndex / dictationQuestions.length) * 100;
    document.getElementById('dictationProgress').style.width = progress + '%';
}

function checkDictation() {
    const input = document.getElementById('dictationInput').value.trim();
    const question = dictationQuestions[currentDictationIndex];
    const correct = input.toLowerCase() === question.word.toLowerCase();
    
    const feedback = document.getElementById('dictationFeedback');
    if (correct) {
        dictationScore++;
        feedback.textContent = '✓ 正确！';
        feedback.className = 'dictation-feedback correct';
    } else {
        feedback.textContent = `✗ 错误！正确答案: ${question.word}`;
        feedback.className = 'dictation-feedback incorrect';
    }
    
    dictationResults.push({
        question,
        answer: input,
        correct
    });
    
    setTimeout(() => {
        if (currentDictationIndex < dictationQuestions.length - 1) {
            currentDictationIndex++;
            showDictationQuestion();
        } else {
            showDictationResult();
        }
    }, 1500);
}

function skipDictation() {
    const question = dictationQuestions[currentDictationIndex];
    dictationResults.push({
        question,
        answer: '(跳过)',
        correct: false
    });
    
    if (currentDictationIndex < dictationQuestions.length - 1) {
        currentDictationIndex++;
        showDictationQuestion();
    } else {
        showDictationResult();
    }
}

function showDictationResult() {
    document.getElementById('dictationQuiz').style.display = 'none';
    document.getElementById('dictationResult').style.display = 'block';
    document.getElementById('dictationScore').textContent = dictationScore;
    
    const container = document.getElementById('dictationResultList');
    container.innerHTML = '';
    
    dictationResults.forEach(result => {
        const div = document.createElement('div');
        div.className = `result-item ${result.correct ? 'correct' : 'incorrect'}`;
        div.innerHTML = `
            <strong>${result.question.word}</strong> - ${result.question.meaning}
            <br>
            <small>你的答案: ${result.answer || '(空)'}</small>
        `;
        container.appendChild(div);
    });
}

function renderProgress() {
    const today = new Date().toISOString().split('T')[0];
    
    document.getElementById('statStreak').textContent = appData.learningStats.streak;
    document.getElementById('statTodayReviews').textContent = appData.learningStats.dailyReviews[today] || 0;
    document.getElementById('statStudyTime').textContent = appData.learningStats.totalStudyTime;
    
    let totalWords = 0;
    let masteredWords = 0;
    Object.values(appData.wordProgress).forEach(progress => {
        totalWords++;
        if (progress.mastery >= 2) masteredWords++;
    });
    document.getElementById('statMastered').textContent = masteredWords;
    
    const courseProgressContainer = document.getElementById('courseProgress');
    courseProgressContainer.innerHTML = '';
    
    Object.entries(appData.courses).forEach(([key, course]) => {
        let totalCourseWords = 0;
        let studiedCourseWords = 0;
        
        course.units.forEach(unit => {
            totalCourseWords += unit.words.length;
            unit.words.forEach(word => {
                if (appData.wordProgress[`${key}-${word.id}`]) {
                    studiedCourseWords++;
                }
            });
        });
        
        const percentage = totalCourseWords > 0 ? Math.round((studiedCourseWords / totalCourseWords) * 100) : 0;
        
        const div = document.createElement('div');
        div.className = 'course-progress-item';
        div.innerHTML = `
            <div class="course-progress-header">
                <span>${course.name}</span>
                <span>${studiedCourseWords}/${totalCourseWords} (${percentage}%)</span>
            </div>
            <div class="course-progress-bar">
                <div class="course-progress-fill" style="width: ${percentage}%"></div>
            </div>
        `;
        courseProgressContainer.appendChild(div);
    });
    
    const masteryCounts = [0, 0, 0, 0];
    const masteryLabels = ['不认识', '模糊', '认识', '熟练'];
    
    Object.values(appData.wordProgress).forEach(progress => {
        masteryCounts[progress.mastery]++;
    });
    
    const masteryContainer = document.getElementById('masteryChart');
    masteryContainer.innerHTML = '';
    
    for (let i = 0; i < 4; i++) {
        const div = document.createElement('div');
        div.className = `mastery-item level-${i}`;
        div.innerHTML = `
            <div class="mastery-count">${masteryCounts[i]}</div>
            <div class="mastery-label">${masteryLabels[i]}</div>
        `;
        masteryContainer.appendChild(div);
    }
}

document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        const dictationQuiz = document.getElementById('dictationQuiz');
        if (dictationQuiz.style.display !== 'none') {
            checkDictation();
        }
    }
});

loadData();
