import { useState } from "react";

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
    useState("Free");

  const [reason, setReason] =
    useState("");

  const [message, setMessage] =
    useState("");

  const isAdmin =
    auth.currentUser?.email ===
    "kingarnett87@gmail.com";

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
          Administrators do not
          require League Owner
          approval.
        </p>

        <p>
          You have unlimited
          league creation
          privileges.
        </p>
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
        Select Owner Type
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
        <option value="Free">
          Free League Owner
        </option>

        <option value="Paid">
          Paid League Owner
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
        League Owner Benefits
      </h2>

      <p>
        Approved owners may
        create up to 12 leagues.
      </p>

      <p>
        Free League Capacity:
        75 Members
      </p>

      <p>
        Paid League Capacity:
        50 Members
      </p>

      <p>
        Paid League Minimum:
        5 Members
      </p>

      <p>
        Paid League Entry Fees:
        $5 - $500
      </p>

      <hr />

      <h2>
        Annual Platform Fees
      </h2>

      <p>
        Free League Owners:
        $5 Per Year
      </p>

      <p>
        Paid League Owners:
        $25 Per Year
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