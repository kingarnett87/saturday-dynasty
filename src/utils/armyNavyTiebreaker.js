export function getPredictedWinner({
  armyScore,
  navyScore,
}) {
  const army = Number(armyScore);
  const navy = Number(navyScore);

  if (
    !Number.isFinite(army) ||
    !Number.isFinite(navy)
  ) {
    return null;
  }

  if (army > navy) {
    return "army";
  }

  if (navy > army) {
    return "navy";
  }

  return "tie";
}

export function hasWinnerPrediction(
  prediction
) {
  return (
    getPredictedWinner(
      prediction
    ) != null
  );
}

export function didPredictWinner({
  prediction,
  actual,
}) {
  const predictedWinner =
    getPredictedWinner(
      prediction
    );
  const actualWinner =
    getPredictedWinner(actual);

  if (
    !predictedWinner ||
    !actualWinner
  ) {
    return false;
  }

  return (
    predictedWinner ===
    actualWinner
  );
}

export function getCombinedScoreDistance(
  prediction,
  actual
) {
  const army = Number(
    prediction?.armyScore
  );
  const navy = Number(
    prediction?.navyScore
  );
  const actualArmy = Number(
    actual?.armyScore
  );
  const actualNavy = Number(
    actual?.navyScore
  );

  if (
    !Number.isFinite(army) ||
    !Number.isFinite(navy) ||
    !Number.isFinite(
      actualArmy
    ) ||
    !Number.isFinite(actualNavy)
  ) {
    return Number.POSITIVE_INFINITY;
  }

  return (
    Math.abs(
      army - actualArmy
    ) +
    Math.abs(
      navy - actualNavy
    )
  );
}

export function getMarginDistance(
  prediction,
  actual
) {
  const army = Number(
    prediction?.armyScore
  );
  const navy = Number(
    prediction?.navyScore
  );
  const actualArmy = Number(
    actual?.armyScore
  );
  const actualNavy = Number(
    actual?.navyScore
  );

  if (
    !Number.isFinite(army) ||
    !Number.isFinite(navy) ||
    !Number.isFinite(
      actualArmy
    ) ||
    !Number.isFinite(actualNavy)
  ) {
    return Number.POSITIVE_INFINITY;
  }

  const predictedMargin =
    Math.abs(army - navy);
  const actualMargin = Math.abs(
    actualArmy - actualNavy
  );

  return Math.abs(
    predictedMargin -
      actualMargin
  );
}

export function compareArmyNavyTiebreaker(
  memberA,
  memberB,
  actual
) {
  if (
    !actual ||
    actual.armyScore == null ||
    actual.navyScore == null
  ) {
    return 0;
  }

  const predictionA = {
    armyScore: memberA?.armyScore,
    navyScore: memberA?.navyScore,
  };
  const predictionB = {
    armyScore: memberB?.armyScore,
    navyScore: memberB?.navyScore,
  };

  const winnerA =
    didPredictWinner({
      prediction: predictionA,
      actual,
    });
  const winnerB =
    didPredictWinner({
      prediction: predictionB,
      actual,
    });

  if (winnerA !== winnerB) {
    return winnerA ? -1 : 1;
  }

  const distanceA =
    getCombinedScoreDistance(
      predictionA,
      actual
    );
  const distanceB =
    getCombinedScoreDistance(
      predictionB,
      actual
    );

  if (distanceA !== distanceB) {
    return distanceA - distanceB;
  }

  const marginA =
    getMarginDistance(
      predictionA,
      actual
    );
  const marginB =
    getMarginDistance(
      predictionB,
      actual
    );

  return marginA - marginB;
}

export function sortMembersWithArmyNavyTiebreaker(
  members,
  actual
) {
  return [...members].sort(
    (memberA, memberB) => {
      const pointsDiff =
        (memberB.totalPoints ||
          0) -
        (memberA.totalPoints ||
          0);

      if (pointsDiff !== 0) {
        return pointsDiff;
      }

      const mvpDiff =
        (memberB.weeklyMvpCount ||
          0) -
        (memberA.weeklyMvpCount ||
          0);

      if (mvpDiff !== 0) {
        return mvpDiff;
      }

      return compareArmyNavyTiebreaker(
        memberA.memberData ||
          memberA,
        memberB.memberData ||
          memberB,
        actual
      );
    }
  );
}
