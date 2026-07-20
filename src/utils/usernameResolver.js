import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
} from "firebase/firestore";

import { db } from "../firebase";
import {
  isEmailAddress,
  sanitizePublicLabel,
} from "./publicDisplay";
import {
  formatWeeklyMvpActivityMessage,
} from "./weeklyMvp";

const usernameCache =
  new Map();

export async function resolveUsername(
  uid,
  username
) {
  const cacheKey = `${uid || ""}:${username || ""}`;

  if (
    usernameCache.has(
      cacheKey
    )
  ) {
    return usernameCache.get(
      cacheKey
    );
  }

  if (
    username &&
    !isEmailAddress(
      username
    )
  ) {
    const trimmed =
      username.trim();
    usernameCache.set(
      cacheKey,
      trimmed
    );
    return trimmed;
  }

  if (uid) {
    try {
      const userDoc =
        await getDoc(
          doc(
            db,
            "users",
            uid
          )
        );

      if (userDoc.exists()) {
        const resolved =
          userDoc.data()
            ?.username;

        if (
          resolved &&
          !isEmailAddress(
            resolved
          )
        ) {
          usernameCache.set(
            cacheKey,
            resolved
          );
          return resolved;
        }
      }
    } catch (error) {
      console.error(error);
    }
  }

  if (
    username &&
    isEmailAddress(
      username
    )
  ) {
    try {
      const usersSnapshot =
        await getDocs(
          query(
            collection(
              db,
              "users"
            ),
            where(
              "email",
              "==",
              username.trim().toLowerCase()
            )
          )
        );

      if (
        !usersSnapshot.empty
      ) {
        const resolved =
          usersSnapshot.docs[0].data()
            ?.username;

        if (
          resolved &&
          !isEmailAddress(
            resolved
          )
        ) {
          usernameCache.set(
            cacheKey,
            resolved
          );
          return resolved;
        }
      }
    } catch (error) {
      console.error(error);
    }
  }

  const fallback =
    uid
      ? sanitizePublicLabel(
          null,
          uid
        )
      : "Unknown Player";

  usernameCache.set(
    cacheKey,
    fallback
  );
  return fallback;
}

export async function resolveRecordEntry(
  entry
) {
  if (!entry) {
    return null;
  }

  const displayName =
    await resolveUsername(
      entry.uid ||
        entry.memberId,
      entry.username ||
        entry.email
    );

  return {
    ...entry,
    displayName,
  };
}

export async function resolveActivityDisplayLine(
  item
) {
  if (
    item.type ===
    "week_processed"
  ) {
    return item.message;
  }

  if (
    item.type ===
    "weekly_mvp"
  ) {
    const weekMatch =
      String(
        item.message || ""
      ).match(
        /Week (\d+)/i
      );
    const pointsMatch =
      String(
        item.message || ""
      ).match(
        /(\d+)\s*points/i
      );

    const rawNames = String(
      item.username || ""
    )
      .split(",")
      .map((name) =>
        name.trim()
      )
      .filter(Boolean);

    if (rawNames.length === 0) {
      const emailMatch = String(
        item.message || ""
      ).match(
        /[^\s@]+@[^\s@]+\.[^\s@]+/
      );

      if (emailMatch) {
        rawNames.push(
          emailMatch[0]
        );
      }
    }

    const resolvedNames =
      await Promise.all(
        rawNames.map(
          (name) =>
            resolveUsername(
              item.uid,
              name
            )
        )
      );

    if (
      weekMatch &&
      pointsMatch &&
      resolvedNames.length
    ) {
      return formatWeeklyMvpActivityMessage(
        Number(
          weekMatch[1]
        ),
        resolvedNames.map(
          (username) => ({
            username,
          })
        ),
        Number(
          pointsMatch[1]
        )
      );
    }

    return sanitizeEmailsInMessage(
      item.message
    );
  }

  if (!item.username) {
    return sanitizeEmailsInMessage(
      item.message
    );
  }

  const displayName =
    await resolveUsername(
      item.uid,
      item.username
    );

  const action =
    item.message
      .charAt(0)
      .toLowerCase() +
    item.message.slice(1);

  return `${displayName} ${action}`;
}

async function sanitizeEmailsInMessage(
  message
) {
  if (!message) {
    return message;
  }

  const emails =
    message.match(
      /[^\s@]+@[^\s@]+\.[^\s@]+/g
    ) || [];

  let result = message;

  for (const email of emails) {
    const name =
      await resolveUsername(
        null,
        email
      );
    result = result.replace(
      email,
      name
    );
  }

  return result;
}
