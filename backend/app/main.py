import fastapi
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
async def summarize(file: UploadFile = File(...)):
    data = await file.read()
    if not data:
        raise HTTPException(status_code=400, detail="Empty file")

    try:
        text = extract.extract_text(file.filename, data)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    summary = llm.make_summary(text)
    return {
        "filename": file.filename,
        "original_length": len(text),
        "original_text": text,
        **summary,
    }

@app.post("/api/refine")
async def refine_summary(data: dict = Body(...)):
    original_text = data.get("original_text")
    user_request = data.get("user_request")
    
    if not original_text:
        return {"error": "Нет исходного текста"}
    
    refined_json = llm.make_summary(original_text, instructions=user_request)
    return refined_json

@app.get("/api/model-check")
def model_check():
    answer = llm.ask_model("Ответь одним словом: ты работаешь?")
    return {"model_answer": answer}