from fastapi import FastAPI, File, UploadFile, Body, HTTPException
from fastapi.responses import HTMLResponse
from fastapi.middleware.cors import CORSMiddleware
from app import extract, llm, storage
import os

app = FastAPI(title="BriefAI")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/", response_class=HTMLResponse)
def index():
    file_path = os.path.join("app", "templates", "index.html")
    with open(file_path, encoding="utf-8") as f:
        return f.read()

@app.post("/api/summarize")
async def summarize_file(file: UploadFile = File(...)):
    try:
        data = await file.read()
        text = extract.extract_text(file.filename, data)
        summary = llm.make_summary(text)
        return summary
    except ValueError as e:
        # Отправляем ошибку 400 (Bad Request) с нашим текстом
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail="Внутренняя ошибка сервера")

@app.post("/api/refine")
async def refine_summary(data: dict = Body(...)):
    original_text = data.get("original_text")
    user_request = data.get("user_request")
    
    if not original_text:
        return {"error": "Нет исходного текста"}
    
    summary = llm.make_summary(original_text, instructions=user_request)
    return {"refined_summary": summary["summary"]}

@app.get("/api/model-check")
def model_check():
    answer = llm.ask_model("Ответь одним словом: ты работаешь?")
    return {"model_answer": answer}