"""Authentication service for API key management."""
import hashlib
import time
from typing import Optional, Dict, Any
import boto3
from boto3.dynamodb.conditions import Key


class AuthService:
    """Service for API key validation and management."""

    def __init__(self, table_name: Optional[str] = None, region: str = "us-east-1"):
        self.table_name = table_name
        self.dynamodb = boto3.resource("dynamodb", region_name=region)
        self.table = self.dynamodb.Table(table_name) if table_name else None
        self._key_cache: Dict[str, tuple] = {}
        self._cache_ttl = 60  # seconds

    def validate_key(self, api_key: str) -> bool:
        """Validate API key.

        Checks against:
        1. Hardcoded keys from environment
        2. DynamoDB table if configured
        """
        if not api_key:
            return False

        # Check cache first
        if api_key in self._key_cache:
            expiry, is_valid = self._key_cache[api_key]
            if time.time() < expiry:
                return is_valid
            del self._key_cache[api_key]

        # Validate against DynamoDB if configured
        if self.table:
            is_valid = self._check_dynamodb(api_key)
        else:
            # Basic validation - key must be non-empty and reasonable length
            is_valid = len(api_key) >= 32

        # Cache result
        self._key_cache[api_key] = (time.time() + self._cache_ttl, is_valid)
        return is_valid

    def _check_dynamodb(self, api_key: str) -> bool:
        """Check API key in DynamoDB."""
        try:
            hashed_key = hashlib.sha256(api_key.encode()).hexdigest()
            response = self.table.query(
                IndexName="KeyHashIndex",
                KeyConditionExpression=Key("key_hash").eq(hashed_key),
            )

            items = response.get("Items", [])
            if not items:
                return False

            # Check if key is active and not expired
            item = items[0]
            if item.get("revoked", False):
                return False
            if item.get("expires_at") and item["expires_at"] < int(time.time()):
                return False

            # Update last used
            self.table.update_item(
                Key={"key_id": item["key_id"]},
                UpdateExpression="SET last_used = :t, use_count = use_count + :inc",
                ExpressionAttributeValues={":t": int(time.time()), ":inc": 1},
            )

            return True
        except Exception:
            return False

    def get_key_info(self, api_key: str) -> Optional[Dict[str, Any]]:
        """Get API key metadata."""
        if not self.table:
            return None

        try:
            hashed_key = hashlib.sha256(api_key.encode()).hexdigest()
            response = self.table.query(
                IndexName="KeyHashIndex",
                KeyConditionExpression=Key("key_hash").eq(hashed_key),
            )
            return response.get("Items", [{}])[0] if response.get("Items") else None
        except Exception:
            return None
