"""AWS Lambda handler for AI Gateway."""
import json
import logging
import sys
from typing import Any, Dict, Optional

# Handle Optional import for Python 3.12
from typing import TYPE_CHECKING

# Import services
from config import Config
from services.chat import ChatService
from services.models import ModelService
from services.files import FileService
from services.storage import ConversationService
from services.tools import ToolService
from router import Router
from utils import json_response, error_response


# Configure structured logging
logger = logging.getLogger()
logger.setLevel(getattr(logging, Config.LOG_LEVEL, logging.INFO))

formatter = logging.Formatter(
    json.dumps({
        "timestamp": "%(asctime)s",
        "level": "%(levelname)s",
        "message": "%(message)s",
    })
)
for handler in logger.handlers:
    handler.setFormatter(formatter)


# Initialize services (cold start)
def get_services():
    """Initialize and return all services."""
    config = Config()

    model_service = ModelService(
        config.MANTLE_BASE_URL,
        config.MANTLE_API_KEY,
        config.CACHE_TTL,
    )

    conversation_service = ConversationService(
        config.DYNAMODB_TABLE,
    )

    file_service = FileService(
        config.S3_BUCKET,
    )

    chat_service = ChatService(
        config.MANTLE_BASE_URL,
        config.MANTLE_API_KEY,
        config.DEFAULT_MODEL,
        conversation_service,
    )

    tool_service = ToolService()

    return Router(
        chat_service=chat_service,
        model_service=model_service,
        file_service=file_service,
        conversation_service=conversation_service,
        tool_service=tool_service,
        config=config,
    )


# Global router instance (initialized on cold start)
_router: Optional[Router] = None


def handler(event: Dict[str, Any], context: Any) -> Dict[str, Any]:
    """Main Lambda handler."""
    global _router

    # Initialize router on first invocation
    if _router is None:
        try:
            _router = get_services()
            logger.info("Services initialized")
        except Exception as e:
            logger.error(f"Service initialization failed: {e}")
            return error_response(
                "Service initialization failed",
                "internal_error",
                "init_failed",
                500,
            )

    # Extract request info from Lambda event
    http_method = event.get("httpMethod") or event.get("requestContext", {}).get("http", {}).get("method", "GET")
    path = event.get("path") or event.get("rawPath", "/")
    headers = {k.lower(): v for k, v in event.get("headers", {}).items()}
    query_params = event.get("queryStringParameters") or {}

    # Parse body
    body = None
    if "body" in event or "body-binary" in event:
        try:
            body_str = event.get("body", "{}")
            if event.get("isBase64Encoded"):
                import base64
                body_str = base64.b64decode(body_str).decode("utf-8")
            if body_str:
                body = json.loads(body_str)
        except json.JSONDecodeError:
            # Try as raw body
            body = event.get("body")

    # Log request (structured)
    request_id = context.aws_request_id if context else "unknown"
    logger.info(json.dumps({
        "request_id": request_id,
        "method": http_method,
        "path": path,
        "ip": headers.get("x-forwarded-for", "unknown"),
        "user_agent": headers.get("user-agent", "unknown"),
    }))

    # Validate config
    config_error = Config.validate()
    if config_error:
        logger.error(f"Config error: {config_error}")
        return error_response(
            f"Configuration error: {config_error}",
            "configuration_error",
            "config_invalid",
            500,
        )

    # Route request
    try:
        response = _router.route(
            method=http_method,
            path=path,
            headers=headers,
            body=body,
            query_params=query_params,
            request_context=event.get("requestContext", {}),
        )

        # Log response
        logger.info(json.dumps({
            "request_id": request_id,
            "status": response.get("statusCode"),
        }))

        return response

    except Exception as e:
        logger.exception("Request handling failed")
        return error_response(
            "Internal server error",
            "internal_error",
            "internal_error",
            500,
        )
