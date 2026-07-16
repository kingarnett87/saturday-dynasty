import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";

import { auth } from "../firebase";
import PageNav from "../components/PageNav";
import AppShell from "../components/layout/AppShell";

export default function TermsOfService() {
  const [user, setUser] =
    useState(null);

  useEffect(() => {
    const unsubscribe =
      onAuthStateChanged(
        auth,
        (currentUser) => {
          setUser(currentUser);
        }
      );

    return unsubscribe;
  }, []);

  const content = (
    <div
      style={{
        maxWidth: "1000px",
        margin: "40px auto",
        padding: "20px",
      }}
    >
      <PageNav />

      <h1>Saturday Dynasty Terms of Service</h1>

      <p>
        Effective Date: July 2026
      </p>

      <hr />

      <h2>1. Eligibility</h2>

      <p>
        Saturday Dynasty is intended for
        users who are at least 18 years
        old. By creating an account, you
        certify that you are 18 years of
        age or older.
      </p>

      <h2>2. Account Responsibility</h2>

      <p>
        You are responsible for
        maintaining the confidentiality
        of your account credentials and
        all activity occurring under your
        account.
      </p>

      <p>
        Users may not share accounts,
        impersonate others, or create
        fraudulent accounts.
      </p>

      <h2>3. League Ownership</h2>

      <p>
        League ownership is a privilege,
        not a right.
      </p>

      <p>
        Saturday Dynasty reserves the
        right to approve, reject,
        suspend, or terminate League
        Owner privileges at any time.
      </p>

      <p>
        League Owners are responsible
        for managing their leagues,
        memberships, and league rules.
      </p>

      <h2>4. Owner Plans</h2>

      <p>
        Saturday Dynasty currently
        offers the following owner plans:
      </p>

      <ul>
        <li>
          Basic – $5/year (1 League, 10 Members Per League)
        </li>

        <li>
          Premium – $15/year (3 Leagues, 20 Members Per League)
        </li>

        <li>
          Pro – $25/year (5 Leagues, 50 Members Per League, Email Invites)
        </li>

        <li>
          Elite – $50/year (10 Leagues, Unlimited Members, Public Leagues, Email & Text Invites, 1 Big Challenge League)
        </li>
      </ul>

      <p>
        Plan features and limits may be
        modified at any time.
      </p>

      <h2>5. League Content</h2>

      <p>
        League Owners are solely
        responsible for content posted
        within their leagues.
      </p>

      <p>
        Saturday Dynasty reserves the
        right to remove offensive,
        illegal, abusive, or harmful
        content.
      </p>

      <h2>6. Public Leagues</h2>

      <p>
        Public leagues may be displayed
        in the Saturday Dynasty League
        Directory.
      </p>

      <p>
        Users requesting access to
        public leagues are subject to
        approval by the League Owner.
      </p>

      <h2>7. Future Paid Leagues</h2>

      <p>
        Paid leagues are not currently
        active.
      </p>

      <p>
        If paid leagues are introduced,
        additional rules, payment terms,
        and compliance requirements will
        apply.
      </p>

      <h2>8. Refund Policy</h2>

      <p>
        All owner plan purchases are
        final.
      </p>

      <p>
        No refunds will be issued after
        approval of League Owner
        privileges.
      </p>

      <h2>9. Chargebacks</h2>

      <p>
        Any chargeback, payment dispute,
        or fraudulent transaction may
        result in:
      </p>

      <ul>
        <li>
          Suspension
        </li>

        <li>
          Account termination
        </li>

        <li>
          Removal of League Owner
          privileges
        </li>
      </ul>

      <h2>10. Account Suspension</h2>

      <p>
        Saturday Dynasty may suspend or
        terminate accounts for:
      </p>

      <ul>
        <li>
          Fraud
        </li>

        <li>
          Abuse
        </li>

        <li>
          Harassment
        </li>

        <li>
          Chargebacks
        </li>

        <li>
          Violations of these Terms
        </li>
      </ul>

      <h2>11. Limitation of Liability</h2>

      <p>
        Saturday Dynasty is provided
        "as is" without warranties of
        any kind.
      </p>

      <p>
        Saturday Dynasty shall not be
        liable for any indirect,
        incidental, consequential, or
        special damages arising from use
        of the platform.
      </p>

      <h2>12. Modifications</h2>

      <p>
        Saturday Dynasty reserves the
        right to update these Terms at
        any time.
      </p>

      <p>
        Continued use of the platform
        constitutes acceptance of any
        updated Terms.
      </p>

      <hr />

      <p>
        © 2026 Saturday Dynasty. All
        Rights Reserved.
      </p>
    </div>
  );

  if (user) {
    return (
      <AppShell>
        {content}
      </AppShell>
    );
  }

  return content;
}