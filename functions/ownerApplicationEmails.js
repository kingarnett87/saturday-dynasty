async function sendEmail({
  to,
  subject,
  html,
}) {
  const apiKey =
    process.env.RESEND_API_KEY;

  if (!apiKey) {
    console.log(
      "[ownerApplicationEmails] skipped",
      { to, subject }
    );
    return { skipped: true };
  }

  const from =
    process.env.SUBSCRIPTION_EMAIL_FROM ||
    "Saturday Dynasty <notifications@saturdaydynasty.com>";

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

async function sendOwnerApplicationSubmittedEmail({
  email,
  requestedTier,
  amountPaid,
}) {
  return sendEmail({
    to: email,
    subject:
      "Your Saturday Dynasty Owner Application was submitted",
    html: `
      <p>Your Owner Application has been submitted for review.</p>
      <p>Requested tier: <strong>${requestedTier}</strong></p>
      <p>Amount paid: <strong>$${(
        amountPaid / 100
      ).toFixed(2)}</strong></p>
      <p>Payment has been received and is being held pending approval.</p>
    `,
  });
}

async function sendOwnerApplicationApprovedEmail({
  email,
  requestedTier,
}) {
  return sendEmail({
    to: email,
    subject:
      "Your Saturday Dynasty Owner Application was approved",
    html: `
      <p>Congratulations! Your Owner Application has been approved and your membership is now active.</p>
      <p>Plan: <strong>${requestedTier}</strong></p>
    `,
  });
}

async function sendOwnerApplicationRejectedEmail({
  email,
  requestedTier,
}) {
  return sendEmail({
    to: email,
    subject:
      "Your Saturday Dynasty Owner Application was not approved",
    html: `
      <p>Your Owner Application was not approved.</p>
      <p>Requested tier: <strong>${requestedTier}</strong></p>
      <p>A full refund has been issued to your original payment method.</p>
    `,
  });
}

module.exports = {
  sendOwnerApplicationSubmittedEmail,
  sendOwnerApplicationApprovedEmail,
  sendOwnerApplicationRejectedEmail,
};
