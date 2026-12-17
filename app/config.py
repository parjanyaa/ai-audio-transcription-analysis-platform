from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "AI Audio Transcription & Analysis Platform"
    assemblyai_api_key: str = ""
    gemini_api_key: str = ""
    max_upload_mb: int = 500

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


settings = Settings()

