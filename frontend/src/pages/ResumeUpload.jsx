import { useState } from "react";
import axios from "axios";
import {
    Upload,
    FileText,
    CheckCircle2,
    AlertCircle,
    X
} from "lucide-react";
import "./ResumeUpload.css";

const API_URL = "http://127.0.0.1:8000";

export default function ResumeUpload() {
    const [file, setFile] = useState(null);
    const [jobDescription, setJobDescription] = useState("");
    const [notice, setNotice] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [analysisResult, setAnalysisResult] = useState(null);

    const validateFile = (selectedFile) => {
        setNotice("");
        setError("");
        setAnalysisResult(null);

        if (!selectedFile) return;

        if (selectedFile.type !== "application/pdf") {
            setError("Please upload a PDF file only.");
            setFile(null);
            return;
        }

        if (selectedFile.size > 10 * 1024 * 1024) {
            setError("File size must be less than 10 MB.");
            setFile(null);
            return;
        }

        setFile(selectedFile);
        setNotice("File selected successfully! Your resume is ready to upload.");
    };

    const handleFileChange = (event) => {
        validateFile(event.target.files[0]);
        event.target.value = "";
    };

    const removeFile = () => {
        setFile(null);
        setNotice("");
        setError("");
        setAnalysisResult(null);
    };

    const handleAnalysis = async () => {
        if (!file) {
            setError("Please select a resume before continuing.");
            return;
        }

        setLoading(true);
        setError("");
        setNotice("");

        const formData = new FormData();
        formData.append("file", file);
        formData.append("job_description", jobDescription.trim());

        try {
            const token = localStorage.getItem("resumeaudit_token");

            const response = await axios.post(
                `${API_URL}/api/resumes/analyse`,
                formData,
                {
                    headers: {
                        "Content-Type": "multipart/form-data",
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            setAnalysisResult(response.data);
            setNotice(
                "Resume uploaded successfully! Your analysis is complete and saved."
            );
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                "Something went wrong while uploading your resume."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="resume-upload-page">

            <div className="upload-header">
                <h1>Resume Analysis</h1>
                <p>
                    Upload your resume and get insights to improve
                    your career opportunities.
                </p>
            </div>

            <div className="upload-container">

                <div className="upload-box">

                    <div className="upload-icon">
                        <Upload size={32} />
                    </div>

                    <h2>Upload your resume</h2>

                    <p>
                        Select your resume in PDF format.
                        Maximum file size: 10 MB.
                    </p>

                    <label className="upload-button">
                        <Upload size={17} />
                        Choose PDF
                        <input
                            type="file"
                            accept=".pdf,application/pdf"
                            onChange={handleFileChange}
                            hidden
                        />
                    </label>

                    {file && (
                        <div className="selected-file">

                            <div className="file-details">
                                <FileText size={22} />

                                <div>
                                    <strong>{file.name}</strong>
                                    <span>
                                        {(file.size / 1024).toFixed(1)} KB
                                    </span>
                                </div>
                            </div>

                            <div className="file-success">
                                <CheckCircle2 size={15} />
                                Ready to upload
                            </div>

                            <button
                                className="remove-file"
                                onClick={removeFile}
                                aria-label="Remove selected file"
                                type="button"
                            >
                                <X size={18} />
                            </button>

                        </div>
                    )}

                    <div className="jd-field">
                        <div className="jd-label-row">
                            <label htmlFor="job-description">Job description</label>
                            <span className="jd-optional">Optional</span>
                        </div>
                        <textarea
                            id="job-description"
                            className="jd-textarea"
                            value={jobDescription}
                            onChange={(e) => setJobDescription(e.target.value)}
                            placeholder="Paste the target job description here to get a role-specific match score and skill gap analysis…"
                            rows={5}
                        />
                        <div className="jd-footer">
                            <span>Improves job match &amp; Skill Gap insights</span>
                            <span>{jobDescription.length} characters</span>
                        </div>
                    </div>

                    {notice && (
                        <div className="upload-message success-message">
                            <CheckCircle2 size={18} />
                            <span>{notice}</span>
                        </div>
                    )}

                    {error && (
                        <div className="upload-message error-message">
                            <AlertCircle size={18} />
                            <span>{error}</span>
                        </div>
                    )}

                    <button
                        className="analyse-button"
                        onClick={handleAnalysis}
                        disabled={!file || loading}
                    >
                        {loading ? "Analysing..." : "Analyse my resume"}
                    </button>

                </div>

                {analysisResult && (
                    <div className="analysis-success">
                        <CheckCircle2 size={24} />
                        <div>
                            <h3>Analysis completed!</h3>
                            <p>
                                Your resume has been uploaded and
                                your analysis has been saved.
                            </p>
                        </div>
                    </div>
                )}

            </div>
        </div>
    );
}