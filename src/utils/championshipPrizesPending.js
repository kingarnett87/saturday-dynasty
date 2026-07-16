const SESSION_KEY =
  "sd-championship-pending-submission";

export function savePendingChampionshipSubmission(
  submission
) {
  if (!submission?.leagueId) {
    return;
  }

  try {
    sessionStorage.setItem(
      SESSION_KEY,
      JSON.stringify(submission)
    );
  } catch {
    // Ignore storage errors.
  }
}

export function loadPendingChampionshipSubmission() {
  try {
    const raw =
      sessionStorage.getItem(
        SESSION_KEY
      );

    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw);

    return parsed?.leagueId
      ? parsed
      : null;
  } catch {
    return null;
  }
}

export function clearPendingChampionshipSubmission() {
  try {
    sessionStorage.removeItem(
      SESSION_KEY
    );
  } catch {
    // Ignore storage errors.
  }
}
