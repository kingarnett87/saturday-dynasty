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
import PageNav from "../components/PageNav";
import {
  isPaidEntryLeague,
  isSeasonLongLeague,
} from "../utils/leagueTypes";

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

  useEffect(() => {
    loadLeague();
    loadDeleteRequest();
  }, []);

  const loadLeague = async () => {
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
      }
    } catch (error) {
      console.error(error);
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

  if (!league) {
    return (
      <div
        style={{
          textAlign: "center",
          marginTop: "50px",
        }}
      >
        Loading League...
      </div>
    );
  }

  const isOwner =
    league.owner ===
    auth.currentUser?.email;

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
    try {
      await updateDoc(
        doc(db, "leagues", leagueId),
        {
          leagueName,
        }
      );

      setMessage(
        "League Updated Successfully"
      );
    } catch (error) {
      console.error(error);
      setMessage(error.message);
    }
  };

  const requestDeletion =
    async () => {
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
        setMessage(error.message);
      }
    };

  return (
    <div
      style={{
        maxWidth: "900px",
        margin: "40px auto",
        textAlign: "center",
      }}
    >
      <PageNav />

      <h1>
        ⚙️ League Settings
      </h1>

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

      <input
        type="text"
        value={leagueName}
        onChange={(e) =>
          setLeagueName(
            e.target.value
          )
        }
        style={{
          width: "300px",
          padding: "10px",
        }}
      />

      <br />
      <br />

      <button
        onClick={renameLeague}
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

      {league.isAdminLeague ? (
        <p
          style={{
            color: "red",
            fontWeight: "bold",
          }}
        >
          Official Saturday
          Dynasty leagues cannot
          be deleted.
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