"""Chat service for handling completions."""
import json
import time
from typing import Any, Dict, Generator, List, Optional, Tuple
from urllib.request import Request, urlopen
from urllib.error import HTTPError

from config import MODEL_ALIASES
from responses import build_chat_response, build_stream_chunk, build_stream_end
from utils import generate_id, resolve_model_alias


class ChatService:
    """Service for chat completions."""

    def __init__(
        self,
        mantle_base_url: str,
        mantle_api_key: str,
        default_model: str,
        conversation_service=None,
    ):
        self.base_url = mantle_base_url.rstrip("/")
        self.api_key = mantle_api_key
        self.default_model = default_model
        self.conversation_service = conversation_service

    def chat_completion(
        self,
        messages: List[Dict[str, str]],
        model: Optional[str] = None,
        stream: bool = False,
        temperature: Optional[float] = None,
        max_tokens: Optional[int] = None,
        top_p: Optional[float] = None,
        conversation_id: Optional[str] = None,
        tools: Optional[List[Dict]] = None,
        tool_choice: Optional[str] = None,
        **kwargs,
    ) -> Dict[str, Any]:
        """Handle non-streaming chat completion."""
        resolved_model = self._resolve_model(model or self.default_model)

        try:
            response_data = self._call_mantle(
                messages=messages,
                model=resolved_model,
                stream=False,
                temperature=temperature,
                max_tokens=max_tokens,
                top_p=top_p,
                tools=tools,
                tool_choice=tool_choice,
            )

            content = self._extract_content(response_data)
            usage = response_data.get("usage", {})

            # Store conversation if ID provided
            if self.conversation_service and conversation_id:
                self._store_exchange(
                    conversation_id,
                    messages,
                    content,
                    resolved_model,
                    usage,
                )

            return build_chat_response(content, resolved_model, usage)

        except HTTPError as e:
            raise ChatServiceError(
                f"Mantle API error: {e.code}",
                status_code=e.code,
            )
        except Exception as e:
            raise ChatServiceError(f"Chat completion failed: {str(e)}")

    def chat_completion_stream(
        self,
        messages: List[Dict[str, str]],
        model: Optional[str] = None,
        temperature: Optional[float] = None,
        max_tokens: Optional[int] = None,
        top_p: Optional[float] = None,
        conversation_id: Optional[str] = None,
        **kwargs,
    ) -> Generator[Dict[str, Any], None, None]:
        """Handle streaming chat completion - returns API Gateway compatible response."""
        resolved_model = self._resolve_model(model or self.default_model)
        chunk_id = generate_id("chatcmpl-")
        accumulated_content = []

        try:
            # Build stream response with explicit statusCode for API Gateway
            yield {
                "statusCode": 200,
                "headers": {
                    "Content-Type": "text/event-stream",
                    "Cache-Control": "no-cache",
                    "Connection": "keep-alive",
                    "X-Accel-Buffering": "no",
                },
                "body": "",
            }

            # Stream from Mantle
            stream_data = self._call_mantle_stream(
                messages=messages,
                model=resolved_model,
                temperature=temperature,
                max_tokens=max_tokens,
                top_p=top_p,
            )

            for chunk in stream_data:
                content = self._extract_stream_chunk(chunk, model=resolved_model)
                if content:
                    accumulated_content.append(content)
                    sse_chunk = build_stream_chunk(content, resolved_model, chunk_id)
                    yield {"body_sse": sse_chunk}

            # End marker
            yield {"body_sse": build_stream_end()}

            # Store conversation if ID provided
            if self.conversation_service and conversation_id:
                full_content = "".join(accumulated_content)
                self._store_exchange(
                    conversation_id,
                    messages,
                    full_content,
                    resolved_model,
                    {"prompt_tokens": 0, "completion_tokens": 0, "total_tokens": 0},
                )

        except Exception as e:
            error_chunk = json.dumps({"error": str(e)})
            yield {"body_sse": f"data: {error_chunk}\n\n"}
            yield {"body_sse": build_stream_end()}

    def _resolve_model(self, model: str) -> str:
        """Resolve model alias to full ID."""
        return resolve_model_alias(model, MODEL_ALIASES)

    def _call_mantle(
        self,
        messages: List[Dict[str, str]],
        model: str,
        stream: bool,
        temperature: Optional[float],
        max_tokens: Optional[int],
        top_p: Optional[float],
        tools: Optional[List[Dict]],
        tool_choice: Optional[str],
    ) -> Dict[str, Any]:
        """Call Mantle API for completion."""
        payload = {
            "model": model,
            "messages": messages,
            "stream": stream,
        }
        if temperature is not None:
            payload["temperature"] = temperature
        if max_tokens is not None:
            payload["max_tokens"] = max_tokens
        if top_p is not None:
            payload["top_p"] = top_p
        if tools:
            payload["tools"] = tools
        if tool_choice:
            payload["tool_choice"] = tool_choice

        req = Request(
            f"{self.base_url}/v1/chat/completions",
            data=json.dumps(payload).encode("utf-8"),
            headers={
                "Authorization": f"Bearer {self.api_key}",
                "Content-Type": "application/json",
                "Accept": "application/json",
            },
            method="POST",
        )

        with urlopen(req, timeout=60) as response:
            return json.loads(response.read().decode("utf-8"))

    def _call_mantle_stream(
        self,
        messages: List[Dict[str, str]],
        model: str,
        temperature: Optional[float],
        max_tokens: Optional[int],
        top_p: Optional[float],
    ) -> Generator[str, None, None]:
        """Call Mantle API for streaming completion."""
        payload = {
            "model": model,
            "messages": messages,
            "stream": True,
        }
        if temperature is not None:
            payload["temperature"] = temperature
        if max_tokens is not None:
            payload["max_tokens"] = max_tokens
        if top_p is not None:
            payload["top_p"] = top_p

        req = Request(
            f"{self.base_url}/v1/chat/completions",
            data=json.dumps(payload).encode("utf-8"),
            headers={
                "Authorization": f"Bearer {self.api_key}",
                "Content-Type": "application/json",
                "Accept": "text/event-stream",
            },
            method="POST",
        )

        with urlopen(req, timeout=60) as response:
            buffer = ""
            while True:
                chunk = response.read(1024).decode("utf-8")
                if not chunk:
                    break
                buffer += chunk
                lines = buffer.split("\n")
                buffer = lines[-1]
                for line in lines[:-1]:
                    if line.startswith("data: "):
                        data = line[6:]
                        if data == "[DONE]":
                            return
                        if data:
                            yield data

    def _extract_content(self, response_data: Dict[str, Any]) -> str:
        """Extract content from Mantle response."""
        choices = response_data.get("choices", [])
        if choices:
            message = choices[0].get("message", {})
            return message.get("content", "")
        return ""

    def _extract_stream_chunk(self, chunk: str, model: str) -> str:
        """Extract content from SSE chunk."""
        try:
            data = json.loads(chunk)
            choices = data.get("choices", [])
            if choices:
                delta = choices[0].get("delta", {})
                return delta.get("content", "")
        except json.JSONDecodeError:
            pass
        return ""

    def _store_exchange(
        self,
        conversation_id: str,
        messages: List[Dict[str, str]],
        response: str,
        model: str,
        usage: Dict[str, int],
    ) -> None:
        """Store conversation exchange."""
        if not self.conversation_service:
            return
        self.conversation_service.add_messages(
            conversation_id,
            messages,
            {"role": "assistant", "content": response},
            model,
            usage,
        )


class ChatServiceError(Exception):
    """Chat service exception."""

    def __init__(self, message: str, status_code: int = 500):
        super().__init__(message)
        self.status_code = status_code
