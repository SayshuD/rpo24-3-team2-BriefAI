import httpx

def ask_model(prompt: str) -> str:
    response = httpx.post(
        "http://localhost:11434/api/chat",
        json={
            "model": "gemma3:4b",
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
    Ты — профессиональный ассистент-конспектолог. Твоя задача — сделать конспект из предоставленного текста.
    Пиши связным, структурированным текстом (абзацами), не используй списки без необходимости.
    Выдавай ТОЛЬКО текст конспекта, без вводных слов типа "Вот ваш конспект".
    
    Текст для конспектирования:
    {text}
    """
    
    if instructions:
        base_prompt += f"\n\nДОПОЛНИТЕЛЬНОЕ ТРЕБОВАНИЕ ОТ ПОЛЬЗОВАТЕЛЯ: {instructions}"
    
    summary_text = ask_model(base_prompt)
    return {
        "title": "Конспект",
        "summary": summary_text,
        "original_length": len(text),
        "original_text": text # Сохраняем исходный текст для чата!
    }