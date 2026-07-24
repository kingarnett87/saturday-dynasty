import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(
  fileURLToPath(import.meta.url)
);
const rootDir = path.resolve(
  __dirname,
  ".."
);

const configPath = path.join(
  rootDir,
  "shared/mobileAppLinks.json"
);
const config = JSON.parse(
  fs.readFileSync(configPath, "utf8")
);

const wellKnownDir = path.join(
  rootDir,
  "public/.well-known"
);

fs.mkdirSync(wellKnownDir, {
  recursive: true,
});

const teamId =
  config.ios.appleTeamId ||
  "TEAMID";
const appId = `${teamId}.${config.ios.bundleId}`;

const appleAppSiteAssociation = {
  applinks: {
    apps: [],
    details: [
      {
        appID: appId,
        paths: config.universalLinkPaths,
      },
    ],
  },
};

const assetLinks = [];

if (
  config.android.sha256CertFingerprints
    ?.length
) {
  assetLinks.push({
    relation: [
      "delegate_permission/common.handle_all_urls",
    ],
    target: {
      namespace: "android_app",
      package_name:
        config.android.packageName,
      sha256_cert_fingerprints:
        config.android
          .sha256CertFingerprints,
    },
  });
} else {
  assetLinks.push({
    relation: [
      "delegate_permission/common.handle_all_urls",
    ],
    target: {
      namespace: "android_app",
      package_name:
        config.android.packageName,
      sha256_cert_fingerprints: [
        "PLACEHOLDER_SHA256_FINGERPRINT",
      ],
    },
  });
}

fs.writeFileSync(
  path.join(
    wellKnownDir,
    "apple-app-site-association"
  ),
  `${JSON.stringify(appleAppSiteAssociation, null, 2)}\n`
);

fs.writeFileSync(
  path.join(
    wellKnownDir,
    "assetlinks.json"
  ),
  `${JSON.stringify(assetLinks, null, 2)}\n`
);

console.log(
  "Generated .well-known files from shared/mobileAppLinks.json"
);

if (!config.ios.appleTeamId) {
  console.warn(
    "Warning: ios.appleTeamId is not set. Update shared/mobileAppLinks.json before publishing iOS Universal Links."
  );
}

if (
  !config.android.sha256CertFingerprints
    ?.length
) {
  console.warn(
    "Warning: android.sha256CertFingerprints is empty. Update shared/mobileAppLinks.json before publishing Android App Links."
  );
}
