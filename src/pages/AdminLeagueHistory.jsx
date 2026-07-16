import {
  useEffect,
  useMemo,
  useState
} from "react";

import {
  useParams,
  Navigate,
  Link,
} from "react-router-dom";

import {
  collection,
  getDocs,
  query,
  where
} from "firebase/firestore";

import { auth, db } from "../firebase";
import {
  sanitizePublicLabel,
} from "../utils/publicDisplay";
import PageNav from "../components/PageNav";
import AdminReadOnlyBanner from "../components/AdminReadOnlyBanner";
import {
  formatBreakdown,
  formatMatchup,
} from "../utils/formatters";
import { isAdminUser } from "../utils/admin";

export default function AdminLeagueHistory() {
  const { leagueId } = useParams();

  const [history, setHistory] =
    useState([]);
  const [memberNames, setMemberNames] =
    useState({});
  const [loading, setLoading] =
    useState(true);

  const isAdmin = isAdminUser(
    auth.currentUser
  );

  useEffect(() => {
    if (isAdmin) {
      loadHistory();
    }
  }, [leagueId, isAdmin]);

  const loadHistory = async () => {
    try {
      const membersSnapshot =
        await getDocs(
          collection(
            db,
            "leagues",
            leagueId,
            "members"
          )
        );

      const names = {};

      membersSnapshot.docs.forEach(
        (memberDoc) => {
          const member =
            memberDoc.data();

          names[memberDoc.id] =
            sanitizePublicLabel(
              member.username ||
                member.email,
              memberDoc.id
            );
        }
      );

      setMemberNames(names);

      const q = query(
        collection(
          db,
          "weeklyScores"
        ),
        where(
          "leagueId",
          "==",
          leagueId
        )
      );

      const snapshot =
        await getDocs(q);

      const data =
        snapshot.docs.map(
          (doc) => ({
            id: doc.id,
            ...doc.data(),
          })
        );

      data.sort(
        (a, b) =>
          Number(a.week) -
            Number(b.week) ||
          (a.team || "")
            .localeCompare(
              b.team || ""
            )
      );

      setHistory(data);
    } catch (error) {
      console.error(error);
    }

    setLoading(false);
  };

  const weekGroups = useMemo(() => {
    const groups = new Map();

    for (const item of history) {
      const weekKey =
        String(item.week);

      if (!groups.has(weekKey)) {
        groups.set(weekKey, []);
      }

      groups.get(weekKey).push(item);
    }

    return Array.from(
      groups.entries()
    ).sort(
      ([weekA], [weekB]) =>
        Number(weekA) -
        Number(weekB)
    );
  }, [history]);

  if (!isAdmin) {
    return (
      <Navigate
        to="/dashboard"
        replace
      />
    );
  }

  if (loading) {
    return (
      <div className="sd-moderation-page">
        <PageNav />
        <AdminReadOnlyBanner />
        <p className="sd-text sd-text--muted">
          Loading league history...
        </p>
      </div>
    );
  }

  return (
    <div className="sd-moderation-page">
      <PageNav />

      <AdminReadOnlyBanner />

      <div className="sd-stadium-panel">
        <h1 className="sd-heading sd-heading--lg">
          📈 League History
        </h1>

        {history.length === 0 && (
          <p className="sd-text sd-text--muted">
            No scored weeks recorded
            for this league yet.
          </p>
        )}

        {weekGroups.map(
          ([week, entries]) => (
            <div
              key={week}
              className="sd-admin-history-week"
            >
              <h3 className="sd-admin-history-week__title">
                Week {week}
              </h3>

              {entries.map((item) => {
                const breakdownLines =
                  formatBreakdown(
                    item.breakdown
                  );

                return (
                  <div
                    key={item.id}
                    className="sd-admin-history-entry"
                  >
                    <p className="sd-text sd-text--sm sd-text--muted">
                      User:{" "}
                      {memberNames[
                        item.userId
                      ] || item.userId}
                    </p>

                    <p className="sd-text sd-text--sm">
                      <strong>
                        {formatMatchup(
                          item
                        )}
                      </strong>
                    </p>

                    <p className="sd-text sd-text--sm">
                      +{item.points} Points
                    </p>

                    {breakdownLines.length >
                      0 && (
                      <ul className="sd-admin-history-entry__breakdown">
                        {breakdownLines.map(
                          (line) => (
                            <li
                              key={
                                line
                              }
                            >
                              {line}
                            </li>
                          )
                        )}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          )
        )}
      </div>

      <div className="sd-admin-league-hub__footer">
        <Link to={`/admin/league/${leagueId}`}>
          ← Back to Admin League Hub
        </Link>
      </div>
    </div>
  );
}
