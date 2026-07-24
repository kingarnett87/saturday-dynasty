import {
  useEffect,
  useState
} from "react";

import {
  collection,
  collectionGroup,
  onSnapshot
} from "firebase/firestore";

import { db } from "../firebase";
import { useSystemMode } from "./useSystemMode";
import {
  isLeagueActive,
} from "../utils/leagueNameUniqueness";
import {
  countNonDemoEmails,
} from "../utils/demoLeaguePopulation";

export function useMissionControl() {
  const system = useSystemMode();

  const [userCount, setUserCount] =
    useState(0);

  const [leagues, setLeagues] =
    useState([]);

  const [memberCount,
    setMemberCount] =
    useState(0);

  const [activityCount,
    setActivityCount] =
    useState(0);

  const [statsLoading,
    setStatsLoading] =
    useState(true);

  useEffect(() => {
    const loaded = {
      users: false,
      leagues: false,
      activities: false,
    };

    const checkLoaded = () => {
      if (
        loaded.users &&
        loaded.leagues &&
        loaded.activities
      ) {
        setStatsLoading(false);
      }
    };

    const unsubUsers =
      onSnapshot(
        collection(
          db,
          "users"
        ),
        (snapshot) => {
          setUserCount(
            snapshot.size
          );
          loaded.users = true;
          checkLoaded();
        },
        (error) => {
          console.error(error);
          loaded.users = true;
          checkLoaded();
        }
      );

    const unsubLeagues =
      onSnapshot(
        collection(
          db,
          "leagues"
        ),
        (snapshot) => {
          const leaguesData =
            snapshot.docs
              .map(
                (leagueDoc) => ({
                  id: leagueDoc.id,
                  ...leagueDoc.data(),
                })
              )
              .filter((league) =>
                isLeagueActive(
                  league
                )
              );

          setLeagues(leaguesData);

          setMemberCount(
            leaguesData.reduce(
              (sum, league) =>
                sum +
                countNonDemoEmails(
                  league.members
                ),
              0
            )
          );

          loaded.leagues = true;
          checkLoaded();
        },
        (error) => {
          console.error(error);
          loaded.leagues = true;
          checkLoaded();
        }
      );

    const unsubActivities =
      onSnapshot(
        collectionGroup(
          db,
          "activity"
        ),
        (snapshot) => {
          setActivityCount(
            snapshot.size
          );
          loaded.activities = true;
          checkLoaded();
        },
        (error) => {
          console.error(error);
          loaded.activities = true;
          checkLoaded();
        }
      );

    return () => {
      unsubUsers();
      unsubLeagues();
      unsubActivities();
    };
  }, []);

  return {
    ...system,
    userCount,
    leagues,
    leagueCount:
      leagues.length,
    memberCount,
    activityCount,
    statsLoading,
  };
}
