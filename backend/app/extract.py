def extract_text(filename: str, data: bytes) -> str:
    try:
        # Пытаемся прочитать как текст (UTF-8)
        text = data.decode("utf-8")
        if not text.strip():
            raise ValueError("Файл пустой")
        return text
    except UnicodeDecodeError:
        # Если не получилось, значит там картинки или бинарный файл
        raise ValueError("Этот файл не содержит текста (возможно, это сканы или картинки). Пожалуйста, загрузите текстовый файл.")
    except Exception as e:
        raise ValueError(f"Ошибка чтения: {str(e)}")