const fs = require("fs");
const path = require("path");

const repoSharedDir = path.join(
  __dirname,
  "..",
  "shared"
);
const functionsSharedDir = path.join(
  __dirname,
  "shared"
);

const sharedModules = [
  "weeklyPickLock.cjs",
  "memberJoinScoring.cjs",
  "pickSubmissionValidation.cjs",
  "demoTeamsData.cjs",
  "demoUserGenerator.cjs",
];

fs.mkdirSync(functionsSharedDir, {
  recursive: true,
});

for (const fileName of sharedModules) {
  const sourcePath = path.join(
    repoSharedDir,
    fileName
  );
  const targetPath = path.join(
    functionsSharedDir,
    fileName
  );

  if (!fs.existsSync(sourcePath)) {
    throw new Error(
      `Missing shared module: ${sourcePath}`
    );
  }

  fs.copyFileSync(sourcePath, targetPath);
}

console.log(
  `Synced ${sharedModules.length} shared modules into functions/shared/`
);
