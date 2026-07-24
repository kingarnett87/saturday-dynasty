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

import { auth, db } from "../firebase";
import AppLoading from "../components/common/AppLoading";
import { Button, Card } from "../components/ui";

import {
  canViewTiebreaker,
  hasTiebreakerSubmission
} from "../utils/tiebreakerPrivacy";
import {
  buildMemberDisplayRecord,
} from "../utils/memberDisplay";
import {
  isOfficialLeague,
} from "../utils/officialLeague";
import {
  getUserFacingError,
} from "../utils/userFacingError";

export default function Members() {
  const { leagueId } = useParams();

  const [members, setMembers] = useState([]);
  const [hideOwner, setHideOwner] =
    useState(false);
  const [loading, setLoading] =
    useState(true);
  const [error, setError] =
    useState(null);

  useEffect(() => {
    loadMembers();
  }, [leagueId]);

  const loadMembers = async () => {
    setLoading(true);
    setError(null);

    try {
      const leagueDoc = await getDoc(
        doc(db, "leagues", leagueId)
      );

      if (!leagueDoc.exists()) {
        setError(
          "This league could not be found."
        );
        setMembers([]);
        return;
      }

      const leagueData =
        leagueDoc.data();

      setHideOwner(
        isOfficialLeague({
          id: leagueDoc.id,
          ...leagueData,
        })
      );

      const leagueOwner =
        leagueData?.owner;

      const snapshot = await getDocs(
        collection(
          db,
          "leagues",
          leagueId,
          "members"
        )
      );

      const memberList = [];

      for (const memberDoc of snapshot.docs) {
        const memberData = memberDoc.data();

        memberList.push(
          await buildMemberDisplayRecord({
            memberUid: memberDoc.id,
            memberData,
            leagueOwnerEmail: leagueOwner,
          })
        );
      }

      memberList.sort(
        (a, b) =>
          (b.totalPoints || 0) -
          (a.totalPoints || 0)
      );

      setMembers(memberList);
    } catch (loadError) {
      console.error(loadError);
      setError(
        getUserFacingError(
          loadError,
          "Unable to load league members. Please try again."
        )
      );
      setMembers([]);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <AppLoading message="Loading league members..." />
    );
  }

  if (error) {
    return (
      <div className="sd-stadium-panel sd-stack sd-stack--lg">
        <div className="sd-alert sd-alert--error">
          {error}
        </div>
        <Button
          variant="secondary"
          onClick={loadMembers}
        >
          Try Again
        </Button>
      </div>
    );
  }

  return (
    <div className="sd-stadium-panel sd-stack sd-stack--lg">
      <h1 className="sd-heading sd-heading--lg">
        🏈 League Members
      </h1>

      <p className="sd-text sd-text--muted">
        Total Members: {members.length}
      </p>

      {members.length === 0 ? (
        <Card title="No Members Yet">
          <p className="sd-text">
            Members will appear here once
            players join the league.
          </p>
        </Card>
      ) : (
        members.map((member, index) => (
          <Card
            key={member.id}
            title={`#${index + 1} ${member.username}${
              member.isOwner &&
              !hideOwner
                ? " 👑"
                : ""
            }`}
          >
            {member.isOwner &&
              !hideOwner && (
              <p className="sd-text sd-text--sm sd-text--muted">
                League Owner
              </p>
            )}

            <p className="sd-text">
              📍 {member.city}, {member.state}
            </p>

            <p className="sd-text">
              <strong>Total Points:</strong>{" "}
              {member.totalPoints || 0}
            </p>

            <h3 className="sd-heading sd-heading--sm">
              Selected Teams
            </h3>

            <p className="sd-text">
              <strong>SEC:</strong>{" "}
              {member.secTeam || "-"}
            </p>
            <p className="sd-text">
              <strong>Big Ten:</strong>{" "}
              {member.bigTenTeam || "-"}
            </p>
            <p className="sd-text">
              <strong>ACC:</strong>{" "}
              {member.accTeam || "-"}
            </p>
            <p className="sd-text">
              <strong>Big 12:</strong>{" "}
              {member.big12Team || "-"}
            </p>
            <p className="sd-text">
              <strong>Group of 5:</strong>{" "}
              {member.g5Team || "-"}
            </p>

            <h3 className="sd-heading sd-heading--sm">
              Tiebreaker
            </h3>

            {canViewTiebreaker(
              member.id,
              auth.currentUser
            ) ? (
              <>
                <p className="sd-text">
                  <strong>Army:</strong>{" "}
                  {member.armyScore ?? "-"}
                </p>
                <p className="sd-text">
                  <strong>Navy:</strong>{" "}
                  {member.navyScore ?? "-"}
                </p>
              </>
            ) : (
              <p className="sd-text">
                {hasTiebreakerSubmission(
                  member
                )
                  ? "Tiebreaker Submitted"
                  : "-"}
              </p>
            )}
          </Card>
        ))
      )}
    </div>
  );
}
