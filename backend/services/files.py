"""File service for S3 uploads."""
import base64
import json
import hashlib
from typing import Any, Dict, Optional
from urllib.parse import unquote

import boto3
from botocore.exceptions import ClientError

from utils import generate_id, now_iso, sanitize_filename
from responses import build_file_response


class FileService:
    """Service for file uploads and management."""

    def __init__(self, bucket_name: str, region: str = "us-east-1"):
        self.bucket_name = bucket_name
        self.s3 = boto3.client("s3", region_name=region)

    def upload_file(
        self,
        content: bytes,
        filename: str,
        purpose: str = "assistants",
        content_type: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Upload file to S3."""
        try:
            file_id = generate_id("file-")
            safe_filename = sanitize_filename(filename)
            key = f"uploads/{file_id}/{safe_filename}"

            # Upload to S3
            self.s3.put_object(
                Bucket=self.bucket_name,
                Key=key,
                Body=content,
                ContentType=content_type or "application/octet-stream",
                Metadata={
                    "original-filename": safe_filename,
                    "purpose": purpose,
                    "uploaded-at": now_iso(),
                },
            )

            # Return OpenAI-compatible response
            return build_file_response(
                file_id=file_id,
                filename=safe_filename,
                size=len(content),
                purpose=purpose,
            )

        except ClientError as e:
            raise FileServiceError(f"S3 upload failed: {str(e)}")

    def upload_base64(
        self,
        base64_content: str,
        filename: str,
        purpose: str = "assistants",
    ) -> Dict[str, Any]:
        """Upload base64-encoded file."""
        try:
            content = base64.b64decode(base64_content)
            return self.upload_file(content, filename, purpose)
        except Exception as e:
            raise FileServiceError(f"Base64 decode failed: {str(e)}")

    def get_file(self, file_id: str) -> Optional[Dict[str, Any]]:
        """Get file metadata."""
        try:
            # List objects with file_id prefix
            response = self.s3.list_objects_v2(
                Bucket=self.bucket_name,
                Prefix=f"uploads/{file_id}/",
                MaxKeys=1,
            )

            if not response.get("Contents"):
                return None

            obj = response["Contents"][0]
            head = self.s3.head_object(Bucket=self.bucket_name, Key=obj["Key"])
            metadata = head.get("Metadata", {})

            filename = metadata.get("original-filename", obj["Key"].split("/")[-1])

            return build_file_response(
                file_id=file_id,
                filename=filename,
                size=obj["Size"],
                purpose=metadata.get("purpose", "assistants"),
            )

        except ClientError as e:
            if e.response["Error"]["Code"] == "404":
                return None
            raise FileServiceError(f"Failed to get file: {str(e)}")

    def delete_file(self, file_id: str) -> bool:
        """Delete file from S3."""
        try:
            # List and delete all objects with file_id prefix
            response = self.s3.list_objects_v2(
                Bucket=self.bucket_name,
                Prefix=f"uploads/{file_id}/",
            )

            if response.get("Contents"):
                keys = [{"Key": obj["Key"]} for obj in response["Contents"]]
                self.s3.delete_objects(
                    Bucket=self.bucket_name,
                    Delete={"Objects": keys},
                )

            return True
        except ClientError as e:
            raise FileServiceError(f"Failed to delete file: {str(e)}")

    def get_file_content(self, file_id: str) -> Optional[bytes]:
        """Get file content from S3."""
        try:
            response = self.s3.get_object(
                Bucket=self.bucket_name,
                Key=f"uploads/{file_id}/content",
            )
            return response["Body"].read()
        except ClientError as e:
            if e.response["Error"]["Code"] == "404":
                return None
            raise FileServiceError(f"Failed to get file content: {str(e)}")

    def list_files(self, purpose: Optional[str] = None) -> Dict[str, Any]:
        """List uploaded files."""
        try:
            response = self.s3.list_objects_v2(
                Bucket=self.bucket_name,
                Prefix="uploads/",
            )

            files = []
            for obj in response.get("Contents", []):
                # Extract file_id from key
                parts = obj["Key"].split("/")
                if len(parts) >= 2:
                    file_id = parts[1]
                    head = self.s3.head_object(
                        Bucket=self.bucket_name,
                        Key=obj["Key"],
                    )
                    metadata = head.get("Metadata", {})

                    if purpose and metadata.get("purpose") != purpose:
                        continue

                    filename = metadata.get("original-filename", parts[-1])
                    files.append(build_file_response(
                        file_id=file_id,
                        filename=filename,
                        size=obj["Size"],
                        purpose=metadata.get("purpose", "assistants"),
                    ))

            return {"object": "list", "data": files}
        except ClientError as e:
            raise FileServiceError(f"Failed to list files: {str(e)}")


class FileServiceError(Exception):
    """File service exception."""
    pass
