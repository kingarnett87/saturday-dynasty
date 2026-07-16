import { APP_CONFIG } from "../config/appConfig";
import { useSystemMode } from "./useSystemMode";

export function useAppBetaMode() {
  const {
    isBetaMode,
    loading,
  } = useSystemMode();

  if (APP_CONFIG.BETA_MODE === false) {
    return {
      isBetaMode: false,
      loading,
    };
  }

  return {
    isBetaMode,
    loading,
  };
}
