import {
  useEffect,
  useState
} from "react";
import { motion } from "framer-motion";
import { useParams, Navigate, useSearchParams, useLocation, useNavigate } from "react-router-dom";
import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp
} from "firebase/firestore";

import { auth, db } from "../firebase";
import { useAuth } from "../context/AuthContext";

import AppLoading from "../components/common/AppLoading";
import { Button, Card, SectionHeader } from "../components/ui";
import RosterLockStatus from "../components/RosterLockStatus";
import { useSystemMode } from "../hooks/useSystemMode";

import {
  isRosterEditable,
  getRosterWindowLabel,
  isLiveWeek1,
  getAutoScoreScheduleLabel,
  shouldApplyPerUserPickLocks,
} from "../utils/rosterWindows";
import {
  ARMY_NAVY_DEADLINE_LABEL,
  buildConferenceLockFields,
  ensurePickLocksOnMember,
  getAllSelectionsFinalMessage,
  getArmyNavyEditableMessage,
  getConferencePicksLockMessage,
  isArmyNavyPicksLocked,
  isConferencePicksLocked,
  lockMemberConferencePicks,
} from "../utils/pickLocks";
import { isAdminUser } from "../utils/admin";
import {
  addLeagueActivity,
  getUsernameForUser,
} from "../utils/leagueActivity";
import {
  isSeasonLongLeague,
  hasCompleteTeamPicks,
} from "../utils/leagueTypes";
import {
  isWeeklyPickLeague,
} from "../utils/memberJoinScoring";
import {
  getWeeklyPickLockMessage,
} from "../utils/weeklyPickLock";
import {
  getWaitingForEligibilityMessage,
  isMemberWaitingForEligibility,
  validatePickSubmission,
} from "../utils/pickSubmissionValidation";
import {
  isFlagshipLeague,
  confirmOfficialLeaguePicks,
  rememberOfficialLeagueId,
  syncFlagshipLeagueSetting,
} from "../utils/flagshipLeague";
import { savePendingChampionshipSubmission } from "../utils/championshipPrizesPending";
import { isOfficialLeague } from "../utils/officialLeague";
import { hasConfirmedOfficialPicks } from "../utils/officialLeagueGatekeeper";
import OfficialPickConfirmationModal from "../components/OfficialPickConfirmationModal";
import OfficialLeagueBadge from "../components/OfficialLeagueBadge";
import {
  isLeagueSuspended,
} from "../utils/leagueModeration";
import {
  getUserFacingError,
} from "../utils/userFacingError";

import {
  SEC,
  BIGTEN,
  ACC,
  BIG12,
  G5
} from "../data/teams";

function ConferenceSelect({
  label,
  abbr,
  value,
  onChange,
  options,
  placeholder,
  disabled,
  index = 0,
}) {
  const selected = Boolean(value);

  return (
    <motion.div
      className={`sd-matchup-card sd-matchup-card--premium ${
        selected ? "sd-matchup-card--selected" : ""
      }`}
      initial={{ opacity: 0, x: -16 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.06 }}
      whileHover={{ y: -2 }}
    >
      <div className="sd-matchup-card__badge">
        {abbr}
      </div>
      <div className="sd-matchup-card__label">
        {label}
      </div>
      <div className="sd-field" style={{ marginBottom: 0 }}>
        <select
          className="sd-select"
          value={value}
          disabled={disabled}
          onChange={onChange}
        >
          <option value="">
            {placeholder}
          </option>
          {options.map((team) => (
            <option key={team} value={team}>
              {team}
            </option>
          ))}
        </select>
      </div>
      {selected && (
        <p className="sd-matchup-card__team-name">
          {value}
        </p>
      )}
    </motion.div>
  );
}

export default function TeamSelection() {
  const { leagueId } = useParams();
  const [searchParams] =
    useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { userDoc } = useAuth();
  const isAdminView =
    searchParams.get(
      "adminView"
    ) === "1";

  const [secTeam, setSecTeam] =
    useState("");

  const [bigTenTeam, setBigTenTeam] =
    useState("");

  const [accTeam, setAccTeam] =
    useState("");

  const [big12Team, setBig12Team] =
    useState("");

  const [g5Team, setG5Team] =
    useState("");

  const [armyScore, setArmyScore] =
    useState("");

  const [navyScore, setNavyScore] =
    useState("");

  const [message, setMessage] =
    useState("");

  const [loading, setLoading] =
    useState(true);

  const [redirectTo, setRedirectTo] =
    useState(null);

  const [league, setLeague] =
    useState(null);

  const [memberData, setMemberData] =
    useState(null);

  const [
    showPickConfirmation,
    setShowPickConfirmation,
  ] = useState(false);

  const [
    confirmingPicks,
    setConfirmingPicks,
  ] = useState(false);

  const {
    mode,
    isBetaMode,
    currentWeek,
    armyNavyLocked:
      armyNavyLockedSetting,
    rosterPickOverride:
      rosterPickOverrideSetting,
    loading: settingsLoading,
  } = useSystemMode();

  useEffect(() => {
    checkAccess();
  }, [leagueId]);

  const checkAccess = async () => {
    try {
      const leagueSnap = await getDoc(
        doc(
          db,
          "leagues",
          leagueId
        )
      );

      if (leagueSnap.exists()) {
        const leagueData = {
          id: leagueSnap.id,
          ...leagueSnap.data(),
        };

        setLeague(leagueData);

        if (
          isFlagshipLeague(
            leagueData
          ) ||
          isOfficialLeague(
            leagueData
          )
        ) {
          rememberOfficialLeagueId(
            leagueId
          );

          syncFlagshipLeagueSetting(
            leagueId,
            leagueData.leagueName
          ).catch((error) => {
            console.warn(
              "[ONBOARDING] flagship settings sync failed",
              error
            );
          });
        }

        const isAdmin =
          isAdminUser(
            auth.currentUser
          );
        const isMember =
          leagueData.members?.includes(
            auth.currentUser?.email
          );

        if (
          isAdmin &&
          !isMember &&
          !isAdminView
        ) {
          setRedirectTo(
            `/admin/league/${leagueId}`
          );
          setLoading(false);
          return;
        }
      }

      await loadMemberData(leagueData);
    } catch (error) {
      console.error(error);
      setLoading(false);
    }
  };

  const loadMemberData = async (
    leagueData = league
  ) => {
    try {
      const memberDoc = await getDoc(
        doc(
          db,
          "leagues",
          leagueId,
          "members",
          auth.currentUser.uid
        )
      );

      if (memberDoc.exists()) {
        let data =
          memberDoc.data();

        if (
          leagueData &&
          isFlagshipLeague(
            leagueData
          )
        ) {
          data =
            await ensurePickLocksOnMember(
              {
                leagueId,
                uid: auth.currentUser.uid,
                memberData: data,
                mode,
                rosterPickOverride:
                  rosterPickOverrideSetting,
                currentWeek,
                systemArmyNavyLocked:
                  armyNavyLockedSetting,
              }
            );
        }

        setMemberData(data);

        setSecTeam(
          data.secTeam || ""
        );
        setBigTenTeam(
          data.bigTenTeam || ""
        );
        setAccTeam(
          data.accTeam || ""
        );
        setBig12Team(
          data.big12Team || ""
        );
        setG5Team(
          data.g5Team || ""
        );

        if (
          data.armyScore != null
        ) {
          setArmyScore(
            String(
              data.armyScore
            )
          );
        }

        if (
          data.navyScore != null
        ) {
          setNavyScore(
            String(
              data.navyScore
            )
          );
        }
      }
    } catch (error) {
      console.error(error);
      setMessage(
        getUserFacingError(
          error,
          "Unable to load your team selections."
        )
      );
    }

    setLoading(false);
  };

  const performSave = async () => {
    const now = new Date();
    const pickLockOptions = {
      mode,
      rosterPickOverride:
        rosterPickOverrideSetting,
      now,
      currentWeek,
      isFlagship:
        isFlagshipLeague(league),
      systemArmyNavyLocked:
        armyNavyLockedSetting,
    };

    const conferenceLocked =
      isConferencePicksLocked(
        memberData,
        pickLockOptions
      );
    const armyNavyLocked =
      isArmyNavyPicksLocked(
        memberData,
        pickLockOptions
      );

    try {
      const isFlagship =
        isFlagshipLeague(league);
      const isAdmin =
        isAdminUser(
          auth.currentUser
        );
      const picksComplete =
        hasCompleteTeamPicks({
          secTeam,
          bigTenTeam,
          accTeam,
          big12Team,
          g5Team,
        });

      const perUserPickLocksApply =
        shouldApplyPerUserPickLocks(
          mode,
          rosterPickOverrideSetting,
          now,
          currentWeek
        );

      const shouldLockConference =
        isFlagship &&
        picksComplete &&
        !isAdmin &&
        (perUserPickLocksApply ||
          conferenceLocked);

      const payload = {
        email:
          auth.currentUser.email,
      };

      if (!conferenceLocked) {
        payload.secTeam = secTeam;
        payload.bigTenTeam = bigTenTeam;
        payload.accTeam = accTeam;
        payload.big12Team = big12Team;
        payload.g5Team = g5Team;
      }

      if (
        isFlagship &&
        !conferenceLocked &&
        !perUserPickLocksApply
      ) {
        payload.teamsLocked = false;
        payload.canEditTeams = true;
      }

      if (shouldLockConference) {
        Object.assign(
          payload,
          buildConferenceLockFields()
        );
      }

      if (!armyNavyLocked) {
        payload.armyScore =
          Number(armyScore);
        payload.navyScore =
          Number(navyScore);
        payload.predictionTimestamp =
          serverTimestamp();
      }

      await setDoc(
        doc(
          db,
          "leagues",
          leagueId,
          "members",
          auth.currentUser.uid
        ),
        payload,
        { merge: true }
      );

      setMemberData((current) => ({
        ...current,
        ...payload,
      }));

      const username =
        await getUsernameForUser(
          auth.currentUser.uid,
          auth.currentUser.email
        );

      const lockAfterSave =
        shouldLockConference;

      if (!conferenceLocked) {
        await addLeagueActivity(
          leagueId,
          "pick_update",
          username,
          lockAfterSave
            ? "Locked full season team selections"
            : isFlagship
              ? "Updated full season team selections"
              : "Updated team selections"
        );
      }

      if (!armyNavyLocked) {
        await addLeagueActivity(
          leagueId,
          "army_navy_updated",
          username,
          "Updated Army/Navy prediction"
        );
      }

      if (
        getAllSelectionsFinalMessage(
          {
            ...memberData,
            ...payload,
          },
          pickLockOptions
        )
      ) {
        setMessage(
          "🔒 All Full Season selections are final."
        );
      } else if (lockAfterSave) {
        setMessage(
          "✅ Full Season Picks Saved and Locked!"
        );
      } else if (
        conferenceLocked &&
        !armyNavyLocked
      ) {
        setMessage(
          "✅ Army–Navy tiebreaker saved."
        );
      } else if (isFlagship) {
        setMessage(
          "✅ Full Season Picks Saved!"
        );
      } else {
        setMessage(
          "✅ Teams Saved Successfully!"
        );
      }

      if (lockAfterSave) {
        await lockMemberConferencePicks(
          {
            leagueId,
            uid: auth.currentUser.uid,
          }
        );

        const confirmed =
          await confirmOfficialLeaguePicks(
            auth.currentUser.uid,
            leagueId,
            { mode }
          );

        if (!confirmed) {
          setMessage(
            "Picks saved, but profile confirmation failed. Refresh and try again."
          );
          return;
        }

        navigate("/dashboard", {
          replace: true,
        });
      }
    } catch (error) {
      console.error(error);
      setMessage(
        getUserFacingError(
          error,
          "Unable to load your team selections."
        )
      );
    }
  };

  const saveTeams = async () => {
    if (isAdminView) {
      setMessage(
        "Admin observer mode is read-only. Picks cannot be submitted."
      );
      return;
    }

    const isAdmin =
      isAdminUser(
        auth.currentUser
      );

    if (
      isLeagueSuspended(league) &&
      !isAdmin
    ) {
      setMessage(
        "This league is suspended. Picks cannot be edited."
      );
      return;
    }

    const isSeasonLong =
      isSeasonLongLeague(league);

    const isFlagship =
      isFlagshipLeague(league);

    const now = new Date();
    const pickLockOptions = {
      mode,
      rosterPickOverride:
        rosterPickOverrideSetting,
      now,
      currentWeek,
      isFlagship,
      systemArmyNavyLocked:
        armyNavyLockedSetting,
    };

    const conferenceLocked =
      isConferencePicksLocked(
        memberData,
        pickLockOptions
      );
    const armyNavyLocked =
      isArmyNavyPicksLocked(
        memberData,
        pickLockOptions
      );

    if (
      conferenceLocked &&
      armyNavyLocked
    ) {
      setMessage(
        "🔒 All Full Season selections are final."
      );
      return;
    }

    const perUserPickLocksApply =
      shouldApplyPerUserPickLocks(
        mode,
        rosterPickOverrideSetting,
        now,
        currentWeek
      );

    const flagshipLocked =
      !isBetaMode &&
      conferenceLocked;

    if (
      flagshipLocked &&
      armyNavyLocked
    ) {
      return;
    }

    const seasonLongPicksLocked =
      perUserPickLocksApply &&
      !isFlagship &&
      isSeasonLong &&
      hasCompleteTeamPicks({
        secTeam,
        bigTenTeam,
        accTeam,
        big12Team,
        g5Team,
      });

    if (seasonLongPicksLocked) {
      return;
    }

    const submissionValidation =
      validatePickSubmission({
        league,
        memberData,
        currentWeek,
        mode,
        rosterPickOverride:
          rosterPickOverrideSetting,
        now,
        isAdmin,
        conferenceLocked,
        armyNavyLocked,
        changingConferencePicks:
          !conferenceLocked,
        changingArmyNavy:
          !armyNavyLocked,
      });

    if (!submissionValidation.allowed) {
      setMessage(
        submissionValidation.message
      );
      return;
    }

    const rosterOpen =
      isRosterEditable(
        mode,
        now,
        currentWeek,
        rosterPickOverrideSetting
      );

    if (
      !conferenceLocked &&
      !rosterOpen &&
      isWeeklyPickLeague(league)
    ) {
      setMessage(
        getWeeklyPickLockMessage({
          mode,
          currentWeek,
          rosterPickOverride:
            rosterPickOverrideSetting,
          now,
          isLocked: true,
        })
      );
      return;
    }

    if (
      !conferenceLocked &&
      !rosterOpen
    ) {
      setMessage(
        "Team changes are locked outside the weekly window."
      );
      return;
    }

    if (
      !conferenceLocked &&
      (!secTeam ||
        !bigTenTeam ||
        !accTeam ||
        !big12Team ||
        !g5Team)
    ) {
      setMessage(
        "Please select all 5 teams."
      );
      return;
    }

    if (
      !armyNavyLocked &&
      (armyScore === "" ||
        navyScore === "")
    ) {
      setMessage(
        "Please enter Army and Navy scores."
      );
      return;
    }

    if (!isFlagship) {
      const confirmSave =
        window.confirm(
          armyNavyLocked
            ? "Save your weekly team changes?"
            : "Are you sure you want to save your selections?"
        );

      if (!confirmSave) {
        return;
      }
    }

    if (
      isFlagship &&
      !isAdmin &&
      !hasConfirmedOfficialPicks(
        userDoc
      )
    ) {
      setShowPickConfirmation(true);
      return;
    }

    await performSave();
  };

  const now = new Date();
  const isFlagship =
    isFlagshipLeague(league);
  const pickLockOptions = {
    mode,
    rosterPickOverride:
      rosterPickOverrideSetting,
    now,
    currentWeek,
    isFlagship,
    systemArmyNavyLocked:
      armyNavyLockedSetting,
  };

  const rosterOpen =
    isRosterEditable(
      mode,
      now,
      currentWeek,
      rosterPickOverrideSetting
    );
  const rosterWindowText =
    getRosterWindowLabel({
      mode,
      currentWeek,
      rosterPickOverride:
        rosterPickOverrideSetting,
    });
  const autoScoreText =
    getAutoScoreScheduleLabel(
      mode,
      currentWeek
    );

  const conferenceLocked =
    isConferencePicksLocked(
      memberData,
      pickLockOptions
    );
  const armyNavyLocked =
    isArmyNavyPicksLocked(
      memberData,
      pickLockOptions
    );

  const conferenceLockMessage =
    getConferencePicksLockMessage(
      memberData,
      pickLockOptions
    );
  const armyNavyEditableMessage =
    getArmyNavyEditableMessage(
      memberData,
      pickLockOptions
    );
  const allSelectionsFinalMessage =
    getAllSelectionsFinalMessage(
      memberData,
      pickLockOptions
    );

  const isAdmin =
    isAdminUser(auth.currentUser);
  const isSeasonLong =
    isSeasonLongLeague(league);

  const perUserPickLocksApply =
    shouldApplyPerUserPickLocks(
      mode,
      rosterPickOverrideSetting,
      now,
      currentWeek
    );

  const seasonLongPicksLocked =
    perUserPickLocksApply &&
    !isFlagship &&
    isSeasonLong &&
    hasCompleteTeamPicks({
      secTeam,
      bigTenTeam,
      accTeam,
      big12Team,
      g5Team,
    });

  const leagueSuspended =
    isLeagueSuspended(league) &&
    !isAdmin;

  const isWeeklyPick =
    isWeeklyPickLeague(league);
  const waitingForEligibility =
    isMemberWaitingForEligibility({
      memberData,
      currentWeek,
      league,
    });
  const waitingForEligibilityMessage =
    getWaitingForEligibilityMessage({
      memberData,
      currentWeek,
      league,
    });
  const weeklyPickLockMessage =
    isWeeklyPick &&
    !rosterOpen &&
    !waitingForEligibility
      ? getWeeklyPickLockMessage({
          mode,
          currentWeek,
          rosterPickOverride:
            rosterPickOverrideSetting,
          now,
          isLocked: true,
        })
      : null;

  const teamsEditable =
    !isAdminView &&
    !waitingForEligibility &&
    rosterOpen &&
    !leagueSuspended &&
    !conferenceLocked &&
    (isBetaMode ||
      !seasonLongPicksLocked);
  const tiebreakerEditable =
    !isAdminView &&
    !waitingForEligibility &&
    !armyNavyLocked &&
    !leagueSuspended &&
    (isFlagship
      ? true
      : rosterOpen);

  const showSaveButton =
    teamsEditable ||
    tiebreakerEditable;

  if (redirectTo) {
    return (
      <Navigate
        to={redirectTo}
        replace
      />
    );
  }

  if (loading || settingsLoading) {
    return (
      <AppLoading message="Loading picks..." />
    );
  }

  return (
    <div className="sd-stadium-panel sd-stack sd-stack--lg sd-page--narrow">
      <SectionHeader
        title="Select Your Dynasty Teams"
        subtitle={
          isFlagship
            ? "Official Full Season Pick 2026"
            : "Build your conference roster"
        }
        delay={0.05}
      />

      {isFlagship && (
        <div className="sd-row">
          <OfficialLeagueBadge />
        </div>
      )}

      {(location.state
        ?.flagshipMessage ||
        sessionStorage.getItem(
          "flagshipMembershipMessage"
        )) && (
        <div className="sd-alert sd-alert--warning">
          {location.state
            ?.flagshipMessage ||
            sessionStorage.getItem(
              "flagshipMembershipMessage"
            )}
        </div>
      )}

      <RosterLockStatus />

      {isAdminView && (
        <div className="sd-alert sd-alert--warning">
          Admin observer mode — picks are read-only.
        </div>
      )}

        {leagueSuspended && (
          <div className="sd-alert sd-alert--warning">
            This league is currently suspended pending review.
          </div>
        )}

        {waitingForEligibilityMessage && (
          <div className="sd-alert sd-alert--info">
            {waitingForEligibilityMessage}
          </div>
        )}

        {weeklyPickLockMessage && (
          <div className="sd-alert sd-alert--warning">
            {weeklyPickLockMessage
              .split("\n")
              .map((line, index) => (
                <p
                  key={line}
                  style={
                    index > 0
                      ? {
                          margin:
                            "8px 0 0",
                        }
                      : {
                          margin: 0,
                        }
                  }
                >
                  {line}
                </p>
              ))}
          </div>
        )}

        {conferenceLockMessage && (
          <div className="sd-alert sd-alert--warning">
            {conferenceLockMessage}
          </div>
        )}

        {armyNavyEditableMessage && (
          <div className="sd-alert sd-alert--info">
            {armyNavyEditableMessage}
          </div>
        )}

        {allSelectionsFinalMessage && (
          <div className="sd-alert sd-alert--warning">
            {allSelectionsFinalMessage}
          </div>
        )}

        {seasonLongPicksLocked && (
          <div className="sd-alert sd-alert--warning">
            🔒 Season-Long League Picks Locked
          </div>
        )}

        {isBetaMode && (
          <div className="sd-alert sd-alert--warning">
            <strong>Beta Mode</strong>
            {" — "}
            Team picks — including Official Full
            Season Pick 2026 — are always editable
            unless an admin locks all picks.
          </div>
        )}

        <Card title="⚠️ Selection Rules">
          <ul
            className="sd-text"
            style={{
              margin: 0,
              paddingLeft: "1.25rem",
            }}
          >
            <li>Pick 1 SEC Team</li>
            <li>Pick 1 Big Ten Team</li>
            <li>Pick 1 ACC Team</li>
            <li>Pick 1 Big 12 Team</li>
            <li>Pick 1 Group of 5 Team</li>
          </ul>
          <p
            className="sd-text sd-text--muted sd-text--sm"
            style={{ marginTop: "var(--sd-space-md)" }}
          >
            {isLiveWeek1(
              mode,
              currentWeek
            )
              ? rosterWindowText
              : `${rosterWindowText}.`}
            {!isBetaMode && (
              <>
                {" "}
                Live scores auto-run every 5
                minutes during the live
                scoring window (
                {autoScoreText}).
              </>
            )}
            {" "}
            Army vs Navy score prediction serves as the season tiebreaker and locks on {ARMY_NAVY_DEADLINE_LABEL}.
          </p>
        </Card>

        {!waitingForEligibility ? (
        <div className="sd-stack">
        <Card title="Conference Picks">
          <div className="sd-stack">
            <ConferenceSelect
            label="SEC Team"
            abbr="SEC"
            value={secTeam}
            disabled={!teamsEditable}
            placeholder="Select SEC Team"
            options={SEC}
            onChange={(e) => setSecTeam(e.target.value)}
            index={0}
          />
          <ConferenceSelect
            label="Big Ten Team"
            abbr="B1G"
            value={bigTenTeam}
            disabled={!teamsEditable}
            placeholder="Select Big Ten Team"
            options={BIGTEN}
            onChange={(e) => setBigTenTeam(e.target.value)}
            index={1}
          />
          <ConferenceSelect
            label="ACC Team"
            abbr="ACC"
            value={accTeam}
            disabled={!teamsEditable}
            placeholder="Select ACC Team"
            options={ACC}
            onChange={(e) => setAccTeam(e.target.value)}
            index={2}
          />
          <ConferenceSelect
            label="Big 12 Team"
            abbr="XII"
            value={big12Team}
            disabled={!teamsEditable}
            placeholder="Select Big 12 Team"
            options={BIG12}
            onChange={(e) => setBig12Team(e.target.value)}
            index={3}
          />
          <ConferenceSelect
            label="Group of 5 Team"
            abbr="G5"
            value={g5Team}
            disabled={!teamsEditable}
            placeholder="Select Group of 5 Team"
            options={G5}
            onChange={(e) => setG5Team(e.target.value)}
            index={4}
          />
          </div>
        </Card>

        <Card title="Army vs Navy Tiebreaker">
          <p className="sd-text">
            Predict the final score.
          </p>
          <p
            className="sd-text sd-text--sm"
            style={{
              fontWeight: 600,
              color: tiebreakerEditable
                ? "var(--sd-green)"
                : "#dc2626",
            }}
          >
            {armyNavyLocked
              ? "🔒 Army–Navy tiebreaker locked"
              : `🟢 Army–Navy editable until ${ARMY_NAVY_DEADLINE_LABEL}`}
          </p>

          <div className="sd-grid sd-grid--2">
            <div className="sd-field">
              <label className="sd-label">
                Army Score
              </label>
              <input
                className="sd-input"
                type="number"
                placeholder="Army Score"
                value={armyScore}
                disabled={!tiebreakerEditable}
                onChange={(e) =>
                  setArmyScore(e.target.value)
                }
              />
            </div>
            <div className="sd-field">
              <label className="sd-label">
                Navy Score
              </label>
              <input
                className="sd-input"
                type="number"
                placeholder="Navy Score"
                value={navyScore}
                disabled={!tiebreakerEditable}
                onChange={(e) =>
                  setNavyScore(e.target.value)
                }
              />
            </div>
          </div>
        </Card>
        </div>
        ) : null}

        {showSaveButton && (
          <Button
            variant="gold"
            size="lg"
            onClick={saveTeams}
          >
            💾 Save My Dynasty
          </Button>
        )}

        {!teamsEditable &&
          !waitingForEligibility &&
          !allSelectionsFinalMessage && (
          <p className="sd-text sd-text--muted">
            {conferenceLocked
              ? conferenceLockMessage
              : "Picks are read-only until the team lock window opens."}
          </p>
        )}

        {message && (
          <div className="sd-alert sd-alert--info">
            {message}
          </div>
        )}

      {showPickConfirmation && (
        <OfficialPickConfirmationModal
          picks={{
            secTeam,
            bigTenTeam,
            accTeam,
            big12Team,
            g5Team,
          }}
          confirming={confirmingPicks}
          onBack={() => {
            setShowPickConfirmation(false);
          }}
          onConfirm={async () => {
            setConfirmingPicks(true);

            try {
              const tiebreakerLocked =
                isArmyNavyPicksLocked(
                  memberData,
                  {
                    mode,
                    now: new Date(),
                    systemArmyNavyLocked:
                      armyNavyLockedSetting,
                  }
                );

              setShowPickConfirmation(
                false
              );

              const pendingSubmission = {
                leagueId,
                picks: {
                  secTeam,
                  bigTenTeam,
                  accTeam,
                  big12Team,
                  g5Team,
                  armyScore,
                  navyScore,
                },
                tiebreakerLocked,
              };

              savePendingChampionshipSubmission(
                pendingSubmission
              );

              navigate(
                "/official/championship-prizes",
                {
                  state: {
                    pendingSubmission,
                  },
                }
              );
            } catch (error) {
              console.error(error);
            } finally {
              setConfirmingPicks(false);
            }
          }}
        />
      )}
    </div>
  );
}
