"""
AI Resume Analyzer - Flask Web Application & REST API
"""

import os
import io
import json
from flask import Flask, render_template, request, jsonify, send_file
from analyzer import (
    analyze_resume_pipeline,
    extract_text_from_file,
    enhance_bullet_point
)
from sample_data import SAMPLE_RESUMES, SAMPLE_JOB_DESCRIPTIONS

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 16 * 1024 * 1024  # Max 16MB upload

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/api/samples", methods=["GET"])
def get_samples():
    """Returns available sample resumes and job descriptions."""
    return jsonify({
        "resumes": {
            k: {"title": v["title"], "content": v["content"]}
            for k, v in SAMPLE_RESUMES.items()
        },
        "jobs": {
            k: {"title": v["title"], "content": v["content"]}
            for k, v in SAMPLE_JOB_DESCRIPTIONS.items()
        }
    })

@app.route("/download-sample-pdf")
def download_sample_pdf():
    """Download sample resume PDF."""
    pdf_path = os.path.join(os.path.dirname(__file__), "samples", "Alex_Rivera_Senior_Python_Resume.pdf")
    if os.path.exists(pdf_path):
        return send_file(pdf_path, as_attachment=True, download_name="Alex_Rivera_Resume.pdf")
    return jsonify({"error": "File not found"}), 404

@app.route("/download-project-pdf")
def download_project_pdf():
    """Download project documentation PDF."""
    pdf_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), "ResuMate_AI_Project_Documentation.pdf")
    if os.path.exists(pdf_path):
        return send_file(pdf_path, as_attachment=True, download_name="ResuMate_AI_Project_Documentation.pdf")
    return jsonify({"error": "File not found"}), 404


@app.route("/api/analyze", methods=["POST"])
def analyze_resume():
    """
    Main analysis endpoint. Accepts multipart/form-data or application/json.
    """
    resume_text = ""
    filename = "Uploaded_Resume.txt"
    job_description = ""

    # Check multipart form data (file upload or form fields)
    if request.content_type and "multipart/form-data" in request.content_type:
        job_description = request.form.get("job_description", "")
        
        # Check uploaded file
        if "resume_file" in request.files and request.files["resume_file"].filename:
            file = request.files["resume_file"]
            filename = file.filename
            try:
                resume_text = extract_text_from_file(file, filename)
            except Exception as e:
                return jsonify({"error": f"Failed to parse uploaded file: {str(e)}"}), 400
        else:
            resume_text = request.form.get("resume_text", "")
            filename = "Pasted_Resume.txt"
    else:
        # JSON payload
        data = request.get_json(silent=True) or {}
        resume_text = data.get("resume_text", "")
        job_description = data.get("job_description", "")
        filename = data.get("filename", "Pasted_Resume.txt")

    if not resume_text or len(resume_text.strip()) < 40:
        return jsonify({"error": "Resume content is too short or empty. Please upload a valid document or paste your resume text."}), 400

    try:
        report = analyze_resume_pipeline(resume_text, job_description, filename)
        return jsonify({"success": True, "data": report})
    except Exception as e:
        return jsonify({"error": f"Analysis failed: {str(e)}"}), 500

@app.route("/api/enhance-bullet", methods=["POST"])
def enhance_bullet():
    """Enhance a specific bullet point using AI action-formula."""
    data = request.get_json(silent=True) or {}
    raw_bullet = data.get("bullet", "").strip()
    if not raw_bullet:
        return jsonify({"error": "Please provide a bullet point to enhance."}), 400

    result = enhance_bullet_point(raw_bullet)
    return jsonify({"success": True, "data": result})

@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({"status": "healthy", "service": "AI Resume Analyzer", "version": "1.0.0"})

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    print(f"\n==========================================================")
    print(f"  AI Resume Analyzer Web Server Started")
    print(f"  Access URL: http://127.0.0.1:{port}")
    print(f"==========================================================\n")
    app.run(host="127.0.0.1", port=port, debug=False)
