import json
import os
import re
import uuid
from datetime import datetime, timezone
from pathlib import Path
from xml.sax.saxutils import escape

from fastapi import APIRouter, UploadFile, File, Form, HTTPException, Depends
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session, joinedload
from reportlab.lib.pagesizes import A4
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, ListFlowable, ListItem
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors
from reportlab.lib.units import mm

from app.config import settings
from app.database import get_db
from app.models.user import User
from app.models.resume import Resume, Analysis
from app.models.conversations import Conversation, Message
from app.routes.auth import get_current_user
from app.services.pdf_service import extract_text_from_pdf
from app.services.analysis_service import analyse_resume_text

router = APIRouter()


def _owned_resume(db: Session, resume_id: int, user_id: int):
    resume = db.query(Resume).filter(
        Resume.id == resume_id, Resume.user_id == user_id
    ).first()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found.")
    return resume


def _owned_analysis(db: Session, analysis_id: int, user_id: int):
    item = db.query(Analysis).join(Resume).filter(
        Analysis.id == analysis_id, Resume.user_id == user_id
    ).first()
    if not item:
        raise HTTPException(status_code=404, detail="Analysis not found.")
    return item


def _analysis_payload(item: Analysis):
    try:
        result = json.loads(item.result_json)
    except (TypeError, json.JSONDecodeError):
        result = {}
    return {
        "id": item.id,
        "resume_id": item.resume_id,
        "job_description": item.job_description or "",
        "overall_score": item.overall_score,
        "ats_score": item.ats_score,
        "match_score": item.match_score,
        "created_at": item.created_at.isoformat() if item.created_at else None,
        "analysis": result,
    }


@router.post("/analyse")
async def analyse_resume(
    file: UploadFile = File(...),
    job_description: str = Form(""),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")
    pdf_bytes = await file.read()
    if not pdf_bytes:
        raise HTTPException(status_code=400, detail="The uploaded file is empty.")
    if len(pdf_bytes) > settings.MAX_FILE_SIZE:
        raise HTTPException(status_code=413, detail="File size cannot exceed 10 MB.")
    if not pdf_bytes.startswith(b"%PDF-"):
        raise HTTPException(status_code=400, detail="Invalid PDF file.")

    try:
        resume_text = extract_text_from_pdf(pdf_bytes)
        analysis = analyse_resume_text(resume_text, job_description.strip())
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error))
    except Exception:
        raise HTTPException(status_code=500, detail="An unexpected error occurred during analysis.")

    upload_dir = Path(settings.UPLOAD_DIR).resolve()
    upload_dir.mkdir(parents=True, exist_ok=True)
    safe_name = f"{uuid.uuid4().hex}.pdf"
    stored_path = upload_dir / safe_name
    stored_path.write_bytes(pdf_bytes)

    resume = Resume(
        user_id=current_user.id,
        filename=Path(file.filename).name[:255],
        file_path=str(stored_path),
        extracted_text=resume_text,
    )
    db.add(resume)
    db.flush()

    match = analysis.get("job_description_match") or {}
    record = Analysis(
        resume_id=resume.id,
        job_description=job_description.strip(),
        result_json=json.dumps(analysis),
        overall_score=analysis.get("overall_score"),
        ats_score=analysis.get("ats_score"),
        match_score=match.get("match_score"),
    )
    db.add(record)
    db.commit()
    db.refresh(resume)
    db.refresh(record)

    return {
        "success": True,
        "resume_id": resume.id,
        "analysis_id": record.id,
        "filename": resume.filename,
        "character_count": len(resume_text),
        "resume_text": resume_text,
        "job_description_provided": bool(job_description.strip()),
        "job_description": job_description.strip(),
        "message": "Resume successfully extracted, analysed and saved.",
        "analysis": analysis,
    }


@router.get("/")
def list_resumes(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.query(Resume).filter(Resume.user_id == current_user.id).order_by(Resume.created_at.desc()).all()
    return {"items": [{
        "id": r.id, "filename": r.filename,
        "created_at": r.created_at.isoformat() if r.created_at else None,
        "analysis_count": len(r.analyses),
        "latest_score": r.analyses[-1].overall_score if r.analyses else None,
    } for r in rows]}


@router.get("/history")
def analysis_history(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.query(Analysis).join(Resume).filter(
        Resume.user_id == current_user.id
    ).order_by(Analysis.created_at.desc()).all()
    return {"items": [{
        **_analysis_payload(a),
        "filename": a.resume.filename,
    } for a in rows]}


@router.get("/dashboard")
def dashboard(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.query(Analysis).join(Resume).filter(
        Resume.user_id == current_user.id
    ).order_by(Analysis.created_at.asc()).all()
    resumes = db.query(Resume).filter(Resume.user_id == current_user.id).all()
    overall = [a.overall_score for a in rows if a.overall_score is not None]
    matches = [a.match_score for a in rows if a.match_score is not None]
    skills = set()
    missing = set()
    for a in rows:
        try:
            data = json.loads(a.result_json)
            for values in (data.get("skills_found") or {}).values():
                skills.update(values)
            match = data.get("job_description_match") or {}
            missing.update(match.get("keywords_missing") or [])
        except Exception:
            pass
    return {
        "total_analyses": len(rows),
        "total_resumes": len(resumes),
        "average_score": round(sum(overall) / len(overall)) if overall else 0,
        "average_match": round(sum(matches) / len(matches)) if matches else 0,
        "skills_identified": len(skills),
        "skills_to_improve": len(missing),
        "recent": [{
            **_analysis_payload(a),
            "filename": a.resume.filename,
        } for a in rows[-5:][::-1]],
        "trend": [{
            "date": a.created_at.strftime("%d %b") if a.created_at else "",
            "score": a.overall_score or 0,
        } for a in rows[-10:]],
    }


@router.get("/analyses/{analysis_id}")
def get_analysis(analysis_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return _analysis_payload(_owned_analysis(db, analysis_id, current_user.id))


@router.patch("/{resume_id}")
def rename_resume(resume_id: int, payload: dict, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    resume = _owned_resume(db, resume_id, current_user.id)
    name = str(payload.get("filename", "")).strip()
    if not name:
        raise HTTPException(status_code=400, detail="A filename is required.")
    if not name.lower().endswith(".pdf"):
        name += ".pdf"
    resume.filename = Path(name).name[:255]
    db.commit()
    return {"success": True, "filename": resume.filename}


@router.delete("/{resume_id}")
def delete_resume(resume_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    resume = _owned_resume(db, resume_id, current_user.id)
    path = Path(resume.file_path)
    db.delete(resume)
    db.commit()
    try:
        if path.exists():
            path.unlink()
    except OSError:
        pass
    return {"success": True, "message": "Resume and its analysis history were deleted."}


@router.get("/reports/{analysis_id}")
def download_report(analysis_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    record = _owned_analysis(db, analysis_id, current_user.id)
    data = json.loads(record.result_json)
    report_dir = Path(settings.REPORT_DIR).resolve()
    report_dir.mkdir(parents=True, exist_ok=True)
    output = report_dir / f"resumeaudit_report_{analysis_id}.pdf"

    styles = getSampleStyleSheet()
    styles.add(ParagraphStyle(name="RAHeading", parent=styles["Heading1"], textColor=colors.HexColor("#294767"), spaceAfter=8))
    styles.add(ParagraphStyle(name="RABody", parent=styles["BodyText"], leading=15, spaceAfter=6))
    story = [
        Paragraph("ResumeAudit Analysis Report", styles["RAHeading"]),
        Paragraph(f"<b>Resume:</b> {escape(record.resume.filename)}", styles["RABody"]),
        Paragraph(f"<b>Generated:</b> {record.created_at.strftime('%d %B %Y, %H:%M')}", styles["RABody"]),
        Spacer(1, 5 * mm),
        Paragraph("Score overview", styles["Heading2"]),
        Paragraph(f"Overall score: {data.get('overall_score', 0)}/100", styles["RABody"]),
        Paragraph(f"ATS estimate: {data.get('ats_score', 0)}/100", styles["RABody"]),
    ]
    match = data.get("job_description_match") or {}
    if match.get("provided"):
        story.append(Paragraph(f"Job description skill overlap: {match.get('match_score', 0)}/100", styles["RABody"]))
        story.append(Paragraph("Matched skills: " + (", ".join(match.get("keywords_found", [])) or "None detected"), styles["RABody"]))
        story.append(Paragraph("Skills not detected: " + (", ".join(match.get("keywords_missing", [])) or "None"), styles["RABody"]))
    story += [Spacer(1, 4 * mm), Paragraph("Detected skills", styles["Heading2"])]
    skill_lines = []
    for category, values in (data.get("skills_found") or {}).items():
        skill_lines.append(Paragraph(f"<b>{category}:</b> {', '.join(values)}", styles["RABody"]))
    story.extend(skill_lines or [Paragraph("No skills detected.", styles["RABody"])])
    story += [Spacer(1, 4 * mm), Paragraph("Recommendations", styles["Heading2"])]
    recs = data.get("suggestions") or ["No recommendations available."]
    story.append(ListFlowable([ListItem(Paragraph(escape(str(x)), styles["RABody"])) for x in recs], bulletType="bullet"))
    story += [Spacer(1, 4 * mm), Paragraph(data.get("scoring_disclaimer", ""), styles["Italic"])]
    SimpleDocTemplate(str(output), pagesize=A4, rightMargin=18*mm, leftMargin=18*mm, topMargin=18*mm, bottomMargin=18*mm).build(story)
    return FileResponse(output, media_type="application/pdf", filename=output.name)


@router.post("/chat")
def career_chat(payload: dict, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    message = str(payload.get("message", "")).strip()
    if not message:
        raise HTTPException(status_code=400, detail="Message cannot be empty.")
    conversation_id = payload.get("conversation_id")
    conversation = None
    if conversation_id:
        conversation = db.query(Conversation).filter(
            Conversation.id == int(conversation_id), Conversation.user_id == current_user.id
        ).first()
        if not conversation:
            raise HTTPException(status_code=404, detail="Conversation not found.")
    else:
        conversation = Conversation(user_id=current_user.id, title=message[:70])
        db.add(conversation)
        db.flush()

    db.add(Message(conversation_id=conversation.id, role="user", content=message))
    lower = message.lower()
    if any(k in lower for k in ["resume", "cv", "ats", "bullet", "experience", "project"]):
        answer = ("I can help you improve your resume. Start by using specific action verbs, "
                  "describe the task you completed, name the tools you genuinely used, and add "
                  "measurable outcomes only when you can verify them. Paste a bullet point and "
                  "I'll suggest a clearer version without inventing experience.")
    elif any(k in lower for k in ["interview", "technical", "dsa", "java", "python"]):
        answer = ("For interview preparation, practise explaining your projects, core CS concepts, "
                  "and problem-solving approach aloud. Use STAR (Situation, Task, Action, Result) "
                  "for behavioural questions. Tell me the role and topic and I can create a focused practice set.")
    elif any(k in lower for k in ["skill", "learn", "roadmap", "career"]):
        answer = ("Choose one target role first, then compare its recurring requirements with your current skills. "
                  "Prioritise fundamentals, build one demonstrable project, document it clearly, and review progress weekly.")
    else:
        answer = ("I’m the ResumeAudit career helper. I can guide you on resume structure, ATS-friendly wording, "
                  "job-description matching, skill development and interview preparation. "
                  "Share your target role or a resume bullet to get more specific guidance.")
    db.add(Message(conversation_id=conversation.id, role="assistant", content=answer))
    db.commit()
    db.refresh(conversation)
    return {"conversation_id": conversation.id, "title": conversation.title, "reply": answer}


@router.get("/conversations")
def list_conversations(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.query(Conversation).filter(Conversation.user_id == current_user.id).order_by(Conversation.created_at.desc()).all()
    return {"items": [{"id": c.id, "title": c.title, "created_at": c.created_at.isoformat()} for c in rows]}


@router.get("/conversations/{conversation_id}")
def get_conversation(conversation_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    row = db.query(Conversation).filter(Conversation.id == conversation_id, Conversation.user_id == current_user.id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    return {"id": row.id, "title": row.title, "messages": [{"role": m.role, "content": m.content, "created_at": m.created_at.isoformat()} for m in row.messages]}
