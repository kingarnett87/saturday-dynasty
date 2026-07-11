import { useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  addDoc,
  collection,
  serverTimestamp,
  query,
  where,
  getDocs
} from "firebase/firestore";

import { auth, db } from "../firebase";
import PageNav from "../components/PageNav";

export default function OwnerApplication() {
  const [applicationType, setApplicationType] =
    useState("Basic");

  const [reason, setReason] =
    useState("");

  const [message, setMessage] =
    useState("");

  const isAdmin =
    auth.currentUser?.email ===
    "kingarnett87@gmail.com";

  const navigate = useNavigate();

  const submitApplication = async () => {
    if (!reason.trim()) {
      setMessage(
        "Please explain why you want to become a League Owner."
      );
      return;
    }

    try {
      const existingQuery = query(
        collection(
          db,
          "ownerApplications"
        ),
        where(
          "email",
          "==",
          auth.currentUser.email
        ),
        where(
          "status",
          "==",
          "Pending"
        )
      );

      const existingSnapshot =
        await getDocs(
          existingQuery
        );

      if (
        !existingSnapshot.empty
      ) {
        setMessage(
          "You already have a pending application."
        );
        return;
      }

      await addDoc(
        collection(
          db,
          "ownerApplications"
        ),
        {
          userId:
            auth.currentUser.uid,

          email:
            auth.currentUser.email,

          applicationType,

          reason,

          status: "Pending",

          submittedAt:
            serverTimestamp(),
        }
      );

      setMessage(
        "Application submitted successfully. A decision will be emailed within 24 hours."
      );

      setReason("");
    } catch (error) {
      console.error(error);
      setMessage(error.message);
    }
  };

  if (isAdmin) {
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
          👑 Administrator
        </h1>

        <p>
          League owner applications
          and plan upgrades are not
          available for admin
          accounts.
        </p>

        <p>
          Use Admin Dashboard and
          Admin Scoring for league
          management.
        </p>

        <button
          onClick={() =>
            navigate(
              "/admin-dashboard"
            )
          }
          style={{
            padding:
              "12px 24px",
            marginTop:
              "10px",
          }}
        >
          Admin Dashboard
        </button>
      </div>
    );
  }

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
        👑 League Owner Application
      </h1>

      <p>
        League ownership is an
        approved privilege.
      </p>

      <p>
        Applications are reviewed
        within 24 hours.
      </p>

      <hr />

      <h2>
        Select Owner Plan
      </h2>

      <select
        value={applicationType}
        onChange={(e) =>
          setApplicationType(
            e.target.value
          )
        }
        style={{
          padding: "10px",
        }}
      >
        <option value="Basic">
          Basic - Free
        </option>

        <option value="Premium">
          Premium - $5/year
        </option>

        <option value="Pro">
          Pro - $25/year
        </option>

        <option value="Elite">
          Elite - $50/year
        </option>
      </select>

      <br />
      <br />

      <textarea
        rows="6"
        placeholder="Tell us why you would like to become a League Owner..."
        value={reason}
        onChange={(e) =>
          setReason(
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
          submitApplication
        }
        style={{
          padding:
            "12px 24px",
        }}
      >
        Submit Application
      </button>

      <br />
      <br />

      <h3>{message}</h3>

      <hr />

      <h2>
        Owner Plan Details
      </h2>

      <p>
        <strong>Basic</strong>
        <br />
        Free
        <br />
        1 League
        <br />
        10 Members Per League
      </p>

      <p>
        <strong>Premium</strong>
        <br />
        $5 Per Year
        <br />
        5 Leagues
        <br />
        20 Members Per League
      </p>

      <p>
        <strong>Pro</strong>
        <br />
        $25 Per Year
        <br />
        15 Leagues
        <br />
        50 Members Per League
      </p>

      <p>
        <strong>Elite</strong>
        <br />
        $50 Per Year
        <br />
        Unlimited Leagues
        <br />
        Unlimited Members
        <br />
        Public Leagues
        <br />
        Email Invites
        <br />
        Text Invites
      </p>

      <hr />

      <h2>
        Paid League Revenue Split
      </h2>

      <p>
        Saturday Dynasty:
        7%
      </p>

      <p>
        League Owner:
        13%
      </p>

      <p>
        Prize Pool:
        80%
      </p>

      <hr />

      <h2>
        League Owner Agreement
      </h2>

      <p>
        League Owners are
        responsible for
        operating leagues fairly
        and following all
        Saturday Dynasty rules.
      </p>

      <p>
        League Owner privileges
        may be suspended or
        revoked at any time for
        policy violations.
      </p>
    </div>
  );
}