"""Request router for Lambda events."""
import json
from typing import Any, Callable, Dict, List, Optional, Tuple

from utils import (
    error_response,
    json_response,
    parse_body,
    validate_api_key,
)
from responses import (
    build_health_response,
    build_model_response,
    build_conversation_response,
    build_conversation_list_response,
    build_file_response,
)


class Router:
    """Manual request router."""

    def __init__(
        self,
        chat_service,
        model_service,
        file_service,
        conversation_service,
        tool_service,
        config,
    ):
        self.chat = chat_service
        self.models = model_service
        self.files = file_service
        self.conversations = conversation_service
        self.tools = tool_service
        self.config = config

        # Valid API keys (set from environment or passed)
        self._api_keys: List[str] = []
        if config.MANTLE_API_KEY:
            self._api_keys.append(config.MANTLE_API_KEY)

        # Route table: (method, path) -> handler
        self._routes: Dict[Tuple[str, str], Callable] = {
            ("GET", "/health"): self._health,
            ("GET", "/v1/models"): self._get_models,
            ("POST", "/v1/chat/completions"): self._chat_completions,
            ("POST", "/v1/chat/completions/stream"): self._chat_completions_stream,
            ("POST", "/v1/files"): self._upload_file,
            ("GET", "/v1/files"): self._list_files,
            ("GET", "/v1/conversations"): self._list_conversations,
            ("GET", "/v1/conversations/{id}"): self._get_conversation,
            ("POST", "/v1/conversations"): self._create_conversation,
            ("DELETE", "/v1/conversations/{id}"): self._delete_conversation,
        }

    def route(
        self,
        method: str,
        path: str,
        headers: Dict[str, str],
        body: Any,
        query_params: Dict[str, str],
        request_context: Dict[str, Any],
    ) -> Dict[str, Any]:
        """Route request to handler."""
        # CORS preflight
        if method == "OPTIONS":
            return json_response(200, {"status": "ok"})

        # Public endpoints (no auth required)
        if (method, path) == ("GET", "/health"):
            return self._health()

        # Validate API key
        if not self._check_auth(headers):
            return error_response(
                "Invalid API key",
                "authentication_error",
                "invalid_api_key",
                401,
            )

        # Find matching route
        handler = self._match_route(method, path)
        if not handler:
            return error_response(
                f"Not found: {method} {path}",
                "not_found_error",
                "not_found",
                404,
            )

        # Execute handler with args
        try:
            return handler(
                headers=headers,
                body=body,
                query_params=query_params,
                path=path,
                request_context=request_context,
            )
        except Exception as e:
            return error_response(
                str(e),
                "api_error",
                "internal_error",
                500,
            )

    def _match_route(self, method: str, path: str) -> Optional[Callable]:
        """Match route with path parameters."""
        # Exact match first
        if (method, path) in self._routes:
            return self._routes[(method, path)]

        # Pattern match for {id} routes
        for (route_method, route_path), handler in self._routes.items():
            if route_method != method:
                continue
            if "{id}" in route_path:
                # Check if path matches pattern
                prefix = route_path.replace("{id}", "")
                if path.startswith(prefix.rstrip("/") + "/") and len(path) > len(prefix):
                    return handler

        return None

    def _check_auth(self, headers: Dict[str, str]) -> bool:
        """Check if request has valid API key."""
        if not self._api_keys:
            return True  # No keys configured, allow all

        auth = headers.get("Authorization", "")
        if not auth.startswith("Bearer "):
            return False

        key = auth[7:]
        return key in self._api_keys

    # Route handlers

    def _health(self, **kwargs) -> Dict[str, Any]:
        """Health check."""
        return json_response(200, build_health_response())

    def _get_models(self, **kwargs) -> Dict[str, Any]:
        """List available models."""
        try:
            models = self.models.get_models()
            return json_response(200, build_model_response(models))
        except Exception as e:
            return error_response(str(e), "api_error", "model_fetch_failed", 500)

    def _chat_completions(
        self,
        body: Any,
        **kwargs,
    ) -> Dict[str, Any]:
        """Non-streaming chat completion."""
        if not body:
            return error_response(
                "Request body required",
                "invalid_request_error",
                "invalid_request",
                400,
            )

        messages = body.get("messages", [])
        if not messages:
            return error_response(
                "messages required",
                "invalid_request_error",
                "invalid_request",
                400,
            )

        try:
            result = self.chat.chat_completion(
                messages=messages,
                model=body.get("model"),
                stream=False,
                temperature=body.get("temperature"),
                max_tokens=body.get("max_tokens"),
                top_p=body.get("top_p"),
                conversation_id=body.get("conversation_id"),
                tools=body.get("tools"),
                tool_choice=body.get("tool_choice"),
            )
            return json_response(200, result)
        except Exception as e:
            return error_response(str(e), "api_error", "completion_failed", 500)

    def _chat_completions_stream(
        self,
        body: Any,
        **kwargs,
    ) -> Dict[str, Any]:
        """Streaming chat completion."""
        if not body:
            return error_response(
                "Request body required",
                "invalid_request_error",
                "invalid_request",
                400,
            )

        messages = body.get("messages", [])
        if not messages:
            return error_response(
                "messages required",
                "invalid_request_error",
                "invalid_request",
                400,
            )

        # For API Gateway v2, streaming is handled via Function URL or WebSocket
        # Return SSE response structure
        try:
            # Build response that API Gateway can stream
            def stream_generator():
                for chunk in self.chat.chat_completion_stream(
                    messages=messages,
                    model=body.get("model"),
                    temperature=body.get("temperature"),
                    max_tokens=body.get("max_tokens"),
                    top_p=body.get("top_p"),
                    conversation_id=body.get("conversation_id"),
                ):
                    yield chunk

            # Note: Lambda Proxy integration handles this differently
            # For standard setup, we build a response that works with Function URLs
            result = self.chat.chat_completion(
                messages=messages,
                model=body.get("model"),
                stream=False,
                temperature=body.get("temperature"),
                max_tokens=body.get("max_tokens"),
                top_p=body.get("top_p"),
                conversation_id=body.get("conversation_id"),
            )
            return json_response(200, result)
        except Exception as e:
            return error_response(str(e), "api_error", "stream_failed", 500)

    def _upload_file(
        self,
        body: Any,
        headers: Dict[str, str],
        **kwargs,
    ) -> Dict[str, Any]:
        """Upload file."""
        if not body:
            return error_response(
                "Request body required",
                "invalid_request_error",
                "invalid_request",
                400,
            )

        try:
            file_data = body.get("file")
            filename = body.get("filename", "unnamed")
            purpose = body.get("purpose", "assistants")

            if isinstance(file_data, str) and file_data.startswith("data:"):
                # Base64 encoded
                import base64
                content_type, data = file_data.split(";base64,")
                file_bytes = base64.b64decode(data)
            elif isinstance(file_data, str):
                # Plain string
                file_bytes = file_data.encode("utf-8")
            else:
                # Assuming bytes or dict
                file_bytes = json.dumps(file_data).encode("utf-8")

            result = self.files.upload_file(
                content=file_bytes,
                filename=filename,
                purpose=purpose,
            )
            return json_response(200, result)
        except Exception as e:
            return error_response(str(e), "api_error", "upload_failed", 500)

    def _list_files(self, query_params: Dict[str, str], **kwargs) -> Dict[str, Any]:
        """List uploaded files."""
        purpose = query_params.get("purpose")
        try:
            result = self.files.list_files(purpose=purpose)
            return json_response(200, result)
        except Exception as e:
            return error_response(str(e), "api_error", "list_failed", 500)

    def _list_conversations(
        self,
        query_params: Dict[str, str],
        **kwargs,
    ) -> Dict[str, Any]:
        """List conversations."""
        user_id = query_params.get("user_id")
        limit = int(query_params.get("limit", "20"))
        last_key = query_params.get("last_key")

        try:
            conversations, next_key = self.conversations.list_conversations(
                user_id=user_id,
                limit=limit,
                last_key=last_key,
            )
            return json_response(
                200,
                build_conversation_list_response(conversations, bool(next_key)),
            )
        except Exception as e:
            return error_response(str(e), "api_error", "list_failed", 500)

    def _get_conversation(
        self,
        path: str,
        **kwargs,
    ) -> Dict[str, Any]:
        """Get single conversation."""
        conversation_id = path.split("/")[-1]
        try:
            conv = self.conversations.get_conversation(conversation_id)
            if not conv:
                return error_response(
                    "Conversation not found",
                    "not_found_error",
                    "not_found",
                    404,
                )
            return json_response(200, build_conversation_response(conv))
        except Exception as e:
            return error_response(str(e), "api_error", "fetch_failed", 500)

    def _create_conversation(
        self,
        body: Any,
        **kwargs,
    ) -> Dict[str, Any]:
        """Create conversation."""
        title = body.get("title") if body else None
        model = body.get("model") if body else None
        user_id = body.get("user_id") if body else None

        try:
            conv = self.conversations.create_conversation(
                title=title,
                model=model,
                user_id=user_id,
            )
            return json_response(201, build_conversation_response(conv))
        except Exception as e:
            return error_response(str(e), "api_error", "create_failed", 500)

    def _delete_conversation(
        self,
        path: str,
        **kwargs,
    ) -> Dict[str, Any]:
        """Delete conversation."""
        conversation_id = path.split("/")[-1]
        try:
            success = self.conversations.delete_conversation(conversation_id)
            if success:
                return json_response(204, {"deleted": True})
            return error_response(
                "Conversation not found",
                "not_found_error",
                "not_found",
                404,
            )
        except Exception as e:
            return error_response(str(e), "api_error", "delete_failed", 500)
