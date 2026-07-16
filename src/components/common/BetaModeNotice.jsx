import { useSystemMode } from "../../hooks/useSystemMode";
import { BETA_MODE_NOTICE } from "../../utils/systemMode";

export default function BetaModeNotice() {
  const {
    isBetaMode,
    loading,
  } = useSystemMode();

  if (loading || !isBetaMode) {
    return null;
  }

  return (
    <div className="sd-alert sd-alert--info sd-beta-notice">
      <p className="sd-beta-notice__title">
        🚧 BETA TEST MODE
      </p>
      <p className="sd-beta-notice__text">
        {BETA_MODE_NOTICE}
      </p>
    </div>
  );
}
