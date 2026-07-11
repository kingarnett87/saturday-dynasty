import { useEffect, useState } from "react";
import { signOut } from "firebase/auth";
import {
  collection,
  getDocs,
  doc,
  getDoc,
  query,
  orderBy,
  limit,
} from "firebase/firestore";

import { auth, db } from "../firebase";
import { useNavigate } from "react-router-dom";

import SeasonCountdown from "../components/SeasonCountdown";
import RosterLockStatus from "../components/RosterLockStatus";
import BigChallengeBadge from "../components/BigChallengeBadge";
import WeeklyMVPCard from "../components/WeeklyMVPCard";
import { useSystemMode } from "../hooks/useSystemMode";
import { isSeasonLongLeague } from "../utils/leagueTypes";

import {
  canCreateLeague
} from "../utils/planPermissions";

function formatPlacement(rank) {
  if (!rank || rank < 1) {
    return "Unranked";
  }

  const mod100 = rank % 100;
  const mod10 = rank % 10;

  let suffix = "th";

  if (mod100 < 11 || mod100 > 13) {
    if (mod10 === 1) {
      suffix = "st";
    } else if (mod10 === 2) {
      suffix = "nd";
    } else if (mod10 === 3) {
      suffix = "rd";
    }
  }

  return `${rank}${suffix} Place`;
}

const leagueCardStyle = {
  border: "1px solid #ccc",
  borderRadius: "12px",
  padding: "20px",
  margin: "20px auto",
  maxWidth: "600px",
};

function hasConferencePicks(league) {
  return (
    league.secTeam ||
    league.bigTenTeam ||
    league.accTeam ||
    league.big12Team ||
    league.g5Team
  );
}

function hasArmyNavyPrediction(league) {
  return (
    league.armyScore != null &&
    league.navyScore != null
  );
}

export default function Dashboard() {
  const navigate = useNavigate();

  const [leagueSummaries,
    setLeagueSummaries] =
    useState([]);

  const [leagueMVPs,
    setLeagueMVPs] =
    useState({});

  const [loading, setLoading] =
    useState(true);

  const [userData, setUserData] =
    useState(null);

  useEffect(() => {
    loadUser();
    loadLeagues();
  }, []);

  const loadUser = async () => {
    try {
      const userDoc = await getDoc(
        doc(
          db,
          "users",
          auth.currentUser.uid
        )
      );

      if (userDoc.exists()) {
        setUserData(
          userDoc.data()
        );
      }
    } catch (error) {
      console.error(error);
    }
  };

  const loadLeagues = async () => {
    try {
      const snapshot = await getDocs(
        collection(db, "leagues")
      );

      const currentEmail =
        auth.currentUser?.email;

      const userLeagues =
        snapshot.docs
          .map((doc) => ({
            id: doc.id,
            ...doc.data(),
          }))
          .filter((league) =>
            league.members?.includes(
              currentEmail
            )
          );

      const summaries =
        await Promise.all(
          userLeagues.map(
            async (league) => {
              const membersSnapshot =
                await getDocs(
                  collection(
                    db,
                    "leagues",
                    league.id,
                    "members"
                  )
                );

              const memberDoc =
                await getDoc(
                  doc(
                    db,
                    "leagues",
                    league.id,
                    "members",
                    auth.currentUser.uid
                  )
                );

              const memberData =
                memberDoc.exists()
                  ? memberDoc.data()
                  : {};

              const members =
                membersSnapshot.docs.map(
                  (memberDoc) => ({
                    id: memberDoc.id,
                    totalPoints:
                      memberDoc.data()
                        .totalPoints ||
                      0,
                  })
                );

              members.sort(
                (a, b) =>
                  b.totalPoints -
                  a.totalPoints
              );

              const rankIndex =
                members.findIndex(
                  (member) =>
                    member.id ===
                    auth.currentUser
                      .uid
                );

              const placement =
                rankIndex >= 0
                  ? rankIndex + 1
                  : 999;

              return {
                id: league.id,
                leagueName:
                  league.leagueName,
                leagueType:
                  league.leagueType ||
                  "standard",
                placement,
                secTeam:
                  memberData.secTeam ||
                  null,
                bigTenTeam:
                  memberData.bigTenTeam ||
                  null,
                accTeam:
                  memberData.accTeam ||
                  null,
                big12Team:
                  memberData.big12Team ||
                  null,
                g5Team:
                  memberData.g5Team ||
                  null,
                armyScore:
                  memberData.armyScore ??
                  null,
                navyScore:
                  memberData.navyScore ??
                  null,
              };
            }
          )
        );

      summaries.sort(
        (a, b) =>
          a.placement -
          b.placement
      );

      const mvpMap = {};

      await Promise.all(
        summaries.map(
          async (league) => {
            try {
              const mvpQuery =
                query(
                  collection(
                    db,
                    "leagues",
                    league.id,
                    "weeklyMVPs"
                  ),
                  orderBy(
                    "week",
                    "desc"
                  ),
                  limit(1)
                );

              const mvpSnapshot =
                await getDocs(
                  mvpQuery
                );

              if (
                mvpSnapshot.empty
              ) {
                return;
              }

              const mvpData =
                mvpSnapshot.docs[0].data();

              if (
                mvpData.memberId ===
                auth.currentUser.uid
              ) {
                mvpMap[
                  league.id
                ] = mvpData;
              }
            } catch (error) {
              console.error(error);
            }
          }
        )
      );

      setLeagueMVPs(mvpMap);

      setLeagueSummaries(
        summaries
      );
    } catch (error) {
      console.error(error);
    }

    setLoading(false);
  };

  const logout = async () => {
    try {
      await signOut(auth);

      navigate("/", { replace: true });
    } catch (error) {
      console.error(error);
    }
  };

  const isAdmin =
    auth.currentUser?.email ===
    "kingarnett87@gmail.com";

  const user = {
    ...userData,
    email:
      auth.currentUser?.email,
  };

  const canCreate =
    canCreateLeague(user);

  const isLeagueOwner =
    userData?.isLeagueOwner ||
    userData?.ownerStatus ===
      "Approved" ||
    false;

  const isApprovedOwner =
    userData?.ownerStatus ===
      "Approved" &&
    userData?.isLeagueOwner ===
      true;

  const ownerPlan =
    userData?.ownerPlan || "None";

  const {
    isBetaMode,
    currentWeek,
  } = useSystemMode();

  return (
    <div
      style={{
        maxWidth: "1100px",
        margin: "40px auto",
        textAlign: "center",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent:
            "space-between",
          alignItems: "center",
          marginBottom: "30px",
        }}
      >
        <h1>
          🏈 Saturday Dynasty
        </h1>

        <button
          onClick={logout}
          style={{
            padding:
              "10px 20px",
            cursor: "pointer",
          }}
        >
          Logout
        </button>
      </div>

      <p>
        Logged in as:
        <br />
        <strong>
          {
            auth.currentUser
              ?.email
          }
        </strong>
      </p>

      <SeasonCountdown />

      <RosterLockStatus />

      {isBetaMode && (
        <div
          style={{
            background: "#fff8e1",
            border:
              "1px solid #f0c040",
            borderRadius: "10px",
            padding: "12px",
            marginBottom: "20px",
          }}
        >
          <strong>
            Beta Mode
          </strong>
          {" · "}
          Current Week:{" "}
          {currentWeek || 1}
        </div>
      )}

      <div
        style={{
          background: "#f5f5f5",
          padding: "15px",
          borderRadius: "10px",
          marginBottom: "20px",
        }}
      >
        <h3>
          🏆 2026 Season Information
        </h3>

        <p>
          Season Opens:
          <strong>
            {" "}
            August 29, 2026
          </strong>
        </p>

        <p>
          Select 5 Teams:
          SEC • Big Ten • ACC •
          Big 12 • Group of 5
        </p>

        <p>
          Army vs Navy Score
          Prediction serves as
          the season tiebreaker.
        </p>
      </div>

      {isLeagueOwner &&
        !isAdmin && (
        <p>
          👑 Approved League
          Owner
        </p>
      )}

      <br />

      <div
        style={{
          display: "flex",
          justifyContent:
            "center",
          gap: "15px",
          flexWrap: "wrap",
        }}
      >
        {!isApprovedOwner &&
          !isAdmin && (
            <button
              onClick={() =>
                navigate(
                  "/owner-application"
                )
              }
              style={{
                padding:
                  "12px 24px",
              }}
            >
              👑 Apply To Become
              League Owner
            </button>
          )}

        {isApprovedOwner &&
          !isAdmin && (
            <div
              style={{
                border:
                  "1px solid #ccc",
                borderRadius:
                  "12px",
                padding:
                  "20px",
                minWidth:
                  "260px",
              }}
            >
              <h3
                style={{
                  margin:
                    "0 0 10px",
                }}
              >
                Manage Owner Plan
              </h3>

              <p
                style={{
                  margin:
                    "0 0 15px",
                }}
              >
                Current Plan:{" "}
                {ownerPlan}
              </p>

              <button
                onClick={() =>
                  navigate(
                    "/owner-upgrade"
                  )
                }
                style={{
                  padding:
                    "12px 24px",
                }}
              >
                Upgrade Plan
              </button>
            </div>
          )}

        {canCreate &&
          !isAdmin && (
          <button
            onClick={() =>
              navigate(
                "/create-league"
              )
            }
            style={{
              padding:
                "12px 24px",
            }}
          >
            ➕ Create League
          </button>
        )}

        {!isAdmin && (
          <button
            onClick={() =>
              navigate(
                "/join-league"
              )
            }
            style={{
              padding:
                "12px 24px",
            }}
          >
            🤝 Join League
          </button>
        )}

        {!isAdmin && (
          <button
            onClick={() =>
              navigate(
                "/history"
              )
            }
            style={{
              padding:
                "12px 24px",
            }}
          >
            📈 My History
          </button>
        )}

        {!isAdmin && (
          <button
            onClick={() =>
              navigate(
                "/feedback"
              )
            }
            style={{
              padding:
                "12px 24px",
            }}
          >
            💬 Submit Feedback
          </button>
        )}

        {isAdmin && (
          <button
            onClick={() =>
              navigate(
                "/admin/feedback"
              )
            }
            style={{
              padding:
                "12px 24px",
            }}
          >
            📋 Feedback Queue
          </button>
        )}

        {isAdmin && (
          <>
            <button
              onClick={() =>
                navigate(
                  "/admin-scoring"
                )
              }
              style={{
                padding:
                  "12px 24px",
              }}
            >
              📊 Admin Scoring
            </button>

            <button
              onClick={() =>
                navigate(
                  "/admin-dashboard"
                )
              }
              style={{
                padding:
                  "12px 24px",
              }}
            >
              👑 Admin Dashboard
            </button>
          </>
        )}
      </div>

      <hr
        style={{
          margin: "30px 0",
        }}
      />

      <h2>
        Current Picks
      </h2>

      {loading && (
        <p>
          Loading picks...
        </p>
      )}

      {!loading &&
        leagueSummaries.length ===
          0 && (
          <p>
            Join a league to see
            your picks here.
          </p>
        )}

      {!loading &&
        leagueSummaries.map(
          (league) => {
            const hasPicks =
              hasConferencePicks(
                league
              );
            const hasTiebreaker =
              hasArmyNavyPrediction(
                league
              );

            return (
              <div
                key={`picks-${league.id}`}
                style={{
                  ...leagueCardStyle,
                  textAlign: "left",
                }}
              >
                <h3
                  style={{
                    marginTop: 0,
                  }}
                >
                  {
                    league.leagueName
                  }
                </h3>

                {isSeasonLongLeague(
                  league
                ) && (
                  <BigChallengeBadge />
                )}

                {!hasPicks &&
                !hasTiebreaker ? (
                  <p
                    style={{
                      margin: 0,
                    }}
                  >
                    No selections
                    made
                  </p>
                ) : (
                  <>
                    <p
                      style={{
                        margin:
                          "0 0 6px",
                      }}
                    >
                      <strong>
                        SEC:
                      </strong>{" "}
                      {league.secTeam ||
                        "—"}
                    </p>
                    <p
                      style={{
                        margin:
                          "0 0 6px",
                      }}
                    >
                      <strong>
                        Big Ten:
                      </strong>{" "}
                      {league.bigTenTeam ||
                        "—"}
                    </p>
                    <p
                      style={{
                        margin:
                          "0 0 6px",
                      }}
                    >
                      <strong>
                        ACC:
                      </strong>{" "}
                      {league.accTeam ||
                        "—"}
                    </p>
                    <p
                      style={{
                        margin:
                          "0 0 6px",
                      }}
                    >
                      <strong>
                        Big 12:
                      </strong>{" "}
                      {league.big12Team ||
                        "—"}
                    </p>
                    <p
                      style={{
                        margin:
                          "0 0 6px",
                      }}
                    >
                      <strong>
                        G5:
                      </strong>{" "}
                      {league.g5Team ||
                        "—"}
                    </p>
                    {hasTiebreaker && (
                      <p
                        style={{
                          margin: 0,
                        }}
                      >
                        Army{" "}
                        {
                          league.armyScore
                        }{" "}
                        - Navy{" "}
                        {
                          league.navyScore
                        }
                      </p>
                    )}
                  </>
                )}
              </div>
            );
          }
        )}

      <hr
        style={{
          margin: "30px 0",
        }}
      />

      <h2>
        My Leagues
      </h2>

      <p>
        Total Leagues:{" "}
        {leagueSummaries.length}
      </p>

      {loading && (
        <p>
          Loading Leagues...
        </p>
      )}

      {!loading &&
        leagueSummaries.length ===
          0 && (
          <div>
            <p>
              You have not joined
              any leagues yet.
            </p>

            <p>
              Join a league with a
              league code.
            </p>
          </div>
        )}

      {leagueSummaries.map(
        (league) => (
          <div
            key={league.id}
            style={leagueCardStyle}
          >
            <h3
              onClick={() =>
                navigate(
                  `/league/${league.id}`
                )
              }
              style={{
                margin: "0 0 8px",
                cursor:
                  "pointer",
              }}
            >
              {
                league.leagueName
              }
            </h3>

            {isSeasonLongLeague(
              league
            ) && (
              <BigChallengeBadge />
            )}

            {leagueMVPs[
              league.id
            ] && (
              <WeeklyMVPCard
                week={
                  leagueMVPs[
                    league.id
                  ].week
                }
                username="You"
                points={
                  leagueMVPs[
                    league.id
                  ].points
                }
                highlight
              />
            )}

            <p
              style={{
                margin: 0,
              }}
            >
              {formatPlacement(
                league.placement
              )}
            </p>
          </div>
        )
      )}
    </div>
  );
}