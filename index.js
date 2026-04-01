const AWS = require("aws-sdk");
const dynamo = new AWS.DynamoDB.DocumentClient();
const TABLE_NAME = "Bookings";
const BOOKING_ROUTE = "/book";

function response(statusCode, body) {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  };
}

function getMethod(event) {
  return event?.requestContext?.http?.method || event?.httpMethod;
}

function getPath(event) {
  return event?.rawPath || event?.path;
}

function parseJsonBody(body) {
  if (!body) {
    return { error: "Request body is required." };
  }

  try {
    return { value: JSON.parse(body) };
  } catch (error) {
    return { error: "Request body must be valid JSON." };
  }
}

function normalizeString(value) {
  return typeof value === "string" ? value.trim() : "";
}

function isValidIdentifier(value) {
  return /^[A-Za-z0-9_-]{1,64}$/.test(value);
}

function validateCreateBooking(body) {
  const userId = normalizeString(body?.userId);
  const eventId = normalizeString(body?.eventId);

  if (!userId) {
    return { error: "userId is required." };
  }

  if (!eventId) {
    return { error: "eventId is required." };
  }

  if (!isValidIdentifier(userId)) {
    return { error: "userId must be 1-64 characters and contain only letters, numbers, underscores, or hyphens." };
  }

  if (!isValidIdentifier(eventId)) {
    return { error: "eventId must be 1-64 characters and contain only letters, numbers, underscores, or hyphens." };
  }

  return {
    value: {
      userId,
      eventId,
    },
  };
}

function validateListBookings(query) {
  const userId = normalizeString(query?.userId);

  if (!userId) {
    return { error: "userId query parameter is required." };
  }

  if (!isValidIdentifier(userId)) {
    return { error: "userId must be 1-64 characters and contain only letters, numbers, underscores, or hyphens." };
  }

  return { value: { userId } };
}

exports.handler = async (event) => {
  try {
    console.log("EVENT:", JSON.stringify(event));
    const method = getMethod(event);
    const path = getPath(event);

    if (!method) {
      return response(400, { error: "Unable to determine HTTP method from request." });
    }

    if (path && path !== BOOKING_ROUTE) {
      return response(404, { error: `Route not found: ${path}` });
    }

    if (method === "POST") {
      const parsedBody = parseJsonBody(event?.body);
      if (parsedBody.error) {
        return response(400, { error: parsedBody.error });
      }

      const validated = validateCreateBooking(parsedBody.value);
      if (validated.error) {
        return response(400, { error: validated.error });
      }

      const { userId, eventId } = validated.value;

      const item = {
        PK: `USER#${userId}`,
        SK: `BOOKING#${Date.now()}`,
        eventId,
        status: "CONFIRMED",
        createdAt: new Date().toISOString(),
      };

      await dynamo.put({
        TableName: TABLE_NAME,
        Item: item,
      }).promise();

      return response(201, { message: "Booking created", item });
    }

    if (method === "GET") {
      const validated = validateListBookings(event?.queryStringParameters);
      if (validated.error) {
        return response(400, { error: validated.error });
      }

      const { userId } = validated.value;

      const result = await dynamo.query({
        TableName: TABLE_NAME,
        KeyConditionExpression: "PK = :pk",
        ExpressionAttributeValues: {
          ":pk": `USER#${userId}`,
        },
      }).promise();

      return response(200, {
        items: result.Items || [],
        count: result.Count || 0,
      });
    }

    return response(405, {
      error: `Method not allowed: ${method}`,
      allowedMethods: ["GET", "POST"],
    });
  } catch (err) {
    console.error(err);
    return response(500, { error: "Internal server error" });
  }
};
