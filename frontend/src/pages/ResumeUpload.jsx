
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
} from "lucide-react";

import "./ResumeUpload.css";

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

        setError("");
        setNotice("");
        setAnalysisResult(null);
        setLoading(true);

        try {
            // Create the multipart form data
            const formData = new FormData();

            formData.append("file", file);

            formData.append(
                "job_description",
                includeJobDescription ? jobDescription.trim() : ""
            );

            // Send the PDF to our FastAPI backend
            const response = await axios.post(
                "http://127.0.0.1:8000/api/resumes/analyse",
                formData
            );

            // Store the actual response from Python
            setAnalysisResult(response.data);

            setNotice(
                "Your resume was successfully uploaded and processed!"
            );

        } catch (err) {
            console.error("Resume analysis error:", err);

            const errorMessage =
                err.response?.data?.detail ||
                err.message ||
                "Something went wrong while processing your resume.";

            setError(
                typeof errorMessage === "string"
                    ? errorMessage
                    : "Please check your uploaded file and try again."
            );

        } finally {
            setLoading(false);
        }
    }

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

                    {/* Resume upload section */}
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
                                className={`drop-zone ${dragging ? "drop-zone-active" : ""
                                    }`}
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
                                    onClick={() =>
                                        fileInputRef.current?.click()
                                    }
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
                                    onClick={() =>
                                        fileInputRef.current?.click()
                                    }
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

                    {/* Job description section */}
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
                                    setIncludeJobDescription(
                                        event.target.checked
                                    );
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
                                <LoaderCircle
                                    className="spin-icon"
                                    size={19}
                                />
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

                    {/* Actual backend response */}
                    {analysisResult && (
                        <section
                            style={{
                                marginTop: "24px",
                                padding: "24px",
                                background: "#ffffff",
                                border: "1px solid #dce8f5",
                                borderRadius: "16px",
                            }}
                        >
                            <h2 style={{ marginTop: 0 }}>
                                Resume extraction results
                            </h2>

                            <p style={{ color: "#64748b" }}>
                                These results were returned by your FastAPI backend.
                            </p>

                            <div
                                style={{
                                    display: "flex",
                                    gap: "16px",
                                    flexWrap: "wrap",
                                    margin: "20px 0",
                                }}
                            >
                                <div
                                    style={{
                                        flex: "1",
                                        minWidth: "120px",
                                        padding: "16px",
                                        background: "#eff6ff",
                                        borderRadius: "12px",
                                    }}
                                >
                                    <h3 style={{ margin: 0, color: "#2563eb" }}>
                                        {analysisResult.word_count}
                                    </h3>
                                    <span>Words extracted</span>
                                </div>

                                <div
                                    style={{
                                        flex: "1",
                                        minWidth: "120px",
                                        padding: "16px",
                                        background: "#eff6ff",
                                        borderRadius: "12px",
                                    }}
                                >
                                    <h3 style={{ margin: 0, color: "#2563eb" }}>
                                        {analysisResult.character_count}
                                    </h3>
                                    <span>Characters extracted</span>
                                </div>
                            </div>

                            <p>
                                <strong>File:</strong>{" "}
                                {analysisResult.filename}
                            </p>

                            <p>
                                <strong>Job description provided:</strong>{" "}
                                {analysisResult.job_description_provided
                                    ? "Yes"
                                    : "No"}
                            </p>

                            <details style={{ marginTop: "18px" }}>
                                <summary
                                    style={{
                                        cursor: "pointer",
                                        fontWeight: "600",
                                        color: "#2563eb",
                                    }}
                                >
                                    View extracted resume text
                                </summary>

                                <pre
                                    style={{
                                        marginTop: "14px",
                                        padding: "16px",
                                        background: "#f8fafc",
                                        borderRadius: "10px",
                                        whiteSpace: "pre-wrap",
                                        overflowWrap: "anywhere",
                                        maxHeight: "400px",
                                        overflowY: "auto",
                                        fontSize: "13px",
                                        lineHeight: "1.6",
                                    }}
                                >
                                    {analysisResult.resume_text}
                                </pre>
                            </details>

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
                                Your resume will not be made publicly accessible.
                                External AI processing will be disclosed when we integrate it.
                            </p>
                        </div>

                    </div>

                </aside>

            </div>

        </div>
    );
}

export default ResumeUpload;
