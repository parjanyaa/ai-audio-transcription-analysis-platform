import tempfile
from pathlib import Path

from fastapi import FastAPI, File, HTTPException, Request, UploadFile
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates

from app.config import settings
from app.services import analyze_transcript, transcribe_file


app = FastAPI(title=settings.app_name)
app.mount("/static", StaticFiles(directory="app/static"), name="static")
templates = Jinja2Templates(directory="app/templates")


@app.get("/", response_class=HTMLResponse)
def dashboard(request: Request):
    return templates.TemplateResponse(
        "index.html", {"request": request, "app_name": settings.app_name}
    )


@app.post("/api/analyze")
async def analyze(file: UploadFile = File(...)):
    if not file.filename:
        raise HTTPException(400, "A file name is required.")

    max_bytes = settings.max_upload_mb * 1024 * 1024
    size = 0
    suffix = Path(file.filename).suffix or ".audio"
    temp_path = None

    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as temp:
            temp_path = temp.name
            while chunk := await file.read(1024 * 1024):
                size += len(chunk)
                if size > max_bytes:
                    raise HTTPException(
                        413, f"File exceeds {settings.max_upload_mb} MB."
                    )
                temp.write(chunk)

        if size == 0:
            raise HTTPException(400, "The uploaded file is empty.")

        transcript = transcribe_file(temp_path)
        analysis = analyze_transcript(transcript)
        return {
            "filename": file.filename,
            "transcript": transcript,
            "analysis": analysis,
        }
    finally:
        if temp_path:
            Path(temp_path).unlink(missing_ok=True)
