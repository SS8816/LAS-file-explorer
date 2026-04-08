"""
AWS S3 service for file storage operations.
"""
import logging
from datetime import datetime, timedelta
from typing import Optional
import boto3
from botocore.exceptions import ClientError, BotoCoreError

from app.config import settings

logger = logging.getLogger(__name__)


class S3ServiceError(Exception):
    """Raised when S3 operations fail."""
    pass


class S3Service:
    """
    Service for AWS S3 operations.

    Handles file uploads, downloads, and signed URL generation.
    """

    def __init__(self):
        """Initialize S3 client."""
        try:
            self.s3_client = boto3.client(
                's3',
                aws_access_key_id=settings.aws_access_key_id,
                aws_secret_access_key=settings.aws_secret_access_key,
                region_name=settings.aws_region
            )
            self.bucket_name = settings.aws_s3_bucket
        except Exception as e:
            logger.error(f"Failed to initialize S3 client: {e}")
            raise S3ServiceError(f"S3 initialization failed: {str(e)}")

    def upload_file(
        self,
        file_content: bytes,
        filename: str,
        content_type: str = "text/plain"
    ) -> tuple[str, str]:
        """
        Upload file to S3.

        Args:
            file_content: Binary file content
            filename: Original filename
            content_type: MIME type

        Returns:
            Tuple of (s3_key, signed_url)

        Raises:
            S3ServiceError: If upload fails
        """
        try:
            # Generate unique key with timestamp
            timestamp = datetime.utcnow().strftime("%Y%m%d_%H%M%S")
            s3_key = f"las-files/{timestamp}_{filename}"

            # Upload to S3
            self.s3_client.put_object(
                Bucket=self.bucket_name,
                Key=s3_key,
                Body=file_content,
                ContentType=content_type
            )

            # Generate signed URL (valid for 1 hour)
            signed_url = self.generate_signed_url(s3_key, expires_in=3600)

            logger.info(f"Uploaded file to S3: {s3_key}")
            return s3_key, signed_url

        except (ClientError, BotoCoreError) as e:
            logger.error(f"S3 upload failed: {e}")
            raise S3ServiceError(f"Failed to upload file: {str(e)}")

    def generate_signed_url(
        self,
        s3_key: str,
        expires_in: int = 3600
    ) -> str:
        """
        Generate a pre-signed URL for S3 object.

        Args:
            s3_key: S3 object key
            expires_in: URL expiration time in seconds (default: 1 hour)

        Returns:
            Pre-signed URL string

        Raises:
            S3ServiceError: If URL generation fails
        """
        try:
            url = self.s3_client.generate_presigned_url(
                'get_object',
                Params={
                    'Bucket': self.bucket_name,
                    'Key': s3_key
                },
                ExpiresIn=expires_in
            )
            return url
        except (ClientError, BotoCoreError) as e:
            logger.error(f"Failed to generate signed URL: {e}")
            raise S3ServiceError(f"Failed to generate signed URL: {str(e)}")

    def download_file(self, s3_key: str) -> bytes:
        """
        Download file content from S3.

        Args:
            s3_key: S3 object key

        Returns:
            File content as bytes

        Raises:
            S3ServiceError: If download fails
        """
        try:
            response = self.s3_client.get_object(
                Bucket=self.bucket_name,
                Key=s3_key
            )
            return response['Body'].read()
        except (ClientError, BotoCoreError) as e:
            logger.error(f"S3 download failed: {e}")
            raise S3ServiceError(f"Failed to download file: {str(e)}")

    def delete_file(self, s3_key: str) -> bool:
        """
        Delete file from S3.

        Args:
            s3_key: S3 object key

        Returns:
            True if successful

        Raises:
            S3ServiceError: If deletion fails
        """
        try:
            self.s3_client.delete_object(
                Bucket=self.bucket_name,
                Key=s3_key
            )
            logger.info(f"Deleted file from S3: {s3_key}")
            return True
        except (ClientError, BotoCoreError) as e:
            logger.error(f"S3 deletion failed: {e}")
            raise S3ServiceError(f"Failed to delete file: {str(e)}")

    def file_exists(self, s3_key: str) -> bool:
        """
        Check if file exists in S3.

        Args:
            s3_key: S3 object key

        Returns:
            True if file exists, False otherwise
        """
        try:
            self.s3_client.head_object(
                Bucket=self.bucket_name,
                Key=s3_key
            )
            return True
        except ClientError as e:
            if e.response['Error']['Code'] == '404':
                return False
            raise S3ServiceError(f"Failed to check file existence: {str(e)}")


# Global instance
s3_service = S3Service()
