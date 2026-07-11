import { useEffect, useState } from "react";
import {
  useParams,
  useSearchParams
} from "react-router-dom";
import {
  collection,
  getDocs,
  doc,
  getDoc
} from "firebase/firestore";

import { auth, db } from "../firebase";
import PageNav from "../components/PageNav";
import AdminReadOnlyBanner from "../components/AdminReadOnlyBanner";

import {
  canViewTiebreaker,
  hasTiebreakerSubmission
} from "../utils/tiebreakerPrivacy";

export default function Members() {
  const { leagueId } = useParams();
  const [searchParams] =
    useSearchParams();
  const isAdminView =
    searchParams.get(
      "adminView"
    ) === "1";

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

        let username = "Unknown User";
        let city = "";
        let state = "";

        try {
          const userDoc = await getDoc(
            doc(db, "users", memberDoc.id)
          );

          if (userDoc.exists()) {
            username =
              userDoc.data().username ||
              memberData.email;

            city =
              userDoc.data().city || "";

            state =
              userDoc.data().state || "";
          }
        } catch (err) {
          console.log(err);
        }

        memberList.push({
          id: memberDoc.id,
          username,
          city,
          state,
          isOwner:
            memberData.email ===
            leagueOwner,
          ...memberData,
        });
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
    <div
      style={{
        maxWidth: "1100px",
        margin: "40px auto",
        textAlign: "center",
      }}
    >
      <PageNav />

      {isAdminView && (
        <AdminReadOnlyBanner />
      )}

      <h1>🏈 League Members</h1>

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

            {member.isOwner && (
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