import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  collection,
  getDocs,
  getDoc,
  updateDoc,
  deleteDoc,
  doc,
  query,
  where,
  serverTimestamp
} from "firebase/firestore";

import {
  auth,
  db
} from "../firebase";

import PageNav from "../components/PageNav";
import { useMissionControl } from "../hooks/useMissionControl";

export default function AdminManage() {
  const navigate = useNavigate();

  const [deleteRequests, setDeleteRequests] =
    useState([]);

  const { leagues } = useMissionControl();

  useEffect(() => {
    loadManageData();
  }, []);

  const loadManageData = async () => {
    try {
      const deleteSnapshot =
        await getDocs(
          collection(
            db,
            "deleteRequests"
          )
        );

      setDeleteRequests(
        deleteSnapshot.docs.map(
          (doc) => ({
            id: doc.id,
            ...doc.data(),
          })
        )
      );
    } catch (error) {
      console.error(error);
      setDeleteRequests([]);
    }
  };

  const approveDeleteRequest =
    async (request) => {
      try {
        const leagueRef = doc(
          db,
          "leagues",
          request.leagueId
        );

        const leagueSnap =
          await getDoc(leagueRef);

        if (!leagueSnap.exists()) {
          throw new Error(
            "League not found"
          );
        }

        const league =
          leagueSnap.data();

        if (
          league.owner !==
          request.ownerEmail
        ) {
          throw new Error(
            "Owner mismatch"
          );
        }

        if (league.isAdminLeague) {
          throw new Error(
            "Cannot delete admin league"
          );
        }

        const memberCount =
          league.members?.length || 0;

        if (memberCount >= 10) {
          throw new Error(
            "League has too many members"
          );
        }

        const membersSnapshot =
          await getDocs(
            collection(
              db,
              "leagues",
              request.leagueId,
              "members"
            )
          );

        for (const memberDoc of membersSnapshot.docs) {
          await deleteDoc(
            memberDoc.ref
          );
        }

        const announcementsSnapshot =
          await getDocs(
            collection(
              db,
              "leagues",
              request.leagueId,
              "announcements"
            )
          );

        for (const announcementDoc of announcementsSnapshot.docs) {
          await deleteDoc(
            announcementDoc.ref
          );
        }

        const activitySnapshot =
          await getDocs(
            collection(
              db,
              "leagues",
              request.leagueId,
              "activity"
            )
          );

        for (const activityDoc of activitySnapshot.docs) {
          await deleteDoc(
            activityDoc.ref
          );
        }

        const weeklyMVPsSnapshot =
          await getDocs(
            collection(
              db,
              "leagues",
              request.leagueId,
              "weeklyMVPs"
            )
          );

        for (const mvpDoc of weeklyMVPsSnapshot.docs) {
          await deleteDoc(
            mvpDoc.ref
          );
        }

        const recordsSnapshot =
          await getDocs(
            collection(
              db,
              "leagues",
              request.leagueId,
              "records"
            )
          );

        for (const recordDoc of recordsSnapshot.docs) {
          await deleteDoc(
            recordDoc.ref
          );
        }

        const weeklyScoresSnapshot =
          await getDocs(
            query(
              collection(
                db,
                "weeklyScores"
              ),
              where(
                "leagueId",
                "==",
                request.leagueId
              )
            )
          );

        for (const weeklyScoreDoc of weeklyScoresSnapshot.docs) {
          await deleteDoc(
            weeklyScoreDoc.ref
          );
        }

        await deleteDoc(leagueRef);

        await updateDoc(
          doc(
            db,
            "deleteRequests",
            request.id
          ),
          {
            status: "Completed",
            deletedAt:
              serverTimestamp(),
          }
        );

        loadManageData();
      } catch (error) {
        console.error(error);
      }
    };

  const rejectDeleteRequest =
    async (request) => {
      try {
        await updateDoc(
          doc(
            db,
            "deleteRequests",
            request.id
          ),
          {
            status: "Rejected",
          }
        );

        loadManageData();
      } catch (error) {
        console.error(error);
      }
    };

  if (
    auth.currentUser?.email !==
    "kingarnett87@gmail.com"
  ) {
    return (
      <div
        style={{
          textAlign: "center",
          marginTop: "50px",
        }}
      >
        <h1>Access Denied</h1>
      </div>
    );
  }

  const deletedLeagues =
    deleteRequests.filter(
      (request) =>
        request.status === "Completed"
    );

  const pendingDeleteRequests =
    deleteRequests.filter(
      (request) =>
        request.status === "Pending"
    );

  const rejectedDeleteRequests =
    deleteRequests.filter(
      (request) =>
        request.status === "Rejected"
    );

  const renderLeagueCard =
    (league, statusBadge) => (
      <div
        key={league.id}
        style={{
          border: "1px solid #ccc",
          borderRadius: "10px",
          padding: "20px",
          marginBottom: "20px",
        }}
      >
        <h3>
          {league.leagueName}{" "}
          {statusBadge}
        </h3>

        <p>
          <strong>Owner:</strong>{" "}
          {league.owner}
        </p>

        <p>
          <strong>Members:</strong>{" "}
          {league.members?.length || 0}
        </p>

        <p>
          <strong>Code:</strong>{" "}
          {league.leagueCode}
        </p>

        <button
          onClick={() =>
            navigate(
              `/admin/league/${league.id}`
            )
          }
          style={{
            marginTop: "10px",
            padding: "10px 18px",
            cursor: "pointer",
          }}
        >
          👀 View League
        </button>
      </div>
    );

  const renderDeletedLeagueCard =
    (request) => (
      <div
        key={request.id}
        style={{
          border: "1px solid #ccc",
          borderRadius: "10px",
          padding: "20px",
          marginBottom: "20px",
        }}
      >
        <h3>
          {request.leagueName} 🔴 Deleted
        </h3>

        <p>
          <strong>Owner:</strong>{" "}
          {request.ownerEmail}
        </p>

        <p>
          <strong>Status:</strong>{" "}
          {request.status}
        </p>

        {request.reason && (
          <p>
            <strong>Reason:</strong>{" "}
            {request.reason}
          </p>
        )}
      </div>
    );

  return (
    <div
      style={{
        maxWidth: "1200px",
        margin: "40px auto",
      }}
    >
      <PageNav />

      <h1>🛠️ League Management</h1>

      <button
        onClick={() =>
          navigate("/admin-member-sync")
        }
        style={{
          marginBottom: "20px",
          padding: "10px 20px",
          cursor: "pointer",
        }}
      >
        🔧 Member Sync Repair
      </button>

      <hr />

      <h2>🏈 Leagues</h2>

      <h3>Active Leagues ({leagues.length})</h3>

      {leagues.length === 0 && (
        <p>No Active Leagues</p>
      )}

      {leagues.map((league) =>
        renderLeagueCard(
          league,
          "🟢 Active"
        )
      )}

      <h3>Deleted Leagues ({deletedLeagues.length})</h3>

      {deletedLeagues.length === 0 && (
        <p>No Deleted Leagues</p>
      )}

      {deletedLeagues.map(
        renderDeletedLeagueCard
      )}

      <hr />

      <h2>🗑️ League Delete Requests</h2>

      <h3>Pending ({pendingDeleteRequests.length})</h3>

      {pendingDeleteRequests.length === 0 && (
        <p>No Pending Delete Requests</p>
      )}

      {pendingDeleteRequests.map(
        (request) => (
          <div
            key={request.id}
            style={{
              border: "1px solid #ccc",
              borderRadius: "10px",
              padding: "20px",
              marginBottom: "20px",
            }}
          >
            <h3>{request.leagueName}</h3>

            <p>
              <strong>Owner:</strong>{" "}
              {request.ownerEmail}
            </p>

            <p>
              <strong>Status:</strong>{" "}
              {request.status}
            </p>

            <p>
              <strong>Reason:</strong>
            </p>

            <p>{request.reason}</p>

            <button
              onClick={() =>
                approveDeleteRequest(
                  request
                )
              }
            >
              Approve
            </button>

            <button
              onClick={() =>
                rejectDeleteRequest(
                  request
                )
              }
              style={{ marginLeft: "10px" }}
            >
              Reject
            </button>
          </div>
        )
      )}

      <h3>Rejected ({rejectedDeleteRequests.length})</h3>

      {rejectedDeleteRequests.length === 0 && (
        <p>No Rejected Delete Requests</p>
      )}

      {rejectedDeleteRequests.map(
        (request) => (
          <div
            key={request.id}
            style={{
              border: "1px solid #ccc",
              borderRadius: "10px",
              padding: "20px",
              marginBottom: "20px",
            }}
          >
            <h3>{request.leagueName}</h3>

            <p>
              <strong>Owner:</strong>{" "}
              {request.ownerEmail}
            </p>

            <p>
              <strong>Status:</strong>{" "}
              {request.status}
            </p>

            {request.reason && (
              <p>
                <strong>Reason:</strong>{" "}
                {request.reason}
              </p>
            )}
          </div>
        )
      )}
    </div>
  );
}
