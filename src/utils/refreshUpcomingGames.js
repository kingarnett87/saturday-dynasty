import {
  getFunctions,
  httpsCallable,
} from "firebase/functions";

import { app, auth } from "../firebase";
import { getCurrentSeason } from "./season";

export async function refreshUpcomingGamesForWeek(
  weekNumber,
  mode = "beta"
) {
  if (!auth.currentUser) {
    throw new Error(
      "Not logged in."
    );
  }

  await auth.currentUser.getIdToken(
    true
  );

  const functions = getFunctions(
    app,
    "us-central1"
  );

  const refreshGames = httpsCallable(
    functions,
    "refreshUpcomingGames"
  );

  const season = getCurrentSeason(mode);

  const response = await refreshGames({
    year: season,
    week: Number(weekNumber),
  });

  return response.data;
}
