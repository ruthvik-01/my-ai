"""Model service for fetching and caching available models."""
import json
import time
from typing import Any, Dict, List, Optional, Tuple
from urllib.request import Request, urlopen
from urllib.error import HTTPError

import boto3


class ModelService:
    """Service for retrieving and caching model information."""

    def __init__(
        self,
        mantle_base_url: str,
        mantle_api_key: str,
        cache_ttl: int = 300,
    ):
        self.base_url = mantle_base_url.rstrip("/")
        self.api_key = mantle_api_key
        self.cache_ttl = cache_ttl
        self._cache: Optional[Tuple[List[Dict[str, Any]], float]] = None

    def get_models(self) -> List[Dict[str, Any]]:
        """Fetch available models from Mantle with caching."""
        # Check cache
        if self._cache:
            models, cached_at = self._cache
            if time.time() - cached_at < self.cache_ttl:
                return models

        # Fetch from Mantle
        try:
            req = Request(
                f"{self.base_url}/v1/models",
                headers={
                    "Authorization": f"Bearer {self.api_key}",
                    "Accept": "application/json",
                },
                method="GET",
            )

            with urlopen(req, timeout=30) as response:
                data = json.loads(response.read().decode("utf-8"))
                models = data.get("data", [])
                self._cache = (models, time.time())
                return models

        except HTTPError as e:
            # Return cached if available, even if stale
            if self._cache:
                return self._cache[0]
            raise ModelServiceError(f"Failed to fetch models: {e.code}")
        except Exception as e:
            if self._cache:
                return self._cache[0]
            raise ModelServiceError(f"Failed to fetch models: {str(e)}")

    def get_model_by_id(self, model_id: str) -> Optional[Dict[str, Any]]:
        """Get specific model by ID."""
        models = self.get_models()
        for model in models:
            if model.get("id") == model_id:
                return model
        return None

    def clear_cache(self) -> None:
        """Clear model cache."""
        self._cache = None


class ModelServiceError(Exception):
    """Model service exception."""
    pass
