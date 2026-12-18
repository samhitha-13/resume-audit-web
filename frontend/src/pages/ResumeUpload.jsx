
import { useRef, useState } from "react";
import axios from "axios";

import {
    Upload,
    FileText,
    FileCheck2,
    Trash2,
    Sparkles,
    BriefcaseBusiness,
    CheckCircle2,
    AlertCircle,
    ArrowRight,
    LoaderCircle,
    Target,
    Award,
    ShieldCheck,
    Lightbulb,
    ChevronDown,
} from "lucide-react";

import "./ResumeUpload.css";

const API_URL = "http://127.0.0.1:8000/api";

function ScoreCard({ label, score, icon: Icon }) {
    const value = Number(score ?? 0);

    return (
        <div className="result-score-card">
            <div className="result-score-icon">
                <Icon size={19} />
            </div>
            <span>{label}</span>
            <strong>{value}<small>/100</small></strong>
            <div className="score-track">
                <div style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
            </div>
        </div>
    );
}

function SkillList({ title, skills, color }) {
    if (!skills || skills.length === 0) return null;

    return (
        <div className="result-skill-group">
            <h4>{title}</h4>
            <div className="result-skill-tags">
                {skills.map((skill, index) => (
                    <span
                        key={`${skill}-${index}`}
                        className={`result-skill-tag ${color}`}
                    >
                        {skill}
                    </span>
                ))}
            </div>
        </div>
    );
}

function ResumeUpload() {
    const fileInputRef = useRef(null);

    const [file, setFile] = useState(null);
    const [jobDescription, setJobDescription] = useState("");
    const [includeJobDescription, setIncludeJobDescription] = useState(true);
    const [dragging, setDragging] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [loading, setLoading] = useState(false);
    const [analysisResult, setAnalysisResult] = useState(null);

    const MAX_FILE_SIZE = 10 * 1024 * 1024;

    function validateFile(selectedFile) {
        setError("");
        setNotice("");
        setAnalysisResult(null);

        if (!selectedFile) return;

        if (
            selectedFile.type !== "application/pdf" &&
            !selectedFile.name.toLowerCase().endsWith(".pdf")
        ) {
            setError("Please upload a PDF file only.");
            return;
        }

        if (selectedFile.size > MAX_FILE_SIZE) {
            setError("Your PDF must be smaller than 10 MB.");
            return;
        }

        if (selectedFile.size === 0) {
            setError("This file appears to be empty. Please choose another PDF.");
            return;
        }

        setFile(selectedFile);
    }

    function handleDrop(event) {
        event.preventDefault();
        setDragging(false);

        const droppedFile = event.dataTransfer.files[0];
        validateFile(droppedFile);
    }

    function removeFile() {
        setFile(null);
        setError("");
        setNotice("");
        setAnalysisResult(null);

        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    }

    function formatFileSize(bytes) {
        if (bytes < 1024 * 1024) {
            return `${(bytes / 1024).toFixed(1)} KB`;
        }

        return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    }

    async function handleAnalysis() {
        if (!file) {
            setError("Please upload your resume before continuing.");
            return;
        }

        const token = localStorage.getItem("resumeaudit_token");

        if (!token) {
            setError("Your session has expired. Please log in again.");
            return;
        }

        setError("");
        setNotice("");
        setAnalysisResult(null);
        setLoading(true);

        try {
            const formData = new FormData();

            formData.append("file", file);

            formData.append(
                "job_description",
                includeJobDescription ? jobDescription.trim() : ""
            );

            const response = await axios.post(
                `${API_URL}/resumes/analyse`,
                formData,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            setAnalysisResult(response.data);

            setNotice("Your resume was successfully analysed and saved!");

        } catch (err) {
            console.error("Resume analysis error:", err);

            if (err.response?.status === 401) {
                setError("Your session has expired. Please log in again.");
            } else {
                const errorMessage =
                    err.response?.data?.detail ||
                    err.message ||
                    "Something went wrong while processing your resume.";

                setError(
                    typeof errorMessage === "string"
                        ? errorMessage
                        : "Please check your uploaded file and try again."
                );
            }
        } finally {
            setLoading(false);
        }
    }

    const analysis = analysisResult?.analysis;
    const scores = analysis || {};
    const breakdown = scores.score_breakdown || {};
    const jobMatch = scores.job_description_match || {};
    const skills = scores.skills_found || {};

    const allSkills = Object.entries(skills);

    return (
        <div className="upload-page">

            <div className="upload-heading">
                <div>
                    <div className="upload-eyebrow">
                        <Sparkles size={15} />
                        RESUME INTELLIGENCE
                    </div>

                    <h1>Analyse your resume</h1>

                    <p>
                        Upload your resume and discover how to make it stronger.
                    </p>
                </div>

                <div className="upload-step">
                    <span>01</span>
                    <div>
                        <strong>Upload</strong>
                        <small>Start your analysis</small>
                    </div>
                </div>
            </div>

            <div className="upload-layout">

                <div className="upload-main">

                    {/* Resume upload */}

                    <section className="upload-card">

                        <div className="section-heading">
                            <div className="section-icon">
                                <FileText size={20} />
                            </div>

                            <div>
                                <h2>Your resume</h2>
                                <p>
                                    Upload your latest resume to get started.
                                </p>
                            </div>
                        </div>

                        {!file ? (
                            <div
                                className={`drop-zone ${dragging ? "drop-zone-active" : ""}`}
                                onDragOver={(event) => {
                                    event.preventDefault();
                                    setDragging(true);
                                }}
                                onDragLeave={() => setDragging(false)}
                                onDrop={handleDrop}
                            >
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept=".pdf,application/pdf"
                                    hidden
                                    onChange={(event) =>
                                        validateFile(event.target.files[0])
                                    }
                                />

                                <div className="upload-illustration">
                                    <Upload size={27} />
                                </div>

                                <h3>Drop your resume here</h3>

                                <p>
                                    or browse files from your computer
                                </p>

                                <button
                                    className="browse-button"
                                    onClick={() => fileInputRef.current?.click()}
                                    type="button"
                                >
                                    Browse files
                                </button>

                                <div className="file-requirements">
                                    <span>PDF format</span>
                                    <span className="requirement-dot">·</span>
                                    <span>Maximum 10 MB</span>
                                </div>
                            </div>
                        ) : (
                            <div className="uploaded-file">

                                <div className="uploaded-file-icon">
                                    <FileCheck2 size={25} />
                                </div>

                                <div className="uploaded-file-info">
                                    <strong>{file.name}</strong>

                                    <span>
                                        {formatFileSize(file.size)} · PDF document
                                    </span>

                                    <div className="file-success">
                                        <CheckCircle2 size={13} />
                                        File selected
                                    </div>
                                </div>

                                <button
                                    className="file-action"
                                    onClick={removeFile}
                                    aria-label="Remove uploaded file"
                                    type="button"
                                >
                                    <Trash2 size={17} />
                                </button>

                                <button
                                    className="replace-button"
                                    onClick={() => fileInputRef.current?.click()}
                                    type="button"
                                >
                                    Replace
                                </button>

                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept=".pdf,application/pdf"
                                    hidden
                                    onChange={(event) => {
                                        validateFile(event.target.files[0]);
                                        event.target.value = "";
                                    }}
                                />

                            </div>
                        )}

                        {error && (
                            <div className="upload-message error-message">
                                <AlertCircle size={16} />
                                {error}
                            </div>
                        )}

                    </section>

                    {/* Job description */}

                    <section className="upload-card job-card">

                        <div className="section-heading">
                            <div className="section-icon purple-icon">
                                <BriefcaseBusiness size={20} />
                            </div>

                            <div>
                                <h2>Job description</h2>
                                <p>
                                    Compare your resume against a specific job opportunity.
                                </p>
                            </div>
                        </div>

                        <label className="optional-toggle">
                            <input
                                type="checkbox"
                                checked={includeJobDescription}
                                onChange={(event) => {
                                    setIncludeJobDescription(event.target.checked);
                                    setError("");
                                }}
                            />

                            <span className="custom-checkbox">
                                <CheckCircle2 size={13} />
                            </span>

                            <span>Include a job description</span>

                            <span className="optional-label">Optional</span>
                        </label>

                        {includeJobDescription ? (
                            <div className="job-description-area">

                                <textarea
                                    value={jobDescription}
                                    onChange={(event) =>
                                        setJobDescription(event.target.value)
                                    }
                                    placeholder={`Paste the job description here...

Example:
We are looking for a Software Engineer with experience in Java, Python, React, SQL and problem-solving...`}
                                    rows={8}
                                />

                                <div className="textarea-footer">
                                    <span>
                                        Paste the complete job description for better matching.
                                    </span>

                                    <span>
                                        {jobDescription.length} characters
                                    </span>
                                </div>

                            </div>
                        ) : (
                            <div className="resume-only-note">
                                <CheckCircle2 size={18} />

                                <div>
                                    <strong>
                                        Resume-only analysis enabled
                                    </strong>

                                    <p>
                                        We'll evaluate your resume's structure,
                                        writing quality, skills and ATS compatibility
                                        without a job description.
                                    </p>
                                </div>
                            </div>
                        )}

                    </section>

                    {/* Analyse button */}

                    <button
                        className="analyse-button"
                        onClick={handleAnalysis}
                        disabled={loading}
                        type="button"
                    >
                        {loading ? (
                            <>
                                <LoaderCircle className="spin-icon" size={19} />
                                Processing your resume...
                            </>
                        ) : (
                            <>
                                <Sparkles size={18} />
                                Analyse my resume
                                <ArrowRight size={18} />
                            </>
                        )}
                    </button>

                    {notice && (
                        <div className="upload-message success-message">
                            <CheckCircle2 size={17} />
                            {notice}
                        </div>
                    )}

                    {/* ACTUAL ANALYSIS RESULTS */}

                    {analysisResult && (
                        <section className="results-section">

                            <div className="results-heading">
                                <div>
                                    <div className="upload-eyebrow">
                                        <Sparkles size={14} />
                                        ANALYSIS COMPLETE
                                    </div>

                                    <h2>Your resume report</h2>

                                    <p>
                                        Results for {analysisResult.filename}
                                    </p>
                                </div>

                                <div className="results-success">
                                    <CheckCircle2 size={17} />
                                    Saved
                                </div>
                            </div>

                            {/* Main scores */}

                            <div className="results-score-grid">

                                <ScoreCard
                                    label="Overall score"
                                    score={scores.overall_score}
                                    icon={Award}
                                />

                                <ScoreCard
                                    label="ATS compatibility"
                                    score={scores.ats_score}
                                    icon={ShieldCheck}
                                />

                                {jobMatch.provided && (
                                    <ScoreCard
                                        label="Job match"
                                        score={jobMatch.match_score}
                                        icon={Target}
                                    />
                                )}

                            </div>

                            {/* Score breakdown */}

                            <div className="result-panel">
                                <h3>Score breakdown</h3>

                                {Object.entries(breakdown).map(([key, value]) => (
                                    <div className="breakdown-row" key={key}>
                                        <div className="breakdown-label">
                                            <span>
                                                {key.replaceAll("_", " ")}
                                            </span>
                                            <strong>{value}/100</strong>
                                        </div>

                                        <div className="score-track">
                                            <div
                                                style={{
                                                    width: `${Math.min(100, Math.max(0, Number(value)))}%`,
                                                }}
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* Skills */}

                            <div className="result-panel">
                                <h3>Skills detected</h3>

                                <p className="result-description">
                                    Skills identified from your extracted resume text.
                                </p>

                                {allSkills.length > 0 ? (
                                    allSkills.map(([category, values]) => (
                                        <SkillList
                                            key={category}
                                            title={category}
                                            skills={values}
                                            color="matched"
                                        />
                                    ))
                                ) : (
                                    <p>No skills were detected.</p>
                                )}

                                <p className="result-count">
                                    {scores.skills_count ?? 0} skills detected
                                </p>
                            </div>

                            {/* Job description matching */}

                            {jobMatch.provided && (
                                <div className="result-panel">
                                    <h3>Job description comparison</h3>

                                    <p className="result-description">
                                        {jobMatch.message}
                                    </p>

                                    <SkillList
                                        title="Matched keywords"
                                        skills={jobMatch.keywords_found}
                                        color="matched"
                                    />

                                    <SkillList
                                        title="Missing keywords"
                                        skills={jobMatch.keywords_missing}
                                        color="missing"
                                    />
                                </div>
                            )}

                            {/* Resume sections */}

                            <div className="result-panel">
                                <h3>Resume structure</h3>

                                <p className="result-description">
                                    Sections identified in your resume.
                                </p>

                                <SkillList
                                    title="Sections found"
                                    skills={scores.sections_found}
                                    color="matched"
                                />

                                <SkillList
                                    title="Sections not detected"
                                    skills={scores.sections_missing}
                                    color="missing"
                                />
                            </div>

                            {/* Suggestions */}

                            <div className="result-panel suggestions-panel">
                                <div className="suggestions-heading">
                                    <Lightbulb size={20} />
                                    <h3>Recommendations</h3>
                                </div>

                                {scores.suggestions?.length > 0 ? (
                                    <ul className="recommendation-list">
                                        {scores.suggestions.map((suggestion, index) => (
                                            <li key={index}>{suggestion}</li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p>
                                        No specific recommendations were generated.
                                    </p>
                                )}
                            </div>

                            {/* Contact information */}

                            {scores.contact_information && (
                                <div className="result-panel">
                                    <h3>Contact information detected</h3>

                                    <SkillList
                                        title="Email addresses"
                                        skills={scores.contact_information.emails}
                                        color="matched"
                                    />

                                    <SkillList
                                        title="Phone numbers"
                                        skills={scores.contact_information.phone_numbers}
                                        color="matched"
                                    />

                                    <SkillList
                                        title="Links"
                                        skills={scores.contact_information.links}
                                        color="matched"
                                    />
                                </div>
                            )}

                            {/* Extracted text */}

                            <details className="extracted-text-panel">
                                <summary>
                                    <span>
                                        <FileText size={17} />
                                        View extracted resume text
                                    </span>
                                    <ChevronDown size={17} />
                                </summary>

                                <pre>
                                    {analysisResult.resume_text || "No extracted text available."}
                                </pre>
                            </details>

                            <p className="scoring-disclaimer">
                                {scores.scoring_disclaimer ||
                                    "Scores are heuristic estimates and do not guarantee ATS selection or employment."}
                            </p>

                            <button
                                className="analyse-button analyse-again-button"
                                onClick={() => {
                                    setAnalysisResult(null);
                                    setNotice("");
                                    window.scrollTo({ top: 0, behavior: "smooth" });
                                }}
                                type="button"
                            >
                                Analyse another resume
                                <ArrowRight size={18} />
                            </button>

                        </section>
                    )}

                    <p className="privacy-note">
                        <CheckCircle2 size={14} />
                        Your resume is processed privately. You control what you upload.
                    </p>

                </div>

                {/* Right sidebar */}

                <aside className="upload-sidebar">

                    <div className="tips-card">

                        <div className="tips-icon">
                            <Sparkles size={19} />
                        </div>

                        <h3>Get the best results</h3>

                        <p>
                            A few things to keep in mind before uploading.
                        </p>

                        <div className="tip-item">
                            <CheckCircle2 size={16} />
                            <span>Use your most recent resume.</span>
                        </div>

                        <div className="tip-item">
                            <CheckCircle2 size={16} />
                            <span>
                                Make sure your PDF contains selectable text.
                            </span>
                        </div>

                        <div className="tip-item">
                            <CheckCircle2 size={16} />
                            <span>
                                Include the full job description for a targeted match.
                            </span>
                        </div>

                        <div className="tip-item">
                            <CheckCircle2 size={16} />
                            <span>
                                Remove unnecessary personal information.
                            </span>
                        </div>

                    </div>

                    <div className="privacy-card">

                        <div className="privacy-card-icon">
                            <FileCheck2 size={20} />
                        </div>

                        <div>
                            <strong>Your data matters</strong>

                            <p>
                                Your resume is stored in your account.
                                External AI processing will be disclosed when integrated.
                            </p>
                        </div>

                    </div>

                </aside>

            </div>

        </div>
    );
}

export default ResumeUpload;
