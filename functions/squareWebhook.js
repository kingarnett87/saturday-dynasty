const {
  WebhooksHelper,
} = require("square");

const {
  applyRenewalSuccess,
  applyPaymentFailure,
  parseSquareDate,
} = require("./squareBilling");

async function findUserIdForSubscription(
  firestore,
  subscriptionId,
  customerId
) {
  if (subscriptionId) {
    const bySubscription =
      await firestore
        .collection("users")
        .where(
          "squareSubscriptionId",
          "==",
          subscriptionId
        )
        .limit(1)
        .get();

    if (!bySubscription.empty) {
      return bySubscription.docs[0].id;
    }
  }

  if (customerId) {
    const byCustomer = await firestore
      .collection("users")
      .where(
        "squareCustomerId",
        "==",
        customerId
      )
      .limit(1)
      .get();

    if (!byCustomer.empty) {
      return byCustomer.docs[0].id;
    }
  }

  return null;
}

async function recordWebhookEvent(
  firestore,
  eventId,
  eventType,
  payload
) {
  const eventRef = firestore
    .collection("squareWebhookEvents")
    .doc(eventId);

  const existing = await eventRef.get();

  if (existing.exists) {
    return false;
  }

  await eventRef.set({
    eventId,
    eventType,
    payload,
    processedAt:
      new Date().toISOString(),
  });

  return true;
}

async function handleSquareWebhook(
  firestore,
  req
) {
  const signatureKey =
    process.env.SQUARE_WEBHOOK_SIGNATURE_KEY;
  const notificationUrl =
    process.env.SQUARE_WEBHOOK_URL;

  if (!signatureKey) {
    throw new Error(
      "SQUARE_WEBHOOK_SIGNATURE_KEY is not configured."
    );
  }

  if (!notificationUrl) {
    throw new Error(
      "SQUARE_WEBHOOK_URL is not configured."
    );
  }

  const signature =
    req.headers[
      "x-square-hmacsha256-signature"
    ];
  const rawBody =
    req.rawBody?.toString("utf8") ||
    JSON.stringify(req.body || {});

  const isValid =
    await WebhooksHelper.verifySignature(
      {
        requestBody: rawBody,
        signatureHeader: signature,
        signatureKey,
        notificationUrl,
      }
    );

  if (!isValid) {
    const error = new Error(
      "Invalid Square webhook signature."
    );
    error.statusCode = 401;
    throw error;
  }

  const event = req.body;
  const eventId =
    event?.event_id || event?.eventId;
  const eventType =
    event?.type || event?.event_type;

  if (!eventId || !eventType) {
    const error = new Error(
      "Malformed Square webhook payload."
    );
    error.statusCode = 400;
    throw error;
  }

  const isNew =
    await recordWebhookEvent(
      firestore,
      eventId,
      eventType,
      event
    );

  if (!isNew) {
    return { duplicate: true };
  }

  const data = event.data?.object || {};

  switch (eventType) {
    case "subscription.updated":
    case "invoice.payment_made": {
      const subscription =
        data.subscription ||
        data.subscription_object ||
        data;
      const subscriptionId =
        subscription?.id ||
        data?.subscription_id;
      const customerId =
        subscription?.customer_id ||
        data?.customer_id;
      const userId =
        await findUserIdForSubscription(
          firestore,
          subscriptionId,
          customerId
        );

      if (!userId) {
        break;
      }

      const endDate =
        parseSquareDate(
          subscription?.charged_through_date ||
            subscription?.chargedThroughDate
        );

      if (endDate) {
        await applyRenewalSuccess(
          firestore,
          {
            userId,
            subscriptionEndDate:
              endDate,
            subscriptionId,
          }
        );
      }

      break;
    }

    case "invoice.payment_failed":
    case "invoice.scheduled_charge_failed": {
      const subscriptionId =
        data?.subscription_id ||
        data?.subscription?.id;
      const customerId =
        data?.customer_id ||
        data?.subscription?.customer_id;
      const userId =
        await findUserIdForSubscription(
          firestore,
          subscriptionId,
          customerId
        );

      if (userId) {
        await applyPaymentFailure(
          firestore,
          userId
        );
      }

      break;
    }

    default:
      break;
  }

  return { processed: true, eventType };
}

module.exports = {
  handleSquareWebhook,
};
