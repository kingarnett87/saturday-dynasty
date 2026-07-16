import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import {
  collection,
  getDocs,
  doc,
  getDoc,
} from "firebase/firestore";
import { auth, db } from "../firebase";

import {
  canViewTiebreaker,
  hasTiebreakerSubmission
} from "../utils/tiebreakerPrivacy";
import {
  buildMemberDisplayRecord,
} from "../utils/memberDisplay";

export default function LeagueMembers() {
  const { leagueId } = useParams();

  const [members, setMembers] = useState([]);

  useEffect(() => {
    loadMembers();
  }, []);

  const loadMembers = async () => {
    try {
      const leagueDoc = await getDoc(
        doc(db, "leagues", leagueId)
      );
      const leagueOwner =
        leagueDoc.data()?.owner;

      const snapshot = await getDocs(
        collection(db, "leagues", leagueId, "members")
      );

      const data = [];

      for (const memberDoc of snapshot.docs) {
        data.push(
          await buildMemberDisplayRecord({
            memberUid: memberDoc.id,
            memberData: memberDoc.data(),
            leagueOwnerEmail: leagueOwner,
          })
        );
      }

      setMembers(data);
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div
      style={{
        maxWidth: "1200px",
        margin: "40px auto",
        textAlign: "center",
      }}
    >
      <h1>League Members</h1>

      {members.length === 0 ? (
        <p>No members found.</p>
      ) : (
        members.map((member) => (
          <div
            key={member.id}
            style={{
              border: "1px solid #ccc",
              borderRadius: "12px",
              padding: "20px",
              margin: "20px auto",
              maxWidth: "700px",
              textAlign: "left",
            }}
          >
            <h2>{member.username}</h2>

            <hr />

            <p>
              <strong>SEC:</strong>{" "}
              {member.secTeam || "Not Selected"}
            </p>

            <p>
              <strong>Big Ten:</strong>{" "}
              {member.bigTenTeam || "Not Selected"}
            </p>

            <p>
              <strong>ACC:</strong>{" "}
              {member.accTeam || "Not Selected"}
            </p>

            <p>
              <strong>Big 12:</strong>{" "}
              {member.big12Team || "Not Selected"}
            </p>

            <p>
              <strong>Group of 5:</strong>{" "}
              {member.g5Team || "Not Selected"}
            </p>

            <hr />

            {canViewTiebreaker(
              member.id,
              auth.currentUser
            ) ? (
              <>
                <p>
                  <strong>Army Prediction:</strong>{" "}
                  {member.armyScore ?? "-"}
                </p>

                <p>
                  <strong>Navy Prediction:</strong>{" "}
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

            <hr />

            <h3>
              Total Points:{" "}
              {member.totalPoints || 0}
            </h3>
          </div>
        ))
      )}
    </div>
  );
}
