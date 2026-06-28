"""Utility functions for AI Gateway."""
import json
import hashlib
import re
import time
from typing import Any, Dict, Optional
from datetime import datetime


def generate_id(prefix: str = "") -> str:
    """Generate unique ID with optional prefix."""
    timestamp = int(time.time() * 1000)
    random_part = hashlib.sha256(
        f"{time.time_ns()}{prefix}".encode()
    ).hexdigest()[:8]
    return f"{prefix}{timestamp}-{random_part}"


def resolve_model_alias(model_name: str, aliases: Dict[str, str]) -> str:
    """Resolve model alias to full model ID."""
    return aliases.get(model_name, model_name)


def now_iso() -> str:
    """Return current UTC time in ISO format."""
    return datetime.utcnow().isoformat() + "Z"


def json_response(
    status_code: int,
    body: Dict[str, Any],
    headers: Optional[Dict[str, str]] = None,
) -> Dict[str, Any]:
    """Build API Gateway compatible response."""
    response_headers = {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
    }
    if headers:
        response_headers.update(headers)

    return {
        "statusCode": status_code,
        "headers": response_headers,
        "body": json.dumps(body),
    }


def error_response(
    message: str,
    error_type: str = "api_error",
    code: str = "internal_error",
    status_code: int = 500,
) -> Dict[str, Any]:
    """Build OpenAI-compatible error response."""
    return json_response(
        status_code,
        {"error": {"message": message, "type": error_type, "code": code}},
    )


def validate_api_key(headers: Dict[str, str], valid_keys: list) -> Optional[str]:
    """Extract and validate API key from Authorization header."""
    auth = headers.get("Authorization", "")
    if not auth.startswith("Bearer "):
        return None
    key = auth[7:]
    return key if key in valid_keys else None


def parse_body(event: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    """Parse and return JSON body from Lambda event."""
    try:
        body = event.get("body", "{}")
        if event.get("isBase64Encoded"):
            import base64
            body = base64.b64decode(body).decode("utf-8")
        return json.loads(body) if body else {}
    except (json.JSONDecodeError, UnicodeDecodeError):
        return None


def sanitize_filename(filename: str) -> str:
    """Sanitize filename for S3 storage."""
    return re.sub(r'[^a-zA-Z0-9._-]', '_', filename)[:255]


def truncate_text(text: str, max_length: int = 100) -> str:
    """Truncate text for conversation titles."""
    if len(text) <= max_length:
        return text
    return text[:max_length].rsplit(" ", 1)[0] + "..."
