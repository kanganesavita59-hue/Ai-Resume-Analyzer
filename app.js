/**
 * ResuMate AI - Interactive Dashboard Logic
 * Handles file upload drag-and-drop, sample loading, radial score gauge,
 * tab navigation, and AI bullet enhancer.
 */

let selectedFile = null;
let currentResumeMode = 'upload'; // 'upload' or 'text'
let samplesCache = null;

// ============================================================================
// 1. INITIALIZATION & SAMPLES PRE-FETCH
// ============================================================================
document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    initDropzone();
    fetchSamples();
});

// Theme switcher
function initTheme() {
    const toggleBtn = document.getElementById('themeToggle');
    const savedTheme = localStorage.getItem('resumate_theme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);

    toggleBtn.addEventListener('click', () => {
        const current = document.documentElement.getAttribute('data-theme');
        const next = current === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        localStorage.setItem('resumate_theme', next);
    });
}

// Fetch preloaded samples from backend
async function fetchSamples() {
    try {
        const res = await fetch('/api/samples');
        if (res.ok) {
            samplesCache = await res.json();
        }
    } catch (err) {
        console.warn('Could not pre-fetch samples:', err);
    }
}

// Quick 1-click sample loader
function loadSample(resumeKey, jobKey) {
    if (!samplesCache) {
        alert('Samples are loading, please try again in a moment.');
        return;
    }

    const resumeData = samplesCache.resumes[resumeKey];
    const jobData = samplesCache.jobs[jobKey];

    if (resumeData) {
        switchResumeMode('text');
        document.getElementById('resumeTextArea').value = resumeData.content;
    }

    if (jobData) {
        document.getElementById('jobDescriptionArea').value = jobData.content;
        const presetSelect = document.getElementById('jobPresetSelect');
        if (presetSelect) presetSelect.value = jobKey;
    }

    // Auto-trigger analysis for instant demo feedback
    runAnalysis();
}

// ============================================================================
// 2. FILE UPLOAD & DRAG-AND-DROP HANDLERS
// ============================================================================
function initDropzone() {
    const dropzone = document.getElementById('uploadZone');
    const fileInput = document.getElementById('resumeFileInput');

    if (!dropzone || !fileInput) return;

    ['dragenter', 'dragover'].forEach(eventName => {
        dropzone.addEventListener(eventName, (e) => {
            e.preventDefault();
            e.stopPropagation();
            dropzone.classList.add('dragover');
        });
    });

    ['dragleave', 'drop'].forEach(eventName => {
        dropzone.addEventListener(eventName, (e) => {
            e.preventDefault();
            e.stopPropagation();
            dropzone.classList.remove('dragover');
        });
    });

    dropzone.addEventListener('drop', (e) => {
        const files = e.dataTransfer.files;
        if (files && files.length > 0) {
            handleFileSelection(files[0]);
        }
    });

    fileInput.addEventListener('change', (e) => {
        if (e.target.files && e.target.files.length > 0) {
            handleFileSelection(e.target.files[0]);
        }
    });
}

function handleFileSelection(file) {
    const validExtensions = ['.pdf', '.docx', '.txt'];
    const fileName = file.name.toLowerCase();
    const isValid = validExtensions.some(ext => fileName.endsWith(ext));

    if (!isValid) {
        alert('Please select a PDF (.pdf), Word (.docx), or Text (.txt) file.');
        return;
    }

    if (file.size > 15 * 1024 * 1024) {
        alert('File size exceeds 15MB limit.');
        return;
    }

    selectedFile = file;

    // Update UI preview
    document.querySelector('.dropzone-content').classList.add('hidden');
    const previewBox = document.getElementById('fileSelectedBox');
    previewBox.classList.remove('hidden');

    document.getElementById('selectedFileName').textContent = file.name;
    document.getElementById('selectedFileSize').textContent = formatBytes(file.size);
}

function clearSelectedFile() {
    selectedFile = null;
    const fileInput = document.getElementById('resumeFileInput');
    if (fileInput) fileInput.value = '';

    document.querySelector('.dropzone-content').classList.remove('hidden');
    document.getElementById('fileSelectedBox').classList.add('hidden');
}

function formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

// Mode toggle: Upload vs Paste Text
function switchResumeMode(mode) {
    currentResumeMode = mode;
    const uploadBtn = document.getElementById('modeUploadBtn');
    const textBtn = document.getElementById('modeTextBtn');
    const uploadZone = document.getElementById('uploadZone');
    const textZone = document.getElementById('textZone');

    if (mode === 'upload') {
        uploadBtn.classList.add('active');
        textBtn.classList.remove('active');
        uploadZone.classList.remove('hidden');
        textZone.classList.add('hidden');
    } else {
        textBtn.classList.add('active');
        uploadBtn.classList.remove('active');
        textZone.classList.remove('hidden');
        uploadZone.classList.add('hidden');
    }
}

function onJobPresetSelected() {
    const select = document.getElementById('jobPresetSelect');
    const key = select.value;
    if (key && samplesCache && samplesCache.jobs[key]) {
        document.getElementById('jobDescriptionArea').value = samplesCache.jobs[key].content;
    }
}

// ============================================================================
// 3. MASTER ANALYSIS PIPELINE RUNNER
// ============================================================================
async function runAnalysis() {
    const analyzeBtn = document.getElementById('analyzeBtn');
    const btnContent = analyzeBtn.querySelector('.btn-content');
    const btnLoader = analyzeBtn.querySelector('.btn-loader');
    const jobDescription = document.getElementById('jobDescriptionArea').value.trim();

    let requestData;
    let isFormData = false;

    if (currentResumeMode === 'upload' && selectedFile) {
        isFormData = true;
        const formData = new FormData();
        formData.append('resume_file', selectedFile);
        formData.append('job_description', jobDescription);
        requestData = formData;
    } else {
        const resumeText = document.getElementById('resumeTextArea').value.trim();
        if (!resumeText) {
            alert('Please either upload a resume file or paste your resume text to analyze.');
            return;
        }
        requestData = JSON.stringify({
            resume_text: resumeText,
            job_description: jobDescription,
            filename: 'Pasted_Resume.txt'
        });
    }

    // Set loading state
    btnContent.classList.add('hidden');
    btnLoader.classList.remove('hidden');
    analyzeBtn.disabled = true;

    try {
        const response = await fetch('/api/analyze', {
            method: 'POST',
            headers: isFormData ? {} : { 'Content-Type': 'application/json' },
            body: requestData
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || 'Server returned an error.');
        }

        renderAnalysisResults(result.data);

        // Smooth scroll to results
        const resultsSec = document.getElementById('resultsSection');
        resultsSec.classList.remove('hidden');
        resultsSec.scrollIntoView({ behavior: 'smooth', block: 'start' });

    } catch (error) {
        alert('Analysis Error: ' + error.message);
    } finally {
        btnContent.classList.remove('hidden');
        btnLoader.classList.add('hidden');
        analyzeBtn.disabled = false;
    }
}

// ============================================================================
// 4. RENDER DASHBOARD RESULTS
// ============================================================================
function renderAnalysisResults(data) {
    const ats = data.ats_score;
    const contacts = data.contacts;
    const exp = data.experience;
    const content = data.content_audit;
    const jobMatch = data.job_match;
    const skills = data.skills;
    const recs = data.recommendations;
    const sections = data.sections;

    // 1. Radial Score Gauge
    animateScoreGauge(ats.total_score);
    
    // Grade Badge & Status
    const gradeBadge = document.getElementById('atsGradeBadge');
    gradeBadge.textContent = `Grade ${ats.grade}`;
    gradeBadge.className = `grade-badge grade-${ats.grade.toLowerCase().charAt(0)}`;
    document.getElementById('atsStatusPill').textContent = ats.status;

    // 2. Candidate Profile Info
    document.getElementById('candidateName').textContent = contacts.name || 'Candidate Profile';
    document.getElementById('candidateEmail').textContent = contacts.email || '❌ Missing Email';
    document.getElementById('candidatePhone').textContent = contacts.phone || '❌ Missing Phone';
    document.getElementById('candidateLinkedIn').textContent = contacts.linkedin || 'Not Detected';
    document.getElementById('candidateGitHub').textContent = contacts.github || 'Not Detected';
    document.getElementById('experienceTierBadge').textContent = `${exp.seniority_level} (~${exp.estimated_years} yrs)`;

    // 3. 4 Core Pillars Progress
    const bd = ats.breakdown;
    document.getElementById('p1Val').textContent = `${bd.structure_formatting.score}/25`;
    document.getElementById('p1Bar').style.width = `${bd.structure_formatting.pct}%`;

    document.getElementById('p2Val').textContent = `${bd.skills_density.score}/25`;
    document.getElementById('p2Bar').style.width = `${bd.skills_density.pct}%`;

    document.getElementById('p3Val').textContent = `${bd.content_impact.score}/25`;
    document.getElementById('p3Bar').style.width = `${bd.content_impact.pct}%`;

    document.getElementById('p4Val').textContent = `${bd.role_relevance.score}/25`;
    document.getElementById('p4Bar').style.width = `${bd.role_relevance.pct}%`;

    // 4. Tab Navigation Counters
    document.getElementById('tabMissingCount').textContent = jobMatch.missing_skills ? jobMatch.missing_skills.length : 0;
    document.getElementById('tabSkillsCount').textContent = skills.total_count || 0;

    // 5. Render Overview Recommendations
    renderRecommendations(recs);

    // 6. Render Metrics Stat Cards
    document.getElementById('statWordCount').textContent = content.word_count;
    document.getElementById('statWordStatus').textContent = content.length_status;
    document.getElementById('statPowerVerbs').textContent = content.strong_verbs_count;
    document.getElementById('statQuantified').textContent = content.metrics_count;
    document.getElementById('statReadingTime').textContent = `${content.reading_time_minutes} min`;

    // 7. Render Job Match Tab
    renderJobMatchTab(jobMatch);

    // 8. Render Skills Taxonomy
    renderSkillsTab(skills);

    // 9. Render ATS Quality Audit
    renderAuditTab(sections, content);
}

// Animate Circular Radial Gauge
function animateScoreGauge(targetScore) {
    const scoreNumEl = document.getElementById('atsTotalScore');
    const gaugeBar = document.getElementById('gaugeProgress');
    const circumference = 2 * Math.PI * 50; // r=50 -> 314.15

    let color = '#10b981'; // Green
    if (targetScore < 60) color = '#ef4444'; // Red
    else if (targetScore < 75) color = '#f59e0b'; // Amber
    else if (targetScore < 88) color = '#3b82f6'; // Blue

    gaugeBar.style.stroke = color;

    // Animate counter number
    let current = 0;
    const duration = 1200;
    const stepTime = 20;
    const steps = duration / stepTime;
    const increment = targetScore / steps;

    const timer = setInterval(() => {
        current += increment;
        if (current >= targetScore) {
            current = targetScore;
            clearInterval(timer);
        }
        scoreNumEl.textContent = Math.round(current);
    }, stepTime);

    // Animate SVG stroke
    const offset = circumference - (targetScore / 100) * circumference;
    setTimeout(() => {
        gaugeBar.style.strokeDashoffset = offset;
    }, 50);
}

// Render Recommendations in Tab 1
function renderRecommendations(recs) {
    const critContainer = document.getElementById('criticalFixesList');
    const strContainer = document.getElementById('strengthsList');

    critContainer.innerHTML = '';
    strContainer.innerHTML = '';

    const allFixes = [...(recs.critical_fixes || []), ...(recs.optimizations || [])];
    if (allFixes.length === 0) {
        critContainer.innerHTML = '<p class="text-success">🎉 No major ATS red flags detected!</p>';
    } else {
        allFixes.forEach(item => {
            const el = document.createElement('div');
            el.className = 'rec-item rec-critical';
            el.innerHTML = `
                <div class="rec-title">${item.title}</div>
                <div class="rec-desc">${item.desc}</div>
            `;
            critContainer.appendChild(el);
        });
    }

    const strengths = recs.strengths || [];
    if (strengths.length === 0) {
        strContainer.innerHTML = '<p class="text-secondary">Add measurable accomplishments and power action verbs to build key strengths.</p>';
    } else {
        strengths.forEach(item => {
            const el = document.createElement('div');
            el.className = 'rec-item rec-strength';
            el.innerHTML = `
                <div class="rec-title">${item.title}</div>
                <div class="rec-desc">${item.desc}</div>
            `;
            strContainer.appendChild(el);
        });
    }
}

// Render Job Match Tab
function renderJobMatchTab(jobMatch) {
    const noJdNotice = document.getElementById('noJdNotice');
    const jdActive = document.getElementById('jdActiveContent');

    if (!jobMatch.has_job_description) {
        noJdNotice.classList.remove('hidden');
        jdActive.classList.add('hidden');
        return;
    }

    noJdNotice.classList.add('hidden');
    jdActive.classList.remove('hidden');

    document.getElementById('jdOverallScore').textContent = `${jobMatch.overall_match_score}%`;
    document.getElementById('jdSkillsScore').textContent = `${jobMatch.skills_match_score}%`;
    document.getElementById('jdSemanticScore').textContent = `${jobMatch.semantic_similarity}%`;

    // Missing skills
    const missingContainer = document.getElementById('missingSkillsPills');
    missingContainer.innerHTML = '';
    document.getElementById('missingSkillsCount').textContent = jobMatch.missing_skills.length;

    if (jobMatch.missing_skills.length === 0) {
        missingContainer.innerHTML = '<span class="text-success">🎯 Outstanding! Zero required keywords are missing.</span>';
    } else {
        jobMatch.missing_skills.forEach(skill => {
            const pill = document.createElement('span');
            pill.className = 'tag-pill tag-missing';
            pill.textContent = '+ ' + skill;
            missingContainer.appendChild(pill);
        });
    }

    // Matched skills
    const matchedContainer = document.getElementById('matchedSkillsPills');
    matchedContainer.innerHTML = '';
    document.getElementById('matchedSkillsCount').textContent = jobMatch.matched_skills.length;

    if (jobMatch.matched_skills.length === 0) {
        matchedContainer.innerHTML = '<span class="text-danger">No direct keyword overlap found.</span>';
    } else {
        jobMatch.matched_skills.forEach(skill => {
            const pill = document.createElement('span');
            pill.className = 'tag-pill tag-matched';
            pill.textContent = '✓ ' + skill;
            matchedContainer.appendChild(pill);
        });
    }
}

// Render Skills Tab
function renderSkillsTab(skills) {
    const container = document.getElementById('skillsCategoryGrid');
    container.innerHTML = '';

    const cats = skills.by_category || {};
    for (const [category, skillList] of Object.entries(cats)) {
        const card = document.createElement('div');
        card.className = 'skill-cat-card';

        const pillsHtml = skillList.map(s => `<span class="tag-pill tag-neutral">${s}</span>`).join('');

        card.innerHTML = `
            <div class="cat-header">
                <h4>${category}</h4>
                <span class="cat-count">${skillList.length}</span>
            </div>
            <div class="tags-cloud">
                ${pillsHtml}
            </div>
        `;
        container.appendChild(card);
    }
}

// Render ATS Quality Audit Tab
function renderAuditTab(sections, content) {
    // Sections checklist
    const chkContainer = document.getElementById('sectionsChecklist');
    chkContainer.innerHTML = '';

    for (const [secName, exists] of Object.entries(sections)) {
        const item = document.createElement('div');
        item.className = 'check-item';
        item.innerHTML = `
            <span>${secName} Section</span>
            <span class="${exists ? 'check-status-pass' : 'check-status-fail'}">
                ${exists ? '✓ Detected' : '✕ Missing'}
            </span>
        `;
        chkContainer.appendChild(item);
    }

    // Power verbs
    const strongCloud = document.getElementById('strongVerbsCloud');
    strongCloud.innerHTML = (content.strong_verbs || []).map(v => `<span class="tag-pill tag-matched">${v}</span>`).join('') || '<span class="text-muted">None detected</span>';

    // Weak phrases
    const weakCloud = document.getElementById('weakVerbsCloud');
    weakCloud.innerHTML = (content.weak_phrases || []).map(w => `<span class="tag-pill tag-missing">${w}</span>`).join('') || '<span class="text-success">Clean! No weak phrases found.</span>';

    // Metrics found
    const metricsCloud = document.getElementById('metricsList');
    metricsCloud.innerHTML = (content.metrics_found || []).map(m => `<span class="tag-pill tag-neutral">📊 ${m}</span>`).join('') || '<span class="text-danger">No quantified numbers or metrics found.</span>';
}

// ============================================================================
// 5. BULLET POINT ENHANCER RUNNER
// ============================================================================
async function runBulletEnhancement() {
    const input = document.getElementById('rawBulletInput');
    const bulletText = input.value.trim();
    if (!bulletText) {
        alert('Please enter a bullet point to enhance.');
        return;
    }

    try {
        const res = await fetch('/api/enhance-bullet', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ bullet: bulletText })
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Failed to enhance bullet.');

        const resultsCard = document.getElementById('enhancerResults');
        resultsCard.classList.remove('hidden');

        const container = document.getElementById('enhancedBulletsList');
        container.innerHTML = '';

        json.data.enhanced_options.forEach((opt) => {
            const card = document.createElement('div');
            card.className = 'enhanced-option-card';
            card.innerHTML = `
                <div class="opt-style-badge">${opt.style}</div>
                <div class="opt-bullet-text">"• ${opt.text}"</div>
                <div class="opt-formula">⚡ Formula: ${opt.formula}</div>
            `;
            container.appendChild(card);
        });

    } catch (err) {
        alert('Enhancement Error: ' + err.message);
    }
}

// Switch between Detailed Results Tabs
function switchResultTab(tabName) {
    const navButtons = document.querySelectorAll('.tab-nav-btn');
    const panels = document.querySelectorAll('.tab-panel');

    navButtons.forEach(btn => btn.classList.remove('active'));
    panels.forEach(p => p.classList.remove('active'));

    event.currentTarget.classList.add('active');
    const activePanel = document.getElementById(`tabContent-${tabName}`);
    if (activePanel) activePanel.classList.add('active');
}

// Reset form
function resetAll() {
    clearSelectedFile();
    document.getElementById('resumeTextArea').value = '';
    document.getElementById('jobDescriptionArea').value = '';
    document.getElementById('jobPresetSelect').value = '';
    document.getElementById('resultsSection').classList.add('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
}
