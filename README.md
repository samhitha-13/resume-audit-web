# ResumeAudit

An AI-powered Resume Intelligence Platform that helps job seekers analyse, improve, and optimise their resumes against target job descriptions.

## Features

- **User Authentication:** Secure account registration, login, and JWT-based session handling with live password validation rules.
- **Resume Upload & Analysis:** PDF upload with an optional/target job description field for tailored evaluation.
- **ATS Compatibility Scoring:** Automated scoring and feedback to improve applicant tracking system readability.
- **Job Description Matching:** Compare your resume directly against a specific role's requirements.
- **Skills Gap Analysis:** Identify missing and matching skills with visual insights.
- **Resume Improvement Suggestions:** Actionable recommendations to strengthen bullet points and formatting.
- **AI Career Assistant:** Interactive assistant for resume and career guidance.
- **Analysis History & PDF Reports:** Review past analyses and export structured reports.

## Technology Stack

**Frontend**
- React
- Vite
- JavaScript
- Recharts

**Backend**
- Python
- FastAPI
- SQLAlchemy
- SQLite
- PyMuPDF (`pymupdf` / `fitz`)
- JWT & `pwdlib` for authentication

## Getting Started

### 1. Clone the repository

```bash
git clone [https://github.com/samhitha-13/resume-audit-web.git](https://github.com/samhitha-13/resume-audit-web.git)
cd resume-audit-web
