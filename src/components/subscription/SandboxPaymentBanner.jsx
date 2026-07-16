import { APP_CONFIG } from "../../config/appConfig";

export function isSquareSandboxEnvironment() {
  return (
    APP_CONFIG.SQUARE_ENVIRONMENT !==
    "production"
  );
}

export default function SandboxPaymentBanner() {
  if (!isSquareSandboxEnvironment()) {
    return null;
  }

  return (
    <div
      className="sd-alert sd-alert--warning sd-sandbox-payment-banner"
      role="status"
    >
      <strong>Sandbox Mode Active</strong>
      {" — "}
      No Real Charges Will Be Processed
    </div>
  );
}
