
import re
from collections import Counter

from app.services.skills import SKILL_CATEGORIES


# These are heading aliases, not words to search for anywhere
# in the resume.
SECTION_ALIASES = {
    "Profile": [
        "profile", "summary", "objective", "about me"
    ],
    "Education": [
        "education", "education and training",
        "academic background"
    ],
    "Experience": [
        "experience", "work experience",
        "professional experience", "employment",
        "internship", "internships"
    ],
    "Projects": [
        "projects", "personal projects",
        "academic projects"
    ],
    "Skills": [
        "skills", "technical skills",
        "core competencies"
    ],
    "Certifications": [
        "certifications", "certificates"
    ],
    "Achievements": [
        "achievements", "awards", "accomplishments"
    ],
    "Activities": [
        "activities", "volunteering",
        "extracurricular activities", "leadership"
    ]
}

CORE_SECTIONS = [
    "Profile", "Education", "Experience",
    "Projects", "Skills"
]

# Common multi-word technical and professional skills.
EXTRA_SKILLS = [
    "data structures",
    "software engineering",
    "rest api",
    "rest apis",
    "problem solving",
    "object oriented programming",
    "database management systems",
    "computer networks",
    "operating systems",
    "natural language processing",
    "computer vision",
    "version control",
    "human computer interaction",
    "research methodology",
    "communication skills"
]

NON_PHONE_LABELS = [
    "id:", "date of birth", "dob:",
    "nationality", "place of birth",
    "postal code", "pin code"
]


def normalise_heading(line):
    """Clean a possible heading before comparing it."""
    line = line.strip().lower()

    line = re.sub(r"^[\W_]+|[\W_]+$", "", line)

    line = re.sub(r"\s+", " ", line)

    return line


def find_sections(text):
    found = []

    for line in text.splitlines():
        heading = normalise_heading(line)

        for section, aliases in SECTION_ALIASES.items():
            if heading in aliases:
                if section not in found:
                    found.append(section)

    return found


def extract_contact_information(text):
    emails = re.findall(
        r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}",
        text
    )

    phone_numbers = {}

    for line in text.splitlines():
        lower_line = line.lower()

        # Never interpret an identification or birth-date line
        # as a phone number.
        if any(label in lower_line for label in NON_PHONE_LABELS):
            continue

        # Prefer explicitly labelled phone numbers.
        if not any(
            label in lower_line
            for label in ["phone", "mobile", "whatsapp"]
        ):
            continue

        candidates = re.findall(
            r"\+?\d[\d\s().-]{7,}\d",
            line
        )

        for candidate in candidates:
            digits = re.sub(r"\D", "", candidate)

            if 10 <= len(digits) <= 15:
                phone_numbers[digits] = candidate.strip()

    links = re.findall(
        r"(?:https?://|www\.)[^\s]+",
        text,
        re.IGNORECASE
    )

    # Recognise LinkedIn and GitHub references even when
    # they are written as names rather than full URLs.
    lower_text = text.lower()

    if "linkedin" in lower_text:
        links.append("LinkedIn profile mentioned")

    if "github" in lower_text:
        links.append("GitHub profile mentioned")

    return {
        "emails": sorted(set(emails)),
        "phone_numbers": list(phone_numbers.values()),
        "links": sorted(set(links))
    }


def extract_skills(text):
    normalized = text.lower()
    results = {}

    all_categories = dict(SKILL_CATEGORIES)

    all_categories["Additional Skills"] = EXTRA_SKILLS

    for category, skills in all_categories.items():
        matches = []

        for skill in skills:
            pattern = (
                r"(?<!\w)"
                + re.escape(skill.lower())
                + r"(?!\w)"
            )

            if re.search(pattern, normalized):
                matches.append(skill.lower())

        if matches:
            results[category] = sorted(set(matches))

    return results


def flatten_skills(skills_by_category):
    return sorted({
        skill.lower()
        for skills in skills_by_category.values()
        for skill in skills
    })


def compare_with_job_description(
    resume_text,
    job_description,
    resume_skills
):
    if not job_description.strip():
        return {
            "provided": False,
            "match_score": None,
            "keywords_found": [],
            "keywords_missing": [],
            "required_skills_found": [],
            "required_skills_missing": [],
            "total_keywords": 0,
            "matched_keyword_count": 0,
            "message": "Add a job description to calculate a match score."
        }

    job_skills = flatten_skills(
        extract_skills(job_description)
    )

    resume_skill_set = set(resume_skills)

    matched = sorted(
        set(job_skills) & resume_skill_set
    )

    missing = sorted(
        set(job_skills) - resume_skill_set
    )

    if job_skills:
        score = round(
            len(matched) / len(job_skills) * 100
        )
    else:
        score = 0

    return {
        "provided": True,
        "match_score": score,
        "keywords_found": matched,
        "keywords_missing": missing,
        "required_skills_found": matched,
        "required_skills_missing": missing,
        "total_keywords": len(job_skills),
        "matched_keyword_count": len(matched),
        "message": (
            "This score measures overlap between detected skills. "
            "It does not guarantee ATS selection or hiring."
        )
    }


def calculate_scores(
    text,
    sections,
    contacts,
    skills,
    word_count
):
    # Structure: reward actual detected headings.
    structure_score = round(
        len(set(sections) & set(CORE_SECTIONS))
        / len(CORE_SECTIONS) * 100
    )

    # Contact information.
    contact_score = 0

    if contacts["emails"]:
        contact_score += 50

    if contacts["phone_numbers"]:
        contact_score += 30

    if contacts["links"]:
        contact_score += 20

    # Content: simple evidence-based indicators.
    content_score = 100

    if word_count < 100:
        content_score -= 45
    elif word_count < 200:
        content_score -= 20
    elif word_count > 1000:
        content_score -= 20

    if not skills:
        content_score -= 25

    if not re.search(r"\b\d+%?\b", text):
        content_score -= 10

    bullet_count = len(
        re.findall(r"(?m)^\s*(?:[-•*▪])\s+", text)
    )

    if bullet_count == 0:
        content_score -= 10

    content_score = max(0, min(100, content_score))

    # These are heuristic estimates, not actual ATS vendor scores.
    ats_score = round(
        structure_score * 0.40
        + contact_score * 0.25
        + content_score * 0.35
    )

    overall_score = round(
        structure_score * 0.40
        + contact_score * 0.20
        + content_score * 0.40
    )

    return {
        "overall_score": overall_score,
        "ats_score": ats_score,
        "score_breakdown": {
            "structure": structure_score,
            "contact_information": contact_score,
            "content_quality": content_score
        }
    }


def generate_suggestions(
    sections,
    contacts,
    skills,
    word_count,
    comparison
):
    suggestions = []

    if not contacts["emails"]:
        suggestions.append(
            "Add a professional email address."
        )

    if not contacts["phone_numbers"]:
        suggestions.append(
            "Consider adding a contact phone number."
        )

    if not contacts["links"]:
        suggestions.append(
            "Consider including a relevant LinkedIn or GitHub profile."
        )

    if "Education" not in sections:
        suggestions.append(
            "Add a clearly labelled Education section."
        )

    if "Skills" not in sections:
        suggestions.append(
            "Add a dedicated Skills section."
        )

    if "Projects" not in sections and "Experience" not in sections:
        suggestions.append(
            "Include relevant projects, internships or work experience."
        )

    if word_count < 100:
        suggestions.append(
            "Your resume contains relatively little text. "
            "Add relevant details about your work and achievements."
        )

    if word_count > 1000:
        suggestions.append(
            "Review your resume for repetitive or unnecessary content."
        )

    if comparison["provided"]:
        if comparison["required_skills_missing"]:
            missing = ", ".join(
                comparison["required_skills_missing"]
            )

            suggestions.append(
                "The job description mentions skills not detected "
                f"in your resume: {missing}. Include them only if "
                "you genuinely possess those skills."
            )

    if not suggestions:
        suggestions.append(
            "Review your resume for clarity, relevance and measurable achievements."
        )

    return suggestions


def analyse_resume_text(text, job_description=""):
    word_count = len(text.split())

    sections = find_sections(text)
    contacts = extract_contact_information(text)
    skills = extract_skills(text)

    flat_skills = flatten_skills(skills)

    scores = calculate_scores(
        text,
        sections,
        contacts,
        skills,
        word_count
    )

    comparison = compare_with_job_description(
        text,
        job_description,
        flat_skills
    )

    suggestions = generate_suggestions(
        sections,
        contacts,
        skills,
        word_count,
        comparison
    )

    missing_sections = [
        section
        for section in SECTION_ALIASES
        if section not in sections
    ]

    return {
        "word_count": word_count,
        "sections_found": sections,
        "sections_missing": missing_sections,
        "contact_information": contacts,
        "skills_found": skills,
        "skills_count": len(flat_skills),
        "overall_score": scores["overall_score"],
        "ats_score": scores["ats_score"],
        "score_breakdown": scores["score_breakdown"],
        "job_description_match": comparison,
        "suggestions": suggestions,
        "scoring_disclaimer": (
            "Scores are heuristic estimates based on extracted text. "
            "They are not validated ATS vendor scores and do not "
            "guarantee interview selection or employment."
        )
    }
