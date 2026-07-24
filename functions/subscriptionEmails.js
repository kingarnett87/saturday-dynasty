const {
  DEFAULT_EMAIL_FROM,
} = require("./appUrls");

const DEFAULT_FROM = DEFAULT_EMAIL_FROM;

const {
  appUrl,
} = require("./appUrls");

async function sendEmail({
  to,
  subject,
  html,
}) {
  const apiKey =
    process.env.RESEND_API_KEY;

  if (!apiKey) {
    console.log(
      "[subscriptionEmails] skipped (RESEND_API_KEY not set)",
      { to, subject }
    );
    return { skipped: true };
  }

  const from =
    process.env.SUBSCRIPTION_EMAIL_FROM ||
    DEFAULT_FROM;

  const response = await fetch(
    "https://api.resend.com/emails",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type":
          "application/json",
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject,
        html,
      }),
    }
  );

  if (!response.ok) {
    const errorBody =
      await response.text();
    throw new Error(
      `Email send failed (${response.status}): ${errorBody}`
    );
  }

  return response.json();
}

function formatDate(date) {
  if (!date) {
    return "your renewal date";
  }

  return new Date(date).toLocaleDateString(
    "en-US",
    {
      month: "long",
      day: "numeric",
      year: "numeric",
    }
  );
}

async function sendSubscriptionStartedEmail({
  email,
  planName,
  renewalDate,
}) {
  return sendEmail({
    to: email,
    subject:
      "Your Saturday Dynasty Owner Membership is active",
    html: `
      <p>Welcome to Saturday Dynasty!</p>
      <p>Your <strong>${planName}</strong> membership is now active.</p>
      <p>Renewal date: <strong>${formatDate(
        renewalDate
      )}</strong></p>
      <p>You can create leagues and manage your membership from your profile.</p>
      <p><a href="${appUrl("/profile")}">Open your profile</a></p>
    `,
  });
}

async function sendSubscriptionRenewedEmail({
  email,
  planName,
  renewalDate,
}) {
  return sendEmail({
    to: email,
    subject:
      "Your Saturday Dynasty membership renewed",
    html: `
      <p>Your <strong>${planName}</strong> membership renewed successfully.</p>
      <p>Next renewal date: <strong>${formatDate(
        renewalDate
      )}</strong></p>
      <p><a href="${appUrl("/profile")}">View your membership</a></p>
    `,
  });
}

async function sendSubscriptionCancelledEmail({
  email,
  planName,
  renewalDate,
}) {
  return sendEmail({
    to: email,
    subject:
      "Your Saturday Dynasty membership cancellation is confirmed",
    html: `
      <p>Your <strong>${planName}</strong> membership will not renew.</p>
      <p>You will keep access until <strong>${formatDate(
        renewalDate
      )}</strong>.</p>
      <p><a href="${appUrl("/profile")}">View your membership</a></p>
    `,
  });
}

async function sendSubscriptionReactivatedEmail({
  email,
  planName,
  renewalDate,
}) {
  return sendEmail({
    to: email,
    subject:
      "Your Saturday Dynasty membership is reactivated",
    html: `
      <p>Automatic renewal has been re-enabled for your <strong>${planName}</strong> membership.</p>
      <p>Next renewal date: <strong>${formatDate(
        renewalDate
      )}</strong></p>
      <p><a href="${appUrl("/profile")}">View your membership</a></p>
    `,
  });
}

async function sendPaymentFailedEmail({
  email,
  planName,
}) {
  return sendEmail({
    to: email,
    subject:
      "Action required: Saturday Dynasty payment failed",
    html: `
      <p>We could not process the renewal for your <strong>${planName}</strong> membership.</p>
      <p>Please update your payment method in your profile to avoid losing access.</p>
      <p><a href="${appUrl("/profile")}">Update payment method</a></p>
    `,
  });
}

module.exports = {
  sendSubscriptionStartedEmail,
  sendSubscriptionRenewedEmail,
  sendSubscriptionCancelledEmail,
  sendSubscriptionReactivatedEmail,
  sendPaymentFailedEmail,
};
