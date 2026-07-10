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

import {
  getOwnerPlanFromApplication
} from "../utils/planPermissions";

export default function AdminDashboard() {
  const navigate = useNavigate();

  const [applications, setApplications] =
    useState([]);

  const [deleteRequests, setDeleteRequests] =
    useState([]);

  const [userCount, setUserCount] =
    useState(0);

  const [leagueCount, setLeagueCount] =
    useState(0);

  const [paidLeagueCount, setPaidLeagueCount] =
    useState(0);

  const [freeLeagueCount, setFreeLeagueCount] =
    useState(0);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const applicationSnapshot =
        await getDocs(
          collection(
            db,
            "ownerApplications"
          )
        );

      setApplications(
        applicationSnapshot.docs.map(
          (doc) => ({
            id: doc.id,
            ...doc.data(),
          })
        )
      );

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
      } catch {
        setDeleteRequests([]);
      }

      const usersSnapshot =
        await getDocs(
          collection(db, "users")
        );

      setUserCount(
        usersSnapshot.size
      );

      const leaguesSnapshot =
        await getDocs(
          collection(db, "leagues")
        );

      const leagues =
        leaguesSnapshot.docs.map(
          (doc) => doc.data()
        );

      setLeagueCount(
        leagues.length
      );

      setPaidLeagueCount(
        leagues.filter(
          (league) =>
            league.leagueType ===
            "Paid"
        ).length
      );

      setFreeLeagueCount(
        leagues.filter(
          (league) =>
            league.leagueType !==
            "Paid"
        ).length
      );
    } catch (error) {
      console.error(error);
    }
  };

  const approveApplication =
    async (application) => {
      try {
        await updateDoc(
          doc(
            db,
            "users",
            application.userId
          ),
          {
            isLeagueOwner: true,

            ownerStatus:
              "Approved",

            ownerPlan:
              getOwnerPlanFromApplication(
                application.applicationType
              ),
          }
        );

        await updateDoc(
          doc(
            db,
            "ownerApplications",
            application.id
          ),
          {
            status:
              "Approved",
          }
        );

        loadDashboard();
      } catch (error) {
        console.error(error);
      }
    };

  const rejectApplication =
    async (application) => {
      try {
        await updateDoc(
          doc(
            db,
            "ownerApplications",
            application.id
          ),
          {
            status:
              "Rejected",
          }
        );

        loadDashboard();
      } catch (error) {
        console.error(error);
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

        loadDashboard();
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
            status:
              "Rejected",
          }
        );

        loadDashboard();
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
        <h1>
          Access Denied
        </h1>
      </div>
    );
  }

  const pendingApplications =
    applications.filter(
      (app) =>
        app.status ===
        "Pending"
    ).length;

  return (
    <div
      style={{
        maxWidth: "1200px",
        margin: "40px auto",
      }}
    >
      <PageNav />

      <h1>
        👑 Saturday Dynasty
        Admin Dashboard
      </h1>

      <hr />

      <h2>
        📊 Platform Statistics
      </h2>

      <p>
        Total Users:
        {" "}
        {userCount}
      </p>

      <p>
        Total Leagues:
        {" "}
        {leagueCount}
      </p>

      <p>
        Free Leagues:
        {" "}
        {freeLeagueCount}
      </p>

      <p>
        Paid Leagues:
        {" "}
        {paidLeagueCount}
      </p>

      <p>
        Pending Applications:
        {" "}
        {pendingApplications}
      </p>

      <button
        onClick={() =>
          navigate(
            "/admin-member-sync"
          )
        }
        style={{
          marginTop: "10px",
          padding: "10px 20px",
          cursor: "pointer",
        }}
      >
        🔧 Member Sync Repair
      </button>

      <hr />

      <h2>
        👑 Owner Applications
      </h2>

      {applications.length ===
        0 && (
        <p>
          No Applications Found
        </p>
      )}

      {applications.map(
        (app) => (
          <div
            key={app.id}
            style={{
              border:
                "1px solid #ccc",
              borderRadius:
                "10px",
              padding:
                "20px",
              marginBottom:
                "20px",
            }}
          >
            <h3>
              {app.email}
            </h3>

            <p>
              <strong>
                Plan:
              </strong>{" "}
              {
                app.applicationType
              }
            </p>

            <p>
              <strong>
                Status:
              </strong>{" "}
              {app.status}
            </p>

            <p>
              <strong>
                Reason:
              </strong>
            </p>

            <p>
              {app.reason}
            </p>

            {app.status ===
              "Pending" && (
              <>
                <button
                  onClick={() =>
                    approveApplication(
                      app
                    )
                  }
                >
                  Approve
                </button>

                <button
                  onClick={() =>
                    rejectApplication(
                      app
                    )
                  }
                  style={{
                    marginLeft:
                      "10px",
                  }}
                >
                  Reject
                </button>
              </>
            )}
          </div>
        )
      )}

      <hr />

      <h2>
        🗑️ League Delete Requests
      </h2>

      {deleteRequests.length ===
        0 && (
        <p>
          No Delete Requests
        </p>
      )}

      {deleteRequests.map(
        (request) => (
          <div
            key={request.id}
            style={{
              border:
                "1px solid #ccc",
              borderRadius:
                "10px",
              padding:
                "20px",
              marginBottom:
                "20px",
            }}
          >
            <h3>
              {
                request.leagueName
              }
            </h3>

            <p>
              <strong>
                Owner:
              </strong>{" "}
              {
                request.ownerEmail
              }
            </p>

            <p>
              <strong>
                Status:
              </strong>{" "}
              {
                request.status
              }
            </p>

            <p>
              <strong>
                Reason:
              </strong>
            </p>

            <p>
              {
                request.reason
              }
            </p>

            {request.status ===
              "Pending" && (
              <>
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
                  style={{
                    marginLeft:
                      "10px",
                  }}
                >
                  Reject
                </button>
              </>
            )}
          </div>
        )
      )}
    </div>
  );
}