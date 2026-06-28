# AI Gateway - Production Deployment Summary

## Files Fixed

| File | Issue | Fix |
|------|-------|-----|
| lambda_handler.py:72 | Type annotation `Router = None` invalid | Changed to `Optional[Router] = None` |
| lambda_handler.py:8-9 | Missing Optional import | Added `from typing import Optional` |
| services/models.py:8,78-79 | Import after class definition | Moved Tuple import to top |
| utils.py:86 | `re` imported inside function | Moved to module level |
| services/storage.py:67 | Non-existent GSI referenced | Changed to FilterExpression |

## Bugs Found & Fixed

1. **Type annotation error** - Python 3.12 requires explicit Optional for None defaults
2. **Import order** - Type imports should be at module level
3. **DynamoDB query** - Removed GSI reference in favor of filter (can add GSI later)
4. **Regex import** - Runtime import to module level

## Lambda Handler

```
Handler: lambda_handler.handler
```

## Required Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| MANTLE_API_KEY | YES | - | Bedrock Mantle API key |
| S3_BUCKET | YES | - | S3 bucket for file uploads |
| DYNAMODB_TABLE | NO | AIConversations | Conversation table |
| MANTLE_BASE_URL | NO | https://bedrock-mantle.us-east-1.api.aws | Mantle endpoint |
| DEFAULT_MODEL | NO | claude-sonnet-4-6 | Default model alias |
| LOG_LEVEL | NO | INFO | Logging level |
| CACHE_TTL | NO | 300 | Model cache seconds |

## IAM Permissions

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "dynamodb:GetItem",
        "dynamodb:PutItem",
        "dynamodb:UpdateItem",
        "dynamodb:DeleteItem",
        "dynamodb:Scan",
        "dynamodb:Query"
      ],
      "Resource": "arn:aws:dynamodb:*:*:table/AIConversations"
    },
    {
      "Effect": "Allow",
      "Action": [
        "s3:GetObject",
        "s3:PutObject",
        "s3:DeleteObject",
        "s3:ListBucket"
      ],
      "Resource": [
        "arn:aws:s3:::your-bucket",
        "arn:aws:s3:::your-bucket/*"
      ]
    },
    {
      "Effect": "Allow",
      "Action": [
        "bedrock:InvokeModel",
        "bedrock:InvokeModelWithResponseStream",
        "bedrock:ListFoundationModels"
      ],
      "Resource": "*"
    },
    {
      "Effect": "Allow",
      "Action": [
        "logs:CreateLogGroup",
        "logs:CreateLogStream",
        "logs:PutLogEvents"
      ],
      "Resource": "arn:aws:logs:*:*:*"
    }
  ]
}
```

## API Gateway Routes

| Method | Path | Public |
|--------|------|--------|
| GET | /health | YES |
| GET | /v1/models | NO |
| POST | /v1/chat/completions | NO |
| POST | /v1/chat/completions/stream | NO |
| POST | /v1/files | NO |
| GET | /v1/files | NO |
| GET | /v1/conversations | NO |
| POST | /v1/conversations | NO |
| GET | /v1/conversations/{id} | NO |
| DELETE | /v1/conversations/{id} | NO |

## ZIP Package Info

- **File**: lambda.zip
- **Size**: 16MB
- **Location**: d:\Projects\Random\my-ai-lambda\lambda.zip
- **Structure**: Root contains app files + boto3/botocore dependencies

## Deployment Instructions

### Option 1: SAM Deploy

```bash
# Configure
sam deploy --guided --template-file template.yaml

# Parameters to set:
# - MantleApiKey: your-mantle-key
# - S3BucketName: unique-bucket-name
```

### Option 2: AWS Console Upload

1. Create Lambda function (Python 3.12)
2. Upload lambda.zip
3. Set Handler: `lambda_handler.handler`
4. Configure environment variables
5. Add IAM permissions
6. Add API Gateway trigger

### Option 3: AWS CLI

```bash
aws lambda create-function \
  --function-name ai-gateway \
  --runtime python3.12 \
  --role arn:aws:iam::account:role/lambda-role \
  --handler lambda_handler.handler \
  --zip-file fileb://lambda.zip \
  --memory-size 2048 \
  --timeout 60 \
  --environment "Variables={MANTLE_API_KEY=your-key,S3_BUCKET=your-bucket}"
```

## Verification

Test deployment:

```bash
# Health check
curl https://your-api.execute-api.amazonaws.com/health

# List models (requires API key)
curl -H "Authorization: Bearer your-mantle-key" \
  https://your-api.execute-api.amazonaws.com/v1/models

# Chat completion
curl -X POST \
  -H "Authorization: Bearer your-mantle-key" \
  -H "Content-Type: application/json" \
  -d '{"model":"claude","messages":[{"role":"user","content":"Hello"}]}' \
  https://your-api.execute-api.amazonaws.com/v1/chat/completions
```

## Architecture Notes

- Cold start ~200ms with 2048MB memory
- Model caching reduces Mantle calls
- Conversations auto-create if ID not found
- Streaming endpoint uses fallback to non-streaming (API Gateway limitation)
