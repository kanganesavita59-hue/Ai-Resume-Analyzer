# 📄 ResuMate AI — Intelligent Resume & ATS Analyzer in Python

A real-world, elegant, and production-grade **AI Resume Analyzer & ATS Optimization Engine** built with Python, NumPy, and Flask.

ResuMate AI simulates real-world **Applicant Tracking Systems (ATS)** by extracting structured contact details, identifying core resume sections, categorizing 450+ technical proficiencies, calculating semantic similarity (TF-IDF & Cosine Similarity) against target job descriptions, auditing impact verbs/metrics, and offering Google X-Y-Z bullet rewrites.

---

## 🌟 Key Features

### 1. 🎯 Industry-Standard ATS Scoring Algorithm (0 - 100)
- **Structure & Formatting (25 pts)**: Contact info verification (Email, Phone, LinkedIn, GitHub) + Essential sections presence (Experience, Education, Skills, Summary, Projects).
- **Skills Density & Diversity (25 pts)**: Scans 450+ competencies across 8 engineering & soft domains with alias resolution.
- **Content Impact & Action (25 pts)**: High-impact power verbs vs. passive phrases detection + quantifiable metrics (%, $, scale, users).
- **Role Relevance / Match (25 pts)**: Real-time semantic overlap and skills gap against target Job Description.
- **Letter Grade & Verdict**: Assigns A+, A, B, C, D grades and applicant tier ("ATS Ready • Top 5%", "High Rejection Risk", etc.).

### 2. 🔍 Job Description Match & Gap Analysis
- Computes **TF-IDF Vectorization & Cosine Similarity** using pure Python & NumPy.
- **Missing Keyword Alerts**: Identifies critical skills present in the Job Description that are absent in the resume.
- **Matched Keyword Cloud**: Highlights overlapping competencies.

### 3. 💡 Google X-Y-Z Bullet Point AI Optimizer
- Real-time bullet rewriter: transforms weak resume bullets into strong, measurable achievements:
  > *"Accomplished [X] as measured by [Y], by doing [Z]"*

### 4. 📂 Multi-Format Document Ingestion
- Ingests **PDF (.pdf)** via `PyPDF2`.
- Ingests **Word (.docx)** via `python-docx`.
- Supports direct **Plain Text (.txt)** upload or raw text pasting.

### 5. ⚡ 1-Click Interactive Demos
- Pre-loaded with realistic tech resumes and job descriptions:
  - **Senior Python & Cloud Engineer** (Alex Rivera • Score: 90% A+)
  - **Lead AI / Machine Learning Engineer** (Priya Sharma • Score: 92% A+)
  - **Junior Web Developer** (Jordan Lee • Score: 55% C with actionable gaps)

### 6. 🖥️ Dual Interfaces: Modern Web App + Terminal CLI
- **Modern Web Dashboard**: Glassmorphic dark/light UI, animated radial score meter, interactive tabs, printable executive report.
- **Terminal CLI Mode**: Analyze files directly in terminal with structured console output.

---

## 🏗️ Architecture & Project Structure

```
ai_resume_analyzer/
├── app.py                 # Flask Web Server & REST API endpoints
├── analyzer.py            # Core NLP & ATS Scoring Engine (Pure Python & NumPy)
├── sample_data.py         # Realistic preloaded resumes & job descriptions
├── cli.py                 # Command-line interface for terminal users
├── requirements.txt       # Dependencies (Flask, PyPDF2, python-docx, numpy)
├── run.bat                # 1-Click Windows Batch launcher
├── README.md              # Project documentation
├── static/
│   ├── css/
│   │   └── style.css      # Modern design system (Dark/Light mode, animations, print)
│   └── js/
│       └── app.js         # Interactive UI logic, radial gauge, AJAX API calls
├── templates/
│   └── index.html         # Responsive, accessible web dashboard
└── samples/               # Sample resume and job files (.docx, .txt)
```

---

## 🚀 Quick Start Guide

### Option 1: Start Web Dashboard (Recommended)

1. Open a terminal in `ai_resume_analyzer` directory and run:
   ```bash
   python app.py
   ```
   Or double-click `run.bat` (or root `run_resume_analyzer.bat`).

2. Open your browser and navigate to:
   ```
   http://127.0.0.1:5000
   ```

### Option 2: Run Terminal CLI

Analyze any resume file directly from your command line:
```bash
python cli.py samples/senior_python_cloud_resume.txt --job samples/sample_job_description.txt
```
Or test a built-in sample:
```bash
python cli.py --sample senior
python cli.py --sample ai
python cli.py --sample junior
```

---

## 📦 Requirements & Installation

Dependencies are lightweight and standard:
```bash
pip install -r requirements.txt
```
- `flask`: Web server & REST API
- `PyPDF2`: PDF text extraction
- `python-docx`: Microsoft Word document extraction
- `numpy`: Fast mathematical vectorization & cosine similarity
