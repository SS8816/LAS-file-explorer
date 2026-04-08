"""
Configuration management using pydantic-settings.
Loads environment variables and provides type-safe config access.
"""
from enum import Enum
from typing import Optional
import secrets
from pydantic_settings import BaseSettings, SettingsConfigDict


class AIProvider(str, Enum):
    """Supported AI providers."""
    CLAUDE = "claude"
    OPENAI = "openai"
    GEMINI = "gemini"


class Settings(BaseSettings):
    """Application settings with environment variable support."""

    # Server
    port: int = 8000
    environment: str = "development"

    # Database
    database_url: str

    # AWS S3
    aws_access_key_id: str
    aws_secret_access_key: str
    aws_region: str = "us-east-1"
    aws_s3_bucket: str

    # AI Provider Configuration
    ai_provider: AIProvider = AIProvider.CLAUDE

    # AI API Keys
    anthropic_api_key: Optional[str] = None
    openai_api_key: Optional[str] = None
    gemini_api_key: Optional[str] = None

    # JWT Auth
    jwt_secret_key: str = secrets.token_urlsafe(32)  # Override in .env for production!
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60 * 24 * 7  # 7 days

    # CORS
    allowed_origins: str = "http://localhost:5173,http://localhost:3000"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False
    )

    @property
    def cors_origins(self) -> list[str]:
        """Parse CORS origins from comma-separated string."""
        return [origin.strip() for origin in self.allowed_origins.split(",")]

    def get_ai_api_key(self) -> str:
        """Get the API key for the configured AI provider."""
        if self.ai_provider == AIProvider.CLAUDE:
            if not self.anthropic_api_key:
                raise ValueError("ANTHROPIC_API_KEY not set but AI_PROVIDER is 'claude'")
            return self.anthropic_api_key
        elif self.ai_provider == AIProvider.OPENAI:
            if not self.openai_api_key:
                raise ValueError("OPENAI_API_KEY not set but AI_PROVIDER is 'openai'")
            return self.openai_api_key
        elif self.ai_provider == AIProvider.GEMINI:
            if not self.gemini_api_key:
                raise ValueError("GEMINI_API_KEY not set but AI_PROVIDER is 'gemini'")
            return self.gemini_api_key
        else:
            raise ValueError(f"Unknown AI provider: {self.ai_provider}")


# Global settings instance
settings = Settings()
