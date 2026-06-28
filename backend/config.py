"""Configuration management for AI Gateway."""
import os
from typing import Optional


class Config:
    """Application configuration from environment variables."""

    # Mantle API
    MANTLE_BASE_URL: str = os.environ.get(
        "MANTLE_BASE_URL", "https://bedrock-mantle.us-east-1.api.aws"
    )
    MANTLE_API_KEY: str = os.environ.get("MANTLE_API_KEY", "")

    # Default model
    DEFAULT_MODEL: str = os.environ.get("DEFAULT_MODEL", "claude-sonnet-4-6")

    # AWS Services
    DYNAMODB_TABLE: str = os.environ.get("DYNAMODB_TABLE", "AIConversations")
    S3_BUCKET: str = os.environ.get("S3_BUCKET", "")

    # Logging
    LOG_LEVEL: str = os.environ.get("LOG_LEVEL", "INFO")

    # Cache
    CACHE_TTL: int = int(os.environ.get("CACHE_TTL", "300"))

    # Request limits
    MAX_REQUEST_SIZE: int = int(os.environ.get("MAX_REQUEST_SIZE", "20971520"))  # 20MB
    REQUEST_TIMEOUT: int = int(os.environ.get("REQUEST_TIMEOUT", "60"))

    # Rate limiting
    RATE_LIMIT_PER_MINUTE: int = int(os.environ.get("RATE_LIMIT_PER_MINUTE", "60"))

    @classmethod
    def validate(cls) -> Optional[str]:
        """Validate required configuration. Returns error message or None."""
        if not cls.MANTLE_API_KEY:
            return "MANTLE_API_KEY is required"
        if not cls.S3_BUCKET:
            return "S3_BUCKET is required"
        return None


# Model alias mapping
MODEL_ALIASES = {
    # Claude models
    "claude": "anthropic.claude-sonnet-4-6",
    "claude-opus": "anthropic.claude-opus-4-8",
    "claude-sonnet": "anthropic.claude-sonnet-4-6",
    "claude-haiku": "anthropic.claude-haiku-4-5-20251001",
    # Nova models
    "nova": "amazon.nova-pro-v1",
    "nova-pro": "amazon.nova-pro-v1",
    "nova-lite": "amazon.nova-lite-v1",
    # DeepSeek
    "deepseek": "deepseek.deepseek-v3",
    "deepseek-chat": "deepseek.deepseek-v3",
    "deepseek-coder": "deepseek.deepseek-coder-v2",
    # Qwen
    "qwen": "qwen.qwen2-5-vl",
    "qwen-vl": "qwen.qwen2-5-vl",
    # Gemma
    "gemma": "google.gemma-3-27b",
    # Mistral
    "mistral": "mistral.mistral-large-v2",
    "mistral-large": "mistral.mistral-large-v2",
    "mistral-small": "mistral.mistral-small-v2",
    # Llama
    "llama": "llama3.meta.llama3-2-90b",
    "llama-3": "llama3.meta.llama3-2-90b",
    "llama-70b": "llama3.meta.llama3-1-70b",
    # OpenAI OSS
    "gpt": "openai.gpt-4o",
    "gpt-4o": "openai.gpt-4o",
    "gpt-4o-mini": "openai.gpt-4o-mini",
    # GLM
    "glm": "glm.glm-4-9b-chat",
    # MiniMax
    "minimax": "minimax.minimax-text-01",
    # Nemotron
    "nemotron": "nvidia.nemotron-4-340b",
    # Kimi
    "kimi": "moonshotai.kimi-k2-5",
}
