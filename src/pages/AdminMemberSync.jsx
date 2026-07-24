import { useState } from "react";
import { Navigate } from "react-router-dom";

import {
  collection,
  getDocs,
  getDoc,
  setDoc,
  doc,
  query,
  where
} from "firebase/firestore";

import { auth, db } from "../firebase";
import PageNav from "../components/PageNav";
import { isAdminUser } from "../utils/admin";
import {
  createMemberJoinPayload,
} from "../utils/memberJoinMetadata";
import { useSystemMode } from "../hooks/useSystemMode";

export default function AdminMemberSync() {
  const { currentWeek, mode } =
    useSystemMode();
  const [rows, setRows] = useState([]);
  const [leaguesScanned, setLeaguesScanned] =
    useState(0);
  const [membersScanned, setMembersScanned] =
    useState(0);
  const [missingProfiles, setMissingProfiles] =
    useState(0);
  const [repairsCreated, setRepairsCreated] =
    useState(null);
  const [scanning, setScanning] =
    useState(false);
  const [repairing, setRepairing] =
    useState(false);
  const [message, setMessage] =
    useState("");

  if (
    !isAdminUser(
      auth.currentUser
    )
  ) {
    return <Navigate to="/dashboard" />;
  }

  const findUserByEmail =
    async (email, cache) => {
      if (cache.has(email)) {
        return cache.get(email);
      }

      const snapshot =
        await getDocs(
          query(
            collection(
              db,
              "users"
            ),
            where(
              "email",
              "==",
              email
            )
          )
        );

      const user = snapshot.empty
        ? null
        : {
            uid: snapshot.docs[0].id,
            email:
              snapshot.docs[0].data()
                .email,
          };

      cache.set(email, user);
      return user;
    };

  const runScan = async (
    options = {}
  ) => {
    setScanning(true);
    setMessage("");

    if (!options.preserveRepairs) {
      setRepairsCreated(null);
    }

    try {
      const leaguesSnapshot =
        await getDocs(
          collection(db, "leagues")
        );

      const userCache = new Map();
      const scanRows = [];
      let memberTotal = 0;
      let missingTotal = 0;

      for (const leagueDoc of leaguesSnapshot.docs) {
        const leagueId =
          leagueDoc.id;
        const league =
          leagueDoc.data();
        const memberEmails =
          league.members ?? [];

        for (const email of memberEmails) {
          memberTotal += 1;

          const user =
            await findUserByEmail(
              email,
              userCache
            );

          if (!user) {
            scanRows.push({
              leagueId,
              leagueName:
                league.leagueName ||
                "Unnamed League",
              email,
              uid: "—",
              status:
                "Missing Profile",
            });
            missingTotal += 1;
            continue;
          }

          const memberSnap =
            await getDoc(
              doc(
                db,
                "leagues",
                leagueId,
                "members",
                user.uid
              )
            );

          const status =
            memberSnap.exists()
              ? "Synced"
              : "Missing Profile";

          if (
            status ===
            "Missing Profile"
          ) {
            missingTotal += 1;
          }

          scanRows.push({
            leagueId,
            leagueName:
              league.leagueName ||
              "Unnamed League",
            email,
            uid: user.uid,
            status,
          });
        }
      }

      setRows(scanRows);
      setLeaguesScanned(
        leaguesSnapshot.size
      );
      setMembersScanned(memberTotal);
      setMissingProfiles(missingTotal);
    } catch (error) {
      console.error(error);
      setMessage(error.message);
    }

    setScanning(false);
  };

  const repairMissingProfiles =
    async () => {
      const toRepair =
        rows.filter(
          (row) =>
            row.status ===
              "Missing Profile" &&
            row.uid !== "—"
        );

      if (toRepair.length === 0) {
        setMessage(
          "No repairable missing profiles found. Run Scan first."
        );
        return;
      }

      setRepairing(true);
      setMessage("");

      try {
        let repaired = 0;

        for (const row of toRepair) {
          await setDoc(
            doc(
              db,
              "leagues",
              row.leagueId,
              "members",
              row.uid
            ),
            {
              email: row.email,
              totalPoints: 0,
              ...createMemberJoinPayload({
                currentWeek,
                mode,
                useMidseasonAddRule: true,
              }),
            },
            { merge: true }
          );

          repaired += 1;
        }

        setRepairsCreated(repaired);
        await runScan({
          preserveRepairs: true,
        });
      } catch (error) {
        console.error(error);
        setMessage(error.message);
      }

      setRepairing(false);
    };

  return (
    <div
      style={{
        maxWidth: "1200px",
        margin: "40px auto",
        padding: "0 20px",
      }}
    >
      <PageNav />

      <h1>
        🔧 Member Sync Repair
      </h1>

      <p>
        Scan leagues for members in
        {" "}
        <code>league.members[]</code>
        {" "}
        without a matching
        {" "}
        <code>members/{"{uid}"}</code>
        {" "}
        profile.
      </p>

      <div
        style={{
          display: "flex",
          gap: "12px",
          flexWrap: "wrap",
          marginBottom: "20px",
        }}
      >
        <button
          onClick={runScan}
          disabled={scanning}
        >
          {scanning
            ? "Scanning..."
            : "Scan"}
        </button>

        <button
          onClick={
            repairMissingProfiles
          }
          disabled={
            repairing ||
            scanning ||
            missingProfiles === 0
          }
        >
          {repairing
            ? "Repairing..."
            : "Repair Missing Profiles"}
        </button>
      </div>

      {(leaguesScanned > 0 ||
        membersScanned > 0) && (
        <div
          style={{
            border:
              "1px solid #ccc",
            borderRadius: "10px",
            padding: "15px",
            marginBottom: "20px",
            textAlign: "left",
          }}
        >
          <p>
            <strong>
              Leagues Scanned:
            </strong>{" "}
            {leaguesScanned}
          </p>

          <p>
            <strong>
              Members Scanned:
            </strong>{" "}
            {membersScanned}
          </p>

          <p>
            <strong>
              Missing Profiles:
            </strong>{" "}
            {missingProfiles}
          </p>

          {repairsCreated !==
            null && (
            <p>
              <strong>
                Repairs Created:
              </strong>{" "}
              {repairsCreated}
            </p>
          )}
        </div>
      )}

      {message && (
        <p
          style={{
            color: "red",
            fontWeight: "bold",
          }}
        >
          {message}
        </p>
      )}

      {rows.length > 0 && (
        <div
          style={{
            overflowX: "auto",
          }}
        >
          <table
            style={{
              width: "100%",
              borderCollapse:
                "collapse",
              textAlign: "left",
            }}
          >
            <thead>
              <tr>
                <th
                  style={{
                    borderBottom:
                      "1px solid #ccc",
                    padding: "8px",
                  }}
                >
                  League Name
                </th>
                <th
                  style={{
                    borderBottom:
                      "1px solid #ccc",
                    padding: "8px",
                  }}
                >
                  League ID
                </th>
                <th
                  style={{
                    borderBottom:
                      "1px solid #ccc",
                    padding: "8px",
                  }}
                >
                  Email
                </th>
                <th
                  style={{
                    borderBottom:
                      "1px solid #ccc",
                    padding: "8px",
                  }}
                >
                  UID
                </th>
                <th
                  style={{
                    borderBottom:
                      "1px solid #ccc",
                    padding: "8px",
                  }}
                >
                  Status
                </th>
              </tr>
            </thead>

            <tbody>
              {rows.map(
                (row, index) => (
                  <tr
                    key={`${row.leagueId}-${row.email}-${index}`}
                  >
                    <td
                      style={{
                        borderBottom:
                          "1px solid #eee",
                        padding: "8px",
                      }}
                    >
                      {
                        row.leagueName
                      }
                    </td>
                    <td
                      style={{
                        borderBottom:
                          "1px solid #eee",
                        padding: "8px",
                        fontSize:
                          "12px",
                      }}
                    >
                      {
                        row.leagueId
                      }
                    </td>
                    <td
                      style={{
                        borderBottom:
                          "1px solid #eee",
                        padding: "8px",
                      }}
                    >
                      {row.email}
                    </td>
                    <td
                      style={{
                        borderBottom:
                          "1px solid #eee",
                        padding: "8px",
                        fontSize:
                          "12px",
                      }}
                    >
                      {row.uid}
                    </td>
                    <td
                      style={{
                        borderBottom:
                          "1px solid #eee",
                        padding: "8px",
                        color:
                          row.status ===
                          "Synced"
                            ? "green"
                            : "red",
                        fontWeight:
                          "bold",
                      }}
                    >
                      {row.status}
                    </td>
                  </tr>
                )
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
