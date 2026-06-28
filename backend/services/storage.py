"""DynamoDB storage service for conversations."""
import json
from typing import Any, Dict, List, Optional, Tuple

import boto3
from boto3.dynamodb.conditions import Key, Attr

from utils import generate_id, now_iso, truncate_text


class ConversationService:
    """Service for conversation storage in DynamoDB."""

    def __init__(self, table_name: str, region: str = "us-east-1"):
        self.table_name = table_name
        self.dynamodb = boto3.resource("dynamodb", region_name=region)
        self.table = self.dynamodb.Table(table_name)

    def create_conversation(
        self,
        title: Optional[str] = None,
        model: Optional[str] = None,
        user_id: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Create new conversation."""
        conversation_id = generate_id("conv-")
        timestamp = now_iso()

        item = {
            "conversation_id": conversation_id,
            "title": title or "New Conversation",
            "model": model,
            "created_at": timestamp,
            "updated_at": timestamp,
            "messages": [],
            "token_usage": {"total": 0, "prompt": 0, "completion": 0},
            "metadata": {"user_id": user_id} if user_id else {},
        }

        self.table.put_item(Item=item)
        return item

    def get_conversation(self, conversation_id: str) -> Optional[Dict[str, Any]]:
        """Get conversation by ID."""
        try:
            response = self.table.get_item(Key={"conversation_id": conversation_id})
            return response.get("Item")
        except Exception as e:
            raise StorageError(f"Failed to get conversation: {str(e)}")

    def list_conversations(
        self,
        user_id: Optional[str] = None,
        limit: int = 20,
        last_key: Optional[str] = None,
    ) -> Tuple[List[Dict[str, Any]], Optional[str]]:
        """List conversations with pagination."""
        try:
            query_kwargs = {"Limit": limit}

            if last_key:
                query_kwargs["ExclusiveStartKey"] = json.loads(last_key)

            # Note: user_id filtering works on scan without GSI
            # Add GSI for production use: IndexName="UserIdIndex", KeyConditionExpression=...
            if user_id:
                query_kwargs["FilterExpression"] = Attr("metadata.user_id").eq(user_id)

            response = self.table.scan(**query_kwargs)
            items = response.get("Items", [])

            # Sort by updated_at desc
            items.sort(key=lambda x: x.get("updated_at", ""), reverse=True)

            next_key = None
            if "LastEvaluatedKey" in response:
                next_key = json.dumps(response["LastEvaluatedKey"])

            return items, next_key
        except Exception as e:
            raise StorageError(f"Failed to list conversations: {str(e)}")

    def delete_conversation(self, conversation_id: str) -> bool:
        """Delete conversation by ID."""
        try:
            self.table.delete_item(Key={"conversation_id": conversation_id})
            return True
        except Exception as e:
            raise StorageError(f"Failed to delete conversation: {str(e)}")

    def add_messages(
        self,
        conversation_id: str,
        prompt_messages: List[Dict[str, str]],
        response_message: Dict[str, str],
        model: str,
        usage: Dict[str, int],
    ) -> None:
        """Add messages to conversation."""
        try:
            conversation = self.get_conversation(conversation_id)
            if not conversation:
                # Create new conversation if not exists
                first_msg = prompt_messages[0] if prompt_messages else {}
                content = first_msg.get("content", "")
                title = truncate_text(content, 50) if content else "New Conversation"
                conversation = self.create_conversation(title=title, model=model)

            # Build new messages
            new_messages = []
            for msg in prompt_messages:
                if msg.get("content"):
                    new_messages.append({
                        "role": msg["role"],
                        "content": msg["content"],
                        "timestamp": now_iso(),
                    })

            new_messages.append({
                "role": response_message["role"],
                "content": response_message.get("content", ""),
                "timestamp": now_iso(),
            })

            # Calculate token usage
            current_usage = conversation.get("token_usage", {"total": 0, "prompt": 0, "completion": 0})
            current_usage["prompt"] += usage.get("prompt_tokens", 0)
            current_usage["completion"] += usage.get("completion_tokens", 0)
            current_usage["total"] += usage.get("total_tokens", 0)

            # Update conversation
            self.table.update_item(
                Key={"conversation_id": conversation_id},
                UpdateExpression="SET messages = list_append(if_not_exists(messages, :empty), :msgs), "
                                "updated_at = :ts, token_usage = :usage, #model = :model",
                ExpressionAttributeNames={"#model": "model"},
                ExpressionAttributeValues={
                    ":msgs": new_messages,
                    ":ts": now_iso(),
                    ":usage": current_usage,
                    ":model": model,
                    ":empty": [],
                },
            )
        except Exception as e:
            raise StorageError(f"Failed to add messages: {str(e)}")

    def update_title(self, conversation_id: str, title: str) -> None:
        """Update conversation title."""
        try:
            self.table.update_item(
                Key={"conversation_id": conversation_id},
                UpdateExpression="SET title = :title, updated_at = :ts",
                ExpressionAttributeValues={
                    ":title": title,
                    ":ts": now_iso(),
                },
            )
        except Exception as e:
            raise StorageError(f"Failed to update title: {str(e)}")


class StorageError(Exception):
    """Storage service exception."""
    pass
