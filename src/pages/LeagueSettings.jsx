import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

import {
  doc,
  getDoc,
  updateDoc,
  addDoc,
  collection,
  serverTimestamp,
  query,
  where,
  getDocs
} from "firebase/firestore";

import { auth, db } from "../firebase";
import { isAdminUser } from "../utils/admin";
import {
  isPaidEntryLeague,
  isSeasonLongLeague,
} from "../utils/leagueTypes";
import {
  buildLeagueNameFields,
  assertLeagueNameAvailable,
} from "../utils/leagueNameUniqueness";
import { isOfficialLeague } from "../utils/officialLeague";
import LeagueNameField from "../components/LeagueNameField";
import {
  isLeagueSuspended,
} from "../utils/leagueModeration";
import AppLoading from "../components/common/AppLoading";
import { Button } from "../components/ui";
import {
  getUserFacingError,
} from "../utils/userFacingError";

export default function LeagueSettings() {
  const { leagueId } = useParams();

  const [league, setLeague] =
    useState(null);

  const [leagueName, setLeagueName] =
    useState("");

  const [deleteReason, setDeleteReason] =
    useState("");

  const [deleteRequest, setDeleteRequest] =
    useState(null);

  const [message, setMessage] =
    useState("");

  const [loading, setLoading] =
    useState(true);

  const [notFound, setNotFound] =
    useState(false);

  useEffect(() => {
    loadLeague();
    loadDeleteRequest();
  }, []);

  const loadLeague = async () => {
    setLoading(true);
    setNotFound(false);

    try {
      const leagueDoc = await getDoc(
        doc(db, "leagues", leagueId)
      );

      if (leagueDoc.exists()) {
        const data =
          leagueDoc.data();

        setLeague(data);

        setLeagueName(
          data.leagueName || ""
        );
      } else {
        setLeague(null);
        setNotFound(true);
      }
    } catch (error) {
      console.error(error);
      setMessage(
        getUserFacingError(
          error,
          "Unable to load league settings."
        )
      );
      setLeague(null);
    } finally {
      setLoading(false);
    }
  };

  const loadDeleteRequest =
    async () => {
      try {
        const q = query(
          collection(
            db,
            "deleteRequests"
          ),
          where(
            "leagueId",
            "==",
            leagueId
          )
        );

        const snapshot =
          await getDocs(q);

        if (!snapshot.empty) {
          setDeleteRequest({
            id: snapshot.docs[0].id,
            ...snapshot.docs[0].data(),
          });
        }
      } catch (error) {
        console.error(error);
      }
    };

  if (loading) {
    return (
      <AppLoading message="Loading league settings..." />
    );
  }

  if (notFound) {
    return (
      <div className="sd-stadium-panel sd-stack sd-stack--lg">
        <div className="sd-alert sd-alert--error">
          This league could not be found.
        </div>
      </div>
    );
  }

  if (!league) {
    return (
      <div className="sd-stadium-panel sd-stack sd-stack--lg">
        {message && (
          <div className="sd-alert sd-alert--error">
            {message}
          </div>
        )}
        <Button
          variant="secondary"
          onClick={loadLeague}
        >
          Try Again
        </Button>
      </div>
    );
  }

  const isOwner =
    league.owner ===
    auth.currentUser?.email;

  const leagueSuspended =
    isLeagueSuspended(league);

  if (!isOwner) {
    return (
      <div
        style={{
          textAlign: "center",
          marginTop: "50px",
        }}
      >
        <PageNav />

        <h2>
          Only the League Owner
          can access this page.
        </h2>
      </div>
    );
  }

  const memberCount =
    league.members?.length || 0;

  const renameLeague = async () => {
    if (leagueSuspended) {
      setMessage(
        "League management is disabled while suspended."
      );
      return;
    }

    try {
      const nameValidationOptions =
        {
          bypassReservedNames:
            isAdminUser(
              auth.currentUser
            ),
        };

      const trimmedName =
        await assertLeagueNameAvailable(
          leagueName,
          leagueId,
          nameValidationOptions
        );

      await updateDoc(
        doc(db, "leagues", leagueId),
        buildLeagueNameFields(
          trimmedName,
          nameValidationOptions
        )
      );

      setMessage(
        "League Updated Successfully"
      );
    } catch (error) {
      console.error(error);
      setMessage(
        getUserFacingError(
          error,
          "Unable to update league settings."
        )
      );
    }
  };

  const requestDeletion =
    async () => {
      if (leagueSuspended) {
        setMessage(
          "League management is disabled while suspended."
        );
        return;
      }

      if (!deleteReason.trim()) {
        setMessage(
          "Deletion reason is required."
        );
        return;
      }

      if (deleteRequest) {
        setMessage(
          "A delete request already exists."
        );
        return;
      }

      try {
        await addDoc(
          collection(
            db,
            "deleteRequests"
          ),
          {
            leagueId,

            leagueName:
              league.leagueName,

            ownerEmail:
              auth.currentUser.email,

            reason:
              deleteReason,

            status:
              "Pending",

            createdAt:
              serverTimestamp(),
          }
        );

        setMessage(
          "Delete request submitted."
        );

        loadDeleteRequest();

        setDeleteReason("");
      } catch (error) {
        console.error(error);
        setMessage(
        getUserFacingError(
          error,
          "Unable to update league settings."
        )
      );
      }
    };

  return (
    <div className="sd-stadium-panel sd-stack sd-stack--lg">
      <h1 className="sd-heading sd-heading--lg">
        ⚙️ League Settings
      </h1>

      {leagueSuspended && (
        <div className="sd-alert sd-alert--warning">
          This league is currently suspended pending review.
          Owner management actions are disabled.
        </div>
      )}

      <h2>
        {league.leagueName}
      </h2>

      <p>
        Format:
        {" "}
        {isSeasonLongLeague(league)
          ? "Big Challenge (Season Long)"
          : "Standard"}
      </p>

      <p>
        Entry Type:
        {" "}
        {league.entryType ||
          (league.leagueType ===
          "Paid"
            ? "Paid"
            : "Free")}
      </p>

      {isPaidEntryLeague(
        league
      ) && (
        <p>
          Entry Fee:
          {" "}
          ${league.entryFee}
        </p>
      )}

      <p>
        Members:
        {" "}
        {memberCount}
        {" / "}
        {league.memberLimit ===
        999999
          ? "Unlimited"
          : league.memberLimit}
      </p>

      <hr />

      <h2>
        Rename League
      </h2>

      <LeagueNameField
        id="rename-league-name"
        value={leagueName}
        onChange={(event) =>
          setLeagueName(
            event.target.value
          )
        }
        disabled={leagueSuspended}
      />

      <br />
      <br />

      <button
        onClick={renameLeague}
        disabled={leagueSuspended}
      >
        Save League Name
      </button>

      <hr />

      <h2>
        Delete League Request
      </h2>

      {deleteRequest && (
        <div
          style={{
            border:
              "1px solid #ccc",
            borderRadius:
              "10px",
            padding: "15px",
            marginBottom:
              "20px",
          }}
        >
          <h3>
            Current Request
          </h3>

          <p>
            Status:
            {" "}
            {
              deleteRequest.status
            }
          </p>

          <p>
            Reason:
            {" "}
            {
              deleteRequest.reason
            }
          </p>
        </div>
      )}

      {isOfficialLeague(league) ? (
        <p
          style={{
            color: "red",
            fontWeight: "bold",
          }}
        >
          Official Saturday Dynasty
          leagues cannot be deleted.
        </p>
      ) : memberCount >= 10 ? (
        <p
          style={{
            color: "red",
            fontWeight: "bold",
          }}
        >
          Leagues with 10 or
          more members cannot
          be deleted.
        </p>
      ) : !deleteRequest ? (
        <>
          <textarea
            rows="5"
            placeholder="Explain why this league should be deleted..."
            value={deleteReason}
            onChange={(e) =>
              setDeleteReason(
                e.target.value
              )
            }
            style={{
              width: "500px",
              maxWidth: "100%",
            }}
          />

          <br />
          <br />

          <button
            onClick={
              requestDeletion
            }
          >
            Submit Delete Request
          </button>
        </>
      ) : null}

      <br />
      <br />

      <h3>{message}</h3>
    </div>
  );
}