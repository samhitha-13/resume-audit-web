
from fastapi import APIRouter, UploadFile, File, Form, HTTPException

from app.services.pdf_service import extract_text_from_pdf
from app.services.analysis_service import analyse_resume_text

router = APIRouter()

MAX_FILE_SIZE = 10 * 1024 * 1024


@router.post("/analyse")
async def analyse_resume(
    file: UploadFile = File(...),
    job_description: str = Form("")
):
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=400,
            detail="Only PDF files are supported."
        )

    pdf_bytes = await file.read()

    if not pdf_bytes:
        raise HTTPException(
            status_code=400,
            detail="The uploaded file is empty."
        )

    if len(pdf_bytes) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="File size cannot exceed 10 MB."
        )

    if not pdf_bytes.startswith(b"%PDF-"):
        raise HTTPException(
            status_code=400,
            detail="Invalid PDF file."
        )

    try:
        resume_text = extract_text_from_pdf(pdf_bytes)

        # Run our rule-based analysis engine
        analysis = analyse_resume_text(resume_text)

    except ValueError as error:
        raise HTTPException(
            status_code=422,
            detail=str(error)
        )

    except Exception as error:
        print("Analysis error:", error)

        raise HTTPException(
            status_code=500,
            detail="An unexpected error occurred during resume analysis."
        )

    return {
        "success": True,
        "filename": file.filename,
        "character_count": len(resume_text),
        "resume_text": resume_text,
        "job_description_provided": bool(job_description.strip()),
        "job_description": job_description.strip(),
        "message": "Resume successfully extracted and analysed.",
        "analysis": analysis
    }
