
import fitz


def extract_text_from_pdf(pdf_bytes: bytes) -> str:
    try:
        document = fitz.open(
            stream=pdf_bytes,
            filetype="pdf"
        )

        extracted_text = []

        for page in document:
            extracted_text.append(page.get_text())

        document.close()

        text = "\n".join(extracted_text).strip()

        if not text:
            raise ValueError(
                "No readable text found. The PDF may be scanned."
            )

        return text

    except ValueError:
        raise

    except Exception as error:
        raise ValueError(
            f"Could not read this PDF: {str(error)}"
        )
