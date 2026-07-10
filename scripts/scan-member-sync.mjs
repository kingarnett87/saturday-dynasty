/**
 * Dry-run scan: find league.members[] emails missing members/{uid} docs.
 *
 * Usage:
 *   node scripts/scan-member-sync.mjs           # report only (default)
 *   node scripts/scan-member-sync.mjs --repair # write stubs (manual opt-in)
 *
 * Requires Firestore read access (authenticated admin or open rules).
 */

import { initializeApp } from "firebase/app";
import {
  getFirestore,
  collection,
  getDocs,
  doc,
  getDoc,
  query,
  where,
  setDoc,
} from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCCLv1LJmG2FHccz6SHWR-VyeQzQ8_TFgA",
  authDomain: "saturday-dynasty.firebaseapp.com",
  projectId: "saturday-dynasty",
  storageBucket: "saturday-dynasty.firebasestorage.app",
  messagingSenderId: "876879746484",
  appId: "1:876879746484:web:24dedd2d511d34e0570ee1",
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const shouldRepair =
  process.argv.includes("--repair");

const userCache = new Map();

async function findUserByEmail(email) {
  if (userCache.has(email)) {
    return userCache.get(email);
  }

  const snapshot = await getDocs(
    query(
      collection(db, "users"),
      where("email", "==", email)
    )
  );

  const user = snapshot.empty
    ? null
    : {
        uid: snapshot.docs[0].id,
        ...snapshot.docs[0].data(),
      };

  userCache.set(email, user);
  return user;
}

async function scan() {
  const repairs = [];
  const skippedNoUser = [];
  const alreadySynced = [];

  const leaguesSnapshot = await getDocs(
    collection(db, "leagues")
  );

  console.log(
    `Scanning ${leaguesSnapshot.size} leagues...\n`
  );

  for (const leagueDoc of leaguesSnapshot.docs) {
    const leagueId = leagueDoc.id;
    const league = leagueDoc.data();
    const memberEmails = league.members ?? [];

    for (const email of memberEmails) {
      const user = await findUserByEmail(email);

      if (!user) {
        skippedNoUser.push({
          leagueId,
          leagueName: league.leagueName,
          email,
          reason: "No users/{uid} doc for email",
        });
        continue;
      }

      const memberRef = doc(
        db,
        "leagues",
        leagueId,
        "members",
        user.uid
      );

      const memberSnap = await getDoc(memberRef);

      if (memberSnap.exists()) {
        alreadySynced.push({
          leagueId,
          email,
          uid: user.uid,
        });
        continue;
      }

      repairs.push({
        leagueId,
        leagueName: league.leagueName,
        email,
        uid: user.uid,
        path: `leagues/${leagueId}/members/${user.uid}`,
      });
    }
  }

  console.log("=== Member sync dry-run report ===\n");
  console.log(`Leagues scanned:        ${leaguesSnapshot.size}`);
  console.log(`Already synced:         ${alreadySynced.length}`);
  console.log(`Would repair (stubs):   ${repairs.length}`);
  console.log(`Skipped (no user doc):  ${skippedNoUser.length}`);
  console.log(`Mode:                   ${shouldRepair ? "REPAIR" : "DRY-RUN ONLY"}\n`);

  if (repairs.length > 0) {
    console.log("Repairs that would be created:\n");
    for (const item of repairs) {
      console.log(
        `  - ${item.leagueName} (${item.leagueId})\n` +
          `    ${item.path}\n` +
          `    { email: "${item.email}", totalPoints: 0 }\n`
      );
    }
  }

  if (skippedNoUser.length > 0) {
    console.log("Skipped (cannot resolve UID):\n");
    for (const item of skippedNoUser) {
      console.log(
        `  - ${item.leagueName ?? item.leagueId}: ${item.email} (${item.reason})`
      );
    }
    console.log();
  }

  if (shouldRepair && repairs.length > 0) {
    console.log("Writing stubs...\n");
    for (const item of repairs) {
      await setDoc(
        doc(
          db,
          "leagues",
          item.leagueId,
          "members",
          item.uid
        ),
        {
          email: item.email,
          totalPoints: 0,
        },
        { merge: true }
      );
      console.log(`  ✓ ${item.path}`);
    }
    console.log(`\nRepaired ${repairs.length} record(s).`);
  } else if (repairs.length > 0) {
    console.log(
      "No writes performed. To repair, run:\n" +
        "  node scripts/scan-member-sync.mjs --repair\n"
    );
  }

  return {
    leaguesScanned: leaguesSnapshot.size,
    repairCount: repairs.length,
    alreadySynced: alreadySynced.length,
    skippedNoUser: skippedNoUser.length,
    repairs,
    skippedNoUser,
  };
}

scan().catch((error) => {
  console.error("Scan failed:", error.message);
  process.exit(1);
});
