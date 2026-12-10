import httpx
import json
import re

def ask_model(prompt: str) -> str:
    response = httpx.post(
        "http://localhost:11434/api/chat",
        json={
            "model": "qwen3.5:4b",
            "stream": False,
            "messages": [{"role": "user", "content": prompt}],
        },
        timeout=180,
    )
    response.raise_for_status()
    return response.json()["message"]["content"]

def make_summary(text: str, instructions: str = "") -> dict:
    # Формируем промпт, где даем четкие инструкции
    base_prompt = f"""
    Ты — учебный ассистент. Проанализируй следующий текст и составь конспект-справку.

    Отвечай ТОЛЬКО валидным объектом JSON, без текста до или после него, в точном формате:
    {{
    "theme": "string",
    "definitions": ["string", "..."],
    "examples": ["string", "..."],
    "conclusions": ["string", "..."]
    }}

    Ограничения:
    - Определения, примеры и выводы должны быть короткими фразами.
    - Если какой-либо раздел отсутствует в тексте, верни пустой список [].

    Дополнительные инструкции пользователя: {instructions or "нет"}

    
    Исходный текст: :
    \"\"\"
    {text}
    \"\"\"
    """

    raw = ask_model(base_prompt)
    ## print(raw)
    return _parse_json_response(raw)

def _parse_json_response(raw: str) -> dict:
    cleaned = raw.strip()

    # Remove blocs Markdown ```json ... ```
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```[a-zA-Z]*\s*", "", cleaned)
        cleaned = re.sub(r"\s*```$", "", cleaned)

    # Extract the first JSON object found
    match = re.search(r"\{.*\}", cleaned, re.DOTALL)
    if match:
        cleaned = match.group(0)

    try:
        data = json.loads(cleaned)
    except json.JSONDecodeError:
        # Fallback : on renvoie une structure vide mais valide
        return {
            "theme": "Synthèse indisponible",
            "definitions": [],
            "examples": [],
            "conclusions": [],
            "summary": raw,
        }

    # Normalize the data to ensure all required keys are present
    return {
        "theme": data.get("theme", ""),
        "definitions": data.get("definitions", []) or [],
        "examples": data.get("examples", []) or [],
        "conclusions": data.get("conclusions", []) or [],
    }
