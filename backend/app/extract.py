import io
from pypdf import PdfReader
from docx import Document


def _from_txt(data: bytes) -> str:
    try:
        return data.decode("utf-8")
    except UnicodeDecodeError:
        return data.decode("cp1251")  # common encoding for Russian .txt files


def _from_pdf(data: bytes) -> str:
    reader = PdfReader(io.BytesIO(data))
    return "\n".join((page.extract_text() or "") for page in reader.pages)


def _from_docx(data: bytes) -> str:
    doc = Document(io.BytesIO(data))
    parts = [p.text for p in doc.paragraphs]
    for table in doc.tables:                      # include text inside tables
        for row in table.rows:
            parts.append(" ".join(cell.text for cell in row.cells))
    return "\n".join(parts)


def extract_text(filename: str, data: bytes) -> str:
    name = (filename or "").lower()
    try:
        if name.endswith(".pdf"):
            text = _from_pdf(data)
        elif name.endswith(".docx"):
            text = _from_docx(data)
        else:
            text = _from_txt(data)
    except Exception as e:
        raise ValueError(f"Ошибка чтения файла: {e}")

    if not text.strip():
        raise ValueError(
            "В файле не найден текст (возможно, это скан или картинки). "
            "Загрузите файл с текстом."
        )
    return text