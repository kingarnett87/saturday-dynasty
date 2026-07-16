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

export default function Members() {
  const { leagueId } = useParams();

  const [members, setMembers] = useState([]);
  const [hideOwner, setHideOwner] =
    useState(false);

  useEffect(() => {
    loadMembers();
  }, []);

  const loadMembers = async () => {
    try {
      const leagueDoc = await getDoc(
        doc(db, "leagues", leagueId)
      );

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
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div className="sd-stadium-panel sd-stack sd-stack--lg">
      <h1 className="sd-heading sd-heading--lg">
        🏈 League Members
      </h1>

      <h3>
        Total Members: {members.length}
      </h3>

      <br />

      {members.map((member, index) => (
        <div
          key={member.id}
          style={{
            border: "1px solid #ccc",
            borderRadius: "10px",
            padding: "20px",
            marginBottom: "20px",
          }}
        >
          <h2>
            #{index + 1} {member.username}

            {member.isOwner &&
              !hideOwner && (
              <span
                style={{
                  color: "gold",
                  marginLeft: "10px",
                  fontSize: "18px",
                }}
              >
                👑 League Owner
              </span>
            )}
          </h2>

          <p>
            📍 {member.city}, {member.state}
          </p>

          <p>
            <strong>Total Points:</strong>{" "}
            {member.totalPoints || 0}
          </p>

          <hr />

          <h3>Selected Teams</h3>

          <p>
            <strong>SEC:</strong>{" "}
            {member.secTeam || "-"}
          </p>

          <p>
            <strong>Big Ten:</strong>{" "}
            {member.bigTenTeam || "-"}
          </p>

          <p>
            <strong>ACC:</strong>{" "}
            {member.accTeam || "-"}
          </p>

          <p>
            <strong>Big 12:</strong>{" "}
            {member.big12Team || "-"}
          </p>

          <p>
            <strong>Group of 5:</strong>{" "}
            {member.g5Team || "-"}
          </p>

          <hr />

          <h3>Tiebreaker</h3>

          {canViewTiebreaker(
            member.id,
            auth.currentUser
          ) ? (
            <>
              <p>
                <strong>Army:</strong>{" "}
                {member.armyScore ?? "-"}
              </p>

              <p>
                <strong>Navy:</strong>{" "}
                {member.navyScore ?? "-"}
              </p>
            </>
          ) : (
            <p>
              {hasTiebreakerSubmission(
                member
              )
                ? "Tiebreaker Submitted"
                : "-"}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}