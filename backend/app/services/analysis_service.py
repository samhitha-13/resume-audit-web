
import re
from app.services.skills import SKILL_CATEGORIES


SECTION_KEYWORDS = {
    "Profile": ["profile", "summary", "objective", "about me"],
    "Education": ["education", "academic background"],
    "Experience": [
        "experience", "work experience",
        "employment", "internship"
    ],
    "Projects": ["projects", "personal projects", "academic projects"],
    "Skills": ["skills", "technical skills", "core competencies"],
    "Certifications": ["certifications", "certificates"],
    "Achievements": ["achievements", "awards", "accomplishments"],
    "Activities": [
        "activities", "volunteering",
        "extracurricular", "leadership"
    ]
}


def find_sections(text):
    normalized_text = text.lower()
    found_sections = []

    for section, keywords in SECTION_KEYWORDS.items():
        for keyword in keywords:
            pattern = r"(?<!\w)" + re.escape(keyword) + r"(?!\w)"

            if re.search(pattern, normalized_text):
                found_sections.append(section)
                break

    return found_sections


def extract_contact_information(text):
    emails = re.findall(
        r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}",
        text
    )

    phone_numbers = re.findall(
        r"(?<!\w)(?:\+?\d[\d\s().-]{7,}\d)(?!\w)",
        text
    )

    links = re.findall(
        r"(?:https?://|www\.)\S+",
        text,
        re.IGNORECASE
    )

    return {
        "emails": list(set(emails)),
        "phone_numbers": list(set(phone_numbers)),
        "links": list(set(links))
    }


def extract_skills(text):
    normalized_text = text.lower()
    results = {}

    for category, skills in SKILL_CATEGORIES.items():
        matched_skills = []

        for skill in skills:
            pattern = r"(?<!\w)" + re.escape(skill) + r"(?!\w)"

            if re.search(pattern, normalized_text):
                matched_skills.append(skill)

        if matched_skills:
            results[category] = matched_skills

    return results


def generate_suggestions(sections, contacts, skills, word_count):
    suggestions = []

    if not contacts["emails"]:
        suggestions.append(
            "Add a professional email address to your resume."
        )

    if not contacts["phone_numbers"]:
        suggestions.append(
            "Consider including a contact phone number."
        )

    if not contacts["links"]:
        suggestions.append(
            "Consider adding relevant professional links such as GitHub or LinkedIn."
        )

    if "Education" not in sections:
        suggestions.append(
            "Add a clearly labelled Education section."
        )

    if "Skills" not in sections:
        suggestions.append(
            "Add a dedicated Skills section highlighting relevant abilities."
        )

    if "Projects" not in sections and "Experience" not in sections:
        suggestions.append(
            "Consider including projects, internships or professional experience."
        )

    if word_count < 100:
        suggestions.append(
            "Your resume contains relatively little text. Consider adding more relevant detail."
        )

    if word_count > 1000:
        suggestions.append(
            "Consider reviewing your resume for unnecessary or repetitive content."
        )

    if not skills:
        suggestions.append(
            "Add clearly stated technical or professional skills relevant to your target role."
        )

    if not suggestions:
        suggestions.append(
            "Your resume contains several common sections. Review each section for relevance and clarity."
        )

    return suggestions


def analyse_resume_text(text):
    words = text.split()
    word_count = len(words)

    sections = find_sections(text)
    contacts = extract_contact_information(text)
    skills = extract_skills(text)

    suggestions = generate_suggestions(
        sections,
        contacts,
        skills,
        word_count
    )

    return {
        "word_count": word_count,
        "sections_found": sections,
        "sections_missing": [
            section
            for section in SECTION_KEYWORDS
            if section not in sections
        ],
        "contact_information": contacts,
        "skills_found": skills,
        "suggestions": suggestions
    }
