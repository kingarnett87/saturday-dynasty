import {
  getFunctions,
  httpsCallable,
} from "firebase/functions";

import { app, auth } from "../firebase";
import { UPCOMING_GAMES_SEASON } from "./seasonConfig";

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

  const response = await refreshGames({
    year: UPCOMING_GAMES_SEASON,
    week: Number(weekNumber),
  });

  return response.data;
}
