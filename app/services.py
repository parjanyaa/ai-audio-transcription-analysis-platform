import json
import assemblyai as aai
from google import genai

from app.config import settings


ANALYSIS_PROMPT = """
You are an expert call-quality and sales analyst. Analyze the following call transcript.
Return ONLY valid JSON (no markdown) matching this structure:
{
  "executive_summary": "string",
  "call_type": "string",
  "participants": ["string"],
  "overall_sentiment": {"label":"string","score":0.0,"rationale":"string"},
  "key_topics": [{"topic":"string","importance":"high|medium|low","notes":"string"}],
  "customer_needs": ["string"],
  "objections": [{"objection":"string","response":"string","effectiveness":"high|medium|low"}],
  "action_items": [{"owner":"string","action":"string","due":"string","priority":"high|medium|low"}],
  "risks": [{"risk":"string","severity":"high|medium|low","mitigation":"string"}],
  "competitor_mentions": ["string"],
  "timeline": [{"moment":"string","event":"string"}],
  "coaching": [{"area":"string","observation":"string","recommendation":"string"}],
  "questions_asked": ["string"],
  "next_steps": ["string"],
  "scores": {"clarity":0,"empathy":0,"overall":0}
}

Use 0-100 for score values and 0.0-1.0 for sentiment score. Be evidence-based; state uncertainty if evidence is insufficient.

TRANSCRIPT:
"""


def transcribe_file(path: str) -> str:
    if not settings.assemblyai_api_key:
        raise RuntimeError("ASSEMBLYAI_API_KEY is not configured.")
    aai.settings.api_key = settings.assemblyai_api_key
    config = aai.TranscriptionConfig(speaker_labels=True)
    transcript = aai.Transcriber().transcribe(path, config)
    if transcript.status == aai.TranscriptStatus.error:
        raise RuntimeError(transcript.error or "AssemblyAI transcription failed.")
    if not transcript.text:
        raise RuntimeError("AssemblyAI returned an empty transcript.")

    if transcript.utterances:
        return "\n".join(
            f"Speaker {utterance.speaker}: {utterance.text}"
            for utterance in transcript.utterances
        )
    return transcript.text


def analyze_transcript(transcript: str) -> dict:
    if not settings.gemini_api_key:
        raise RuntimeError("GEMINI_API_KEY is not configured.")
    client = genai.Client(api_key=settings.gemini_api_key)
    response = client.models.generate_content(
        model="gemini-2.5-flash",
        contents=ANALYSIS_PROMPT + transcript,
        config={"response_mime_type": "application/json"},
    )
    text = (response.text or "").strip()
    try:
        return json.loads(text)
    except json.JSONDecodeError as exc:
        raise RuntimeError(f"Gemini returned invalid JSON: {exc}") from exc

