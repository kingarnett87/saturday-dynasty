import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import {
  useParams
} from "react-router-dom";
import {
  collection,
  getDocs,
  doc,
  getDoc
} from "firebase/firestore";

import { db } from "../firebase";
import { Badge } from "../components/ui";
import AppLoading from "../components/common/AppLoading";
import { buildMemberDisplayRecord } from "../utils/memberDisplay";
import { getWeeklyScoreTotalsForLeague, resolveMemberTotalPoints } from "../utils/weeklyScoreTotals";
import {
  isOfficialLeague,
} from "../utils/officialLeague";
import OfficialLeagueBadge from "../components/OfficialLeagueBadge";
import {
  formatMemberLocation,
  formatTeamPicksLine,
  getPlayerRank,
  getRankIndicator,
} from "../utils/standingsDisplay";
import {
  getUserFacingError,
} from "../utils/userFacingError";
import { Button } from "../components/ui";

function RankIndicator({ player }) {
  const indicator =
    getRankIndicator(player);

  if (!indicator) {
    return null;
  }

  return (
    <span
      className={`sd-lb-ind sd-lb-ind--${indicator.type}`}
      title={indicator.label}
      aria-label={indicator.label}
    >
      {indicator.icon}
    </span>
  );
}

function PodiumSpot({
  player,
  place,
  pedestal,
}) {
  const location =
    formatMemberLocation(player);

  return (
    <motion.div
      className={`sd-podium-spot sd-podium-spot--${pedestal}`}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
    >
      <div className="sd-podium-spot__card">
        <span className="sd-podium-spot__place">
          {place}
        </span>
        {player.currentRank === 1 && (
          <span
            className="sd-podium-spot__leader"
            title="Current Leader"
            aria-label="Current Leader"
          >
            🔥
          </span>
        )}
        <p className="sd-podium-spot__name">
          {player.username}
        </p>
        <p className="sd-podium-spot__points">
          {player.totalPoints}
          <span> pts</span>
        </p>
        {location && (
          <p className="sd-podium-spot__location">
            {location}
          </p>
        )}
        {player.isOwner && (
          <Badge variant="gold">👑</Badge>
        )}
      </div>
      <div className="sd-podium-spot__pedestal" />
    </motion.div>
  );
}

function LeaderboardRow({
  player,
  index,
}) {
  const rank = getPlayerRank(
    player,
    index
  );
  const location =
    formatMemberLocation(player);
  const picksLine =
    formatTeamPicksLine(player);

  return (
    <motion.article
      className={`sd-lb-row ${
        rank === 1
          ? "sd-lb-row--leader"
          : ""
      }`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{
        delay: index * 0.02,
      }}
    >
      <div className="sd-lb-row__rank-col">
        <span className="sd-lb-row__rank">
          {rank}
        </span>
        <RankIndicator
          player={player}
        />
      </div>

      <div className="sd-lb-row__body">
        <div className="sd-lb-row__top">
          <p className="sd-lb-row__name">
            {player.username}
            {player.isOwner && (
              <span className="sd-lb-row__owner">
                👑
              </span>
            )}
          </p>
          <p className="sd-lb-row__points">
            {player.totalPoints}
          </p>
        </div>

        {location && (
          <p className="sd-lb-row__location">
            {location}
          </p>
        )}

        <p
          className="sd-lb-row__picks"
          title={picksLine}
        >
          {picksLine}
        </p>
      </div>
    </motion.article>
  );
}

export default function Standings() {
  const { leagueId } = useParams();

  const [standings, setStandings] = useState([]);
  const [league, setLeague] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadStandings();
  }, [leagueId]);

  const loadStandings = async () => {
    setLoading(true);
    setError(null);

    try {
      const leagueDoc = await getDoc(
        doc(db, "leagues", leagueId)
      );

      const leagueData =
        leagueDoc.data();

      setLeague({
        id: leagueDoc.id,
        ...leagueData,
      });

      const leagueOwner =
        leagueData?.owner;
      const hideOwner =
        isOfficialLeague({
          id: leagueDoc.id,
          ...leagueData,
        });

      const membersSnapshot = await getDocs(
        collection(
          db,
          "leagues",
          leagueId,
          "members"
        )
      );

      const membersById = new Map(
        membersSnapshot.docs.map(
          (memberDoc) => [
            memberDoc.id,
            memberDoc.data(),
          ]
        )
      );

      let weeklyScoreTotals =
        new Map();

      try {
        weeklyScoreTotals =
          await getWeeklyScoreTotalsForLeague(
            leagueId,
            membersById
          );
      } catch (weeklyScoreError) {
        console.warn(
          "[Standings] weeklyScores query failed; using member totals",
          weeklyScoreError
        );
      }

      const standingsData = [];

      for (const memberDoc of membersSnapshot.docs) {
        const memberData = memberDoc.data();

        const displayRecord =
          await buildMemberDisplayRecord({
            memberUid: memberDoc.id,
            memberData,
            leagueOwnerEmail: leagueOwner,
          });

        displayRecord.totalPoints =
          resolveMemberTotalPoints(
            memberData,
            weeklyScoreTotals.get(
              memberDoc.id
            ) || 0
          );

        standingsData.push(
          displayRecord
        );
      }

      const normalizedStandings =
        hideOwner
          ? standingsData.map(
              (player) => ({
                ...player,
                isOwner: false,
              })
            )
          : standingsData;

      normalizedStandings.sort(
        (a, b) =>
          (b.totalPoints || 0) -
          (a.totalPoints || 0) ||
          (a.currentRank ||
            999) -
          (b.currentRank ||
            999)
      );

      setStandings(
        normalizedStandings.map(
          (player, index) => ({
            ...player,
            currentRank: index + 1,
          })
        )
      );
    } catch (loadError) {
      console.error(loadError);
      setError(
        getUserFacingError(
          loadError,
          "Unable to load standings. Please try again."
        )
      );
      setStandings([]);
    }

    setLoading(false);
  };

  if (loading) {
    return (
      <AppLoading message="Loading standings..." />
    );
  }

  if (error) {
    return (
      <div className="sd-standings sd-stadium-panel sd-stack sd-stack--lg">
        <div className="sd-alert sd-alert--error">
          {error}
        </div>
        <Button
          variant="secondary"
          onClick={loadStandings}
        >
          Try Again
        </Button>
      </div>
    );
  }

  return (
    <div className="sd-standings sd-stadium-panel">
      {isOfficialLeague(league) && (
        <div className="sd-standings__badge">
          <OfficialLeagueBadge />
        </div>
      )}

      {standings.length >= 3 && (
        <section
          className="sd-standings-podium"
          aria-label="Top 3 podium"
        >
          <div className="sd-podium-mobile">
            <PodiumSpot
              player={standings[1]}
              place="2nd"
              pedestal="second"
            />
            <PodiumSpot
              player={standings[0]}
              place="1st"
              pedestal="first"
            />
            <PodiumSpot
              player={standings[2]}
              place="3rd"
              pedestal="third"
            />
          </div>
        </section>
      )}

      <section
        className="sd-standings-board"
        aria-label="Full leaderboard"
      >
        <header className="sd-standings-board__header">
          <h2 className="sd-standings-board__title">
            Leaderboard
          </h2>
          <span className="sd-standings-board__count">
            {standings.length} players
          </span>
        </header>

        <div className="sd-standings-board__list">
          {standings.length === 0 ? (
            <p className="sd-text sd-text--muted sd-text--sm sd-standings-board__empty">
              No standings yet. Scores will appear here after the first week is processed.
            </p>
          ) : (
            standings.map((player, index) => (
              <LeaderboardRow
                key={player.id}
                player={player}
                index={index}
              />
            ))
          )}
        </div>
      </section>
    </div>
  );
}
