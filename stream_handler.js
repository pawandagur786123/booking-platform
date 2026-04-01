const AWS = require("aws-sdk");

exports.handler = async (event) => {
  console.log("STREAM EVENT:", JSON.stringify(event));
  const records = Array.isArray(event?.Records) ? event.Records : [];

  for (const record of records) {
    if (record?.eventName !== "INSERT" || !record?.dynamodb?.NewImage) {
      continue;
    }

    const newItem = AWS.DynamoDB.Converter.unmarshall(
      record.dynamodb.NewImage
    );

    if (!newItem.PK || !newItem.SK || !newItem.eventId) {
      console.warn("Skipping malformed booking record:", newItem);
      continue;
    }

    console.log("New booking:", newItem);

    // Placeholder scoring until real risk logic is implemented.
    const riskScore = Math.random();

    console.log("Risk Score:", riskScore);
  }

  return { status: "processed", processedRecords: records.length };
};
