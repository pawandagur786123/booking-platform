# Booking Service

A lightweight serverless booking backend built on AWS Lambda and DynamoDB.

## Overview

Two Lambda handlers handle the core booking flow:

- `index.js` — API-facing handler for creating and reading bookings
- `stream_handler.js` — DynamoDB Stream consumer for post-insert processing

## API

**Create a booking**
```
POST /book
Content-Type: application/json

{
  "userId": "123",
  "eventId": "EVT-456"
}
```

**List bookings for a user**
```
GET /book?userId=123
```

## Data Shape

```json
{
  "PK": "USER#123",
  "SK": "BOOKING#1711267200000",
  "eventId": "EVT-456",
  "status": "CONFIRMED"
}
```

## Stack

- AWS Lambda (Node.js)
- Amazon DynamoDB (table: `Bookings`)
- DynamoDB Streams
- `aws-sdk` v2

## Setup

```bash
npm install
```

## Notes

- `trust-policy.json` contains the IAM assume-role policy for the Lambda execution role
- Stream handler risk scoring is currently a placeholder (`Math.random()`)
- No infrastructure-as-code yet — Lambda, API Gateway, and DynamoDB must be provisioned manually
