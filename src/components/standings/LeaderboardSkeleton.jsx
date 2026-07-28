import { memo } from "react";

function LeaderboardSkeletonRow() {
  return (
    <div
      className="sd-lb-row sd-lb-row--skeleton"
      aria-hidden="true"
    >
      <div className="sd-lb-row__rank-col">
        <span className="sd-lb-skeleton sd-lb-skeleton--rank" />
      </div>
      <div className="sd-lb-row__body">
        <div className="sd-lb-row__top">
          <span className="sd-lb-skeleton sd-lb-skeleton--name" />
          <span className="sd-lb-skeleton sd-lb-skeleton--points" />
        </div>
        <span className="sd-lb-skeleton sd-lb-skeleton--location" />
        <span className="sd-lb-skeleton sd-lb-skeleton--picks" />
      </div>
    </div>
  );
}

function LeaderboardSkeleton({
  rows = 10,
}) {
  return (
    <div
      className="sd-standings-board__list"
      aria-busy="true"
      aria-label="Loading leaderboard"
    >
      {Array.from(
        { length: rows },
        (_, index) => (
          <LeaderboardSkeletonRow
            key={`lb-skeleton-${index}`}
          />
        )
      )}
    </div>
  );
}

export default memo(LeaderboardSkeleton);
