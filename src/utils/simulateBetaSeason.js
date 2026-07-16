import {
  importWeekResultsForWeek,
  processLeagueScores,
} from "./adminWeekOperations";
import { notifyScoreDataInvalidated } from "./scoreCache";
import { resetBetaScoresData } from "./resetBetaScores";
import { writeSystemSettings } from "./systemSettingsWrite";
import {
  getArmyNavyWeek,
  getMaxWeek,
  getMinWeek,
  getSeasonConfig,
} from "./seasonConfig";
import {
  fetchAllCollectionDocsFromServer,
} from "./firestoreServer";

export const SIMULATE_BETA_SEASON_WARNING_MESSAGE =
  "⚠ SIMULATE FULL BETA SEASON\n\nThis will:\n\n• Reset all beta scores, MVPs, and standings\n• Import real results for Weeks 1–14 from CollegeFootballData (including Army/Navy)\n• Process league standings week by week using only that week's picked-team scores\n• Set the current week to the final week\n\nType SIMULATE to continue.";

export async function simulateBetaSeason({
  mode = "beta",
  onProgress = () => {},
} = {}) {
  const config =
    getSeasonConfig(mode);
  const minWeek =
    getMinWeek(mode);
  const maxWeek =
    getMaxWeek(mode);
  const simulationStartWeek =
    mode === "beta"
      ? Math.max(1, minWeek)
      : minWeek;
  const armyNavyWeek =
    getArmyNavyWeek(mode);

  onProgress(
    "Resetting beta scoring data..."
  );

  await resetBetaScoresData();

  const remainingTeamScores =
    await fetchAllCollectionDocsFromServer(
      "teamScores"
    );

  if (remainingTeamScores.length > 0) {
    throw new Error(
      `Score reset incomplete: ${remainingTeamScores.length} teamScores still on server.`
    );
  }

  await writeSystemSettings(
    {
      armyNavyResult: null,
      lastImportWeek: null,
      lastProcessedWeek: null,
    },
    "SIMULATE BETA SEASON RESET"
  );

  let totalImported = 0;
  let armyNavyCaptured = false;
  const weekResults = [];

  for (
    let week = simulationStartWeek;
    week <= maxWeek;
    week += 1
  ) {
    onProgress(
      `Importing Week ${week} (${config.label})...`
    );

    const importResult =
      await importWeekResultsForWeek(
        week,
        mode
      );

    totalImported +=
      importResult.imported;

    if (importResult.armyNavyResult) {
      armyNavyCaptured = true;
    }

    onProgress(
      `Processing Week ${week} standings...`
    );

    const processResult =
      await processLeagueScores({
        processedWeek: week,
        activityMessage: `Beta simulation: Week ${week} processed`,
        mode,
      });

    weekResults.push({
      week,
      imported: importResult.imported,
      skipped: importResult.skipped,
      leaguesProcessed:
        processResult.leaguesProcessed,
      membersUpdated:
        processResult.membersUpdated,
      armyNavyResult:
        importResult.armyNavyResult ??
        null,
    });
  }

  onProgress(
    "Finalizing season state..."
  );

  await writeSystemSettings(
    {
      currentWeek: maxWeek,
      lastImportWeek: maxWeek,
      lastProcessedWeek: maxWeek,
    },
    "SIMULATE BETA SEASON"
  );

  notifyScoreDataInvalidated(
    "beta-season-simulated"
  );

  return {
    season: config.season,
    seasonLabel: config.label,
    weeksProcessed:
      maxWeek - simulationStartWeek + 1,
    minWeek: simulationStartWeek,
    maxWeek,
    armyNavyWeek,
    totalImported,
    armyNavyCaptured,
    weekResults,
  };
}
