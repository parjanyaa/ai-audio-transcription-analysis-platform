# AI Audio Transcription & Analysis Platform

A FastAPI application that transcribes uploaded audio with AssemblyAI and generates call-analysis insights with Gemini.

## Features

- Upload and analyze audio recordings
- AssemblyAI transcription with speaker diarization
- Gemini-generated summaries, sentiment, topics, actions, risks, and coaching
- Responsive analysis dashboard
- REST API and Swagger documentation
- No database or permanent uploaded-file storage

## Setup
Add your API keys to `.env`:

## Run
py -m uvicorn app.main:app --reload --port 8001


Open `http://127.0.0.1:8001` for the dashboard or `http://127.0.0.1:8001/docs` for the API.

## API

`POST /api/analyze` accepts multipart field `file` and returns the transcript and Gemini analysis.
