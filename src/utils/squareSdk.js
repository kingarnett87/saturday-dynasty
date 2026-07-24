import { APP_CONFIG } from "../config/appConfig";
import {
  getLoadedSquareScriptUrls,
  logSquareConfigAudit,
} from "./squareConfigAudit";

const LOG_PREFIX = "[squareSdk]";

export const SQUARE_SDK_URL =
  APP_CONFIG.SQUARE_ENVIRONMENT ===
  "production"
    ? "https://web.squarecdn.com/v1/square.js"
    : "https://sandbox.web.squarecdn.com/v1/square.js";

let squareSdkPromise = null;

function findExistingSquareScript() {
  return document.querySelector(
    `script[src="${SQUARE_SDK_URL}"]`
  );
}

function countSquareScripts() {
  return document.querySelectorAll(
    'script[src*="squarecdn.com"]'
  ).length;
}

export function loadSquareSdk() {
  const scriptCount =
    countSquareScripts();

  const loadedScriptUrls =
    getLoadedSquareScriptUrls();

  console.log(LOG_PREFIX, "loadSquareSdk", {
    windowSquare: Boolean(window.Square),
    existingScript: Boolean(
      findExistingSquareScript()
    ),
    squareScriptCount: scriptCount,
    sdkUrl: SQUARE_SDK_URL,
    loadedScriptUrls,
  });

  logSquareConfigAudit("loadSquareSdk");

  if (window.Square) {
    if (
      scriptCount > 0 &&
      !loadedScriptUrls.includes(SQUARE_SDK_URL)
    ) {
      console.warn(
        LOG_PREFIX,
        "Reusing window.Square without a matching configured SDK script tag",
        {
          configuredSdkUrl: SQUARE_SDK_URL,
          loadedScriptUrls,
        }
      );
    }

    return Promise.resolve(window.Square);
  }

  const existingScript =
    findExistingSquareScript();

  if (
    existingScript &&
    !squareSdkPromise
  ) {
    squareSdkPromise = new Promise(
      (resolve, reject) => {
        existingScript.addEventListener(
          "load",
          () => {
            if (window.Square) {
              resolve(window.Square);
              return;
            }

            reject(
              new Error(
                "Square Web Payments SDK script loaded but window.Square is missing."
              )
            );
          },
          { once: true }
        );
        existingScript.addEventListener(
          "error",
          () => {
            reject(
              new Error(
                "Square Web Payments SDK script failed to load."
              )
            );
          },
          { once: true }
        );
      }
    );

    return squareSdkPromise;
  }

  if (!squareSdkPromise) {
    if (scriptCount > 0) {
      console.warn(
        LOG_PREFIX,
        "Another squarecdn script tag exists with a different URL",
        {
          squareScriptCount: scriptCount,
        }
      );
    }

    squareSdkPromise = new Promise(
      (resolve, reject) => {
        const script =
          document.createElement(
            "script"
          );
        script.src = SQUARE_SDK_URL;
        script.async = true;
        script.dataset.squareSdkLoader =
          "saturday-dynasty";

        script.onload = () => {
          console.log(
            LOG_PREFIX,
            "SDK script onload",
            {
              windowSquare: Boolean(
                window.Square
              ),
              squareScriptCount:
                countSquareScripts(),
            }
          );

          if (window.Square) {
            resolve(window.Square);
            return;
          }

          reject(
            new Error(
              "Square Web Payments SDK failed to load."
            )
          );
        };

        script.onerror = () => {
          reject(
            new Error(
              "Unable to load Square Web Payments SDK."
            )
          );
        };

        document.body.appendChild(
          script
        );
      }
    );
  }

  return squareSdkPromise;
}
