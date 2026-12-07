import httpx

def ask_model(prompt: str) -> str:
    response = httpx.post(
        "http://localhost:11434/api/chat",
        json={
            "model": "gemma3:4b",
            "stream": False,
            "messages": [{"role": "user", "content": prompt}],
        },
        timeout=120, # Ждем до 2 минут, пока модель думает
    )
    response.raise_for_status()
    return response.json()["message"]["content"]

def make_summary(text: str) -> dict:
    prompt = f"Сделай краткий конспект следующего текста. Выдели главное. Текст: {text}"
    summary_text = ask_model(prompt)
    return {
        "title": "Конспект от ИИ",
        "summary": summary_text,
        "original_length": len(text)
    }