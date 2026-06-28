"""Response builders for OpenAI-compatible API."""
from typing import Any, Dict, List, Optional
from utils import now_iso, generate_id


def build_model_response(models: List[Dict[str, Any]]) -> Dict[str, Any]:
    """Build OpenAI-compatible /v1/models response."""
    return {
        "object": "list",
        "data": [
            {
                "id": m.get("id", ""),
                "object": "model",
                "created": m.get("created", 0),
                "owned_by": m.get("owned_by", "unknown"),
            }
            for m in models
        ],
    }


def build_chat_response(
    content: str,
    model: str,
    usage: Optional[Dict[str, int]] = None,
    finish_reason: str = "stop",
) -> Dict[str, Any]:
    """Build OpenAI-compatible chat completion response."""
    completion_id = generate_id("chatcmpl-")
    return {
        "id": completion_id,
        "object": "chat.completion",
        "created": int(__import__("time").time()),
        "model": model,
        "choices": [
            {
                "index": 0,
                "message": {
                    "role": "assistant",
                    "content": content,
                },
                "finish_reason": finish_reason,
            }
        ],
        "usage": usage or {"prompt_tokens": 0, "completion_tokens": 0, "total_tokens": 0},
    }


def build_stream_chunk(
    content: str,
    model: str,
    chunk_id: str,
    finish_reason: Optional[str] = None,
) -> str:
    """Build OpenAI-compatible SSE stream chunk."""
    chunk = {
        "id": chunk_id,
        "object": "chat.completion.chunk",
        "created": int(__import__("time").time()),
        "model": model,
        "choices": [
            {
                "index": 0,
                "delta": {"content": content} if content else {},
                "finish_reason": finish_reason,
            }
        ],
    }
    return f"data: {__import__('json').dumps(chunk)}\n\n"


def build_stream_end() -> str:
    """Build SSE stream end marker."""
    return "data: [DONE]\n\n"


def build_conversation_response(conv: Dict[str, Any]) -> Dict[str, Any]:
    """Build conversation detail response."""
    return {
        "id": conv["conversation_id"],
        "title": conv.get("title", "New Conversation"),
        "model": conv.get("model"),
        "created_at": conv.get("created_at"),
        "updated_at": conv.get("updated_at"),
        "messages": conv.get("messages", []),
        "metadata": conv.get("metadata", {}),
    }


def build_conversation_list_response(
    conversations: List[Dict[str, Any]],
    has_more: bool = False,
) -> Dict[str, Any]:
    """Build conversation list response."""
    return {
        "object": "list",
        "data": [
            {
                "id": c["conversation_id"],
                "title": c.get("title", "New Conversation"),
                "model": c.get("model"),
                "created_at": c.get("created_at"),
                "updated_at": c.get("updated_at"),
            }
            for c in conversations
        ],
        "has_more": has_more,
    }


def build_file_response(
    file_id: str,
    filename: str,
    size: int,
    purpose: str = "assistants",
) -> Dict[str, Any]:
    """Build file upload response."""
    return {
        "id": file_id,
        "object": "file",
        "bytes": size,
        "created_at": int(__import__("time").time()),
        "filename": filename,
        "purpose": purpose,
    }


def build_health_response() -> Dict[str, Any]:
    """Build health check response."""
    return {
        "status": "healthy",
        "version": "1.0.0",
        "timestamp": now_iso(),
    }
