"""
AI Resume Analyzer - Command-Line Interface (CLI)
Analyze resumes directly from the terminal with clean visual formatting.
Usage:
    python cli.py [resume_file] [--job "job description text or file"]
"""

import sys
import os
import argparse
from analyzer import analyze_resume_pipeline, extract_text_from_file
from sample_data import SAMPLE_RESUMES, SAMPLE_JOB_DESCRIPTIONS

def print_banner():
    banner = r"""
  =============================================================
     ___    ____     ____                                      
    /   |  /  _/    / __ \___  _______  ______ ___  ___        
   / /| |  / /     / /_/ / _ \/ ___/ / / / __ `__ \/ _ \       
  / ___ |_/ /     / _, _/  __(__  ) /_/ / / / / / /  __/       
 /_/  |_/___/    /_/ |_|\___/____/\__,_/_/ /_/ /_/\___/        
               A N A L Y Z E R   (P Y T H O N)                 
  =============================================================
  AI & ATS Resume Optimization Engine • Pure Python & NumPy
"""
    print(banner)

def format_score_badge(score: int, grade: str) -> str:
    if score >= 80:
        return f"\033[92m[{score}/100 - Grade {grade}]\033[0m"
    elif score >= 60:
        return f"\033[93m[{score}/100 - Grade {grade}]\033[0m"
    else:
        return f"\033[91m[{score}/100 - Grade {grade}]\033[0m"

def main():
    print_banner()

    parser = argparse.ArgumentParser(description="Analyze a resume for ATS compatibility and job fit.")
    parser.add_argument("resume", nargs="?", help="Path to resume file (PDF, DOCX, TXT)")
    parser.add_argument("--job", help="Target Job Description text or file path", default="")
    parser.add_argument("--sample", choices=["senior", "ai", "junior"], help="Use built-in sample resume")
    args = parser.parse_args()

    resume_text = ""
    filename = "Sample_Resume"
    job_text = args.job

    # Load from sample if requested or if no arguments given
    if args.sample:
        sample_key = {
            "senior": "senior_python_dev",
            "ai": "ai_ml_engineer",
            "junior": "junior_web_dev"
        }[args.sample]
        resume_text = SAMPLE_RESUMES[sample_key]["content"]
        filename = SAMPLE_RESUMES[sample_key]["title"]
    elif args.resume:
        if os.path.exists(args.resume):
            filename = os.path.basename(args.resume)
            print(f"[*] Reading resume file: {filename}...")
            resume_text = extract_text_from_file(args.resume, filename)
        else:
            print(f"[-] Error: File not found: {args.resume}")
            sys.exit(1)
    else:
        # Interactive mode
        print("\nSelect an option to test:")
        print("1. Sample Senior Python & Cloud Resume (Alex Rivera)")
        print("2. Sample Machine Learning & AI Engineer (Priya Sharma)")
        print("3. Sample Junior Web Developer (Jordan Lee)")
        print("4. Enter custom file path")
        choice = input("\nEnter choice [1-4] (default: 1): ").strip() or "1"

        if choice == "1":
            resume_text = SAMPLE_RESUMES["senior_python_dev"]["content"]
            filename = "Alex_Rivera_Senior_Python.pdf"
            job_text = SAMPLE_JOB_DESCRIPTIONS["senior_python_cloud"]["content"]
        elif choice == "2":
            resume_text = SAMPLE_RESUMES["ai_ml_engineer"]["content"]
            filename = "Priya_Sharma_AI_Engineer.pdf"
            job_text = SAMPLE_JOB_DESCRIPTIONS["ai_ml_specialist"]["content"]
        elif choice == "3":
            resume_text = SAMPLE_RESUMES["junior_web_dev"]["content"]
            filename = "Jordan_Lee_Junior_Dev.pdf"
            job_text = SAMPLE_JOB_DESCRIPTIONS["fullstack_developer"]["content"]
        else:
            path = input("Enter path to your resume file (.pdf, .docx, .txt): ").strip().strip('"\'')
            if os.path.exists(path):
                filename = os.path.basename(path)
                resume_text = extract_text_from_file(path, filename)
            else:
                print(f"[-] File not found: {path}")
                sys.exit(1)

    # Check if job_text is a file path
    if job_text and os.path.exists(job_text):
        with open(job_text, "r", encoding="utf-8", errors="ignore") as jf:
            job_text = jf.read()

    print("\n[*] Analyzing resume content with NLP & ATS engine...")
    try:
        report = analyze_resume_pipeline(resume_text, job_text, filename)
    except Exception as e:
        print(f"[-] Analysis failed: {e}")
        sys.exit(1)

    # Safe UTF-8 reconfiguration for Windows console
    if hasattr(sys.stdout, "reconfigure"):
        try:
            sys.stdout.reconfigure(encoding="utf-8")
        except Exception:
            pass

    ats = report["ats_score"]
    contacts = report["contacts"]
    content = report["content_audit"]
    job_match = report["job_match"]
    recs = report["recommendations"]

    print("\n" + "="*65)
    print(f"  ANALYSIS REPORT: {filename}")
    print("="*65)

    print(f"\n[+] CANDIDATE PROFILE:")
    print(f"  * Name:        {contacts.get('name') or 'Not Detected'}")
    print(f"  * Email:       {contacts.get('email') or '[Missing]'}")
    print(f"  * Phone:       {contacts.get('phone') or '[Missing]'}")
    print(f"  * LinkedIn:    {contacts.get('linkedin') or 'Not Linked'}")
    print(f"  * Experience:  ~{report['experience']['estimated_years']} years ({report['experience']['seniority_level']})")

    print(f"\n[+] OVERALL ATS SCORECARD:")
    print(f"  Score:  {ats['total_score']} / 100  (Grade: {ats['grade']})")
    print(f"  Status: {ats['status']}")

    print(f"\n[+] PILLAR BREAKDOWN:")
    bd = ats["breakdown"]
    print(f"  * Structure & Formatting:  {bd['structure_formatting']['score']}/{bd['structure_formatting']['max']} ({bd['structure_formatting']['pct']}%)")
    print(f"  * Skills Density:          {bd['skills_density']['score']}/{bd['skills_density']['max']} ({bd['skills_density']['pct']}%)")
    print(f"  * Content Impact & Action: {bd['content_impact']['score']}/{bd['content_impact']['max']} ({bd['content_impact']['pct']}%)")
    print(f"  * Job Relevance & Match:   {bd['role_relevance']['score']}/{bd['role_relevance']['max']} ({bd['role_relevance']['pct']}%)")

    print(f"\n[+] SKILLS FOUND ({report['skills']['total_count']} Total):")
    for cat, skills in report["skills"]["by_category"].items():
        print(f"  * {cat}: {', '.join(skills[:8])}{'...' if len(skills) > 8 else ''}")

    if job_match.get("has_job_description"):
        print(f"\n[+] JOB MATCH ANALYSIS:")
        print(f"  * Overall Match:     {job_match['overall_match_score']}%")
        print(f"  * Skills Match:      {job_match['skills_match_score']}%")
        print(f"  * Semantic Match:    {job_match['semantic_similarity']}%")
        if job_match.get("matched_skills"):
            print(f"  * Matched Keywords:  {', '.join(job_match['matched_skills'][:8])}...")
        if job_match.get("missing_skills"):
            print(f"  * Missing Skills:    {', '.join(job_match['missing_skills'][:8])}")

    print(f"\n[+] CONTENT QUALITY AUDIT:")
    print(f"  * Word Count:           {content['word_count']} words ({content['length_status']})")
    print(f"  * Strong Action Verbs:  {content['strong_verbs_count']} found")
    print(f"  * Quantified Metrics:   {content['metrics_count']} found ({', '.join(content['metrics_found'][:4]) if content['metrics_found'] else 'None'})")
    if content["weak_phrases"]:
        print(f"  * Weak Phrases:         {', '.join(content['weak_phrases'])}")

    print(f"\n[+] KEY RECOMMENDATIONS:")
    if recs["critical_fixes"]:
        print("  [CRITICAL FIXES]")
        for fix in recs["critical_fixes"]:
            print(f"    - {fix['title']}: {fix['desc']}")
    if recs["optimizations"]:
        print("  [OPTIMIZATIONS]")
        for opt in recs["optimizations"][:3]:
            print(f"    - {opt['title']}: {opt['desc']}")
    if recs["strengths"]:
        print("  [STRENGTHS]")
        for st in recs["strengths"][:2]:
            print(f"    - {st['title']}: {st['desc']}")


    print("\n" + "="*65)
    print("  Report generated successfully. To run the Web Dashboard:")
    print("  Run: python app.py  (Opens at http://127.0.0.1:5000)")
    print("="*65 + "\n")

if __name__ == "__main__":
    main()
