import {
  collection,
  getDocs,
  query,
  where,
  limit,
} from "firebase/firestore";

import { db } from "../firebase";

const LOG_PREFIX = "[resolveLoginEmail]";

function normalizeEmail(value) {
  return String(value || "")
    .trim()
    .toLowerCase();
}

function normalizeUsernameLookup(
  value
) {
  return String(value || "")
    .trim()
    .toLowerCase();
}

function summarizeUserDoc(
  docSnap
) {
  const data = docSnap.data() || {};

  return {
    id: docSnap.id,
    username: data.username ?? null,
    usernameLower:
      data.usernameLower ?? null,
    email: data.email ?? null,
  };
}

async function queryUsersByField(
  field,
  value,
  { logLabel }
) {
  console.log(
    LOG_PREFIX,
    logLabel || "Query start",
    {
      collection: "users",
      field,
      operator: "==",
      value,
    }
  );

  let snapshot;

  try {
    snapshot = await getDocs(
      query(
        collection(db, "users"),
        where(field, "==", value),
        limit(5)
      )
    );
  } catch (error) {
    console.error(
      LOG_PREFIX,
      "Query failure",
      {
        collection: "users",
        field,
        value,
        code: error?.code ?? null,
        message:
          error?.message ??
          String(error),
        customData:
          error?.customData ?? null,
        stack: error?.stack ?? null,
      },
      error
    );
    throw error;
  }

  const matches = snapshot.docs.map(
    summarizeUserDoc
  );

  console.log(
    LOG_PREFIX,
    "Query success",
    {
      field,
      value,
      snapshotSize: snapshot.size,
      documentIds: matches.map(
        (match) => match.id
      ),
      matches,
    }
  );

  if (snapshot.empty) {
    return null;
  }

  const firstDoc = snapshot.docs[0];

  return {
    docId: firstDoc.id,
    data: firstDoc.data(),
    matchCount: snapshot.size,
    field,
    value,
  };
}

/**
 * Resolve a login identifier (username or email)
 * to the Firebase Auth email address.
 */
export async function resolveLoginEmail(
  identifier
) {
  const trimmed = String(
    identifier || ""
  ).trim();

  console.log(
    LOG_PREFIX,
    "Identifier received",
    {
      raw: identifier,
      trimmed,
      isEmail: trimmed.includes("@"),
    }
  );

  if (!trimmed) {
    return null;
  }

  if (trimmed.includes("@")) {
    const email = normalizeEmail(trimmed);

    console.log(
      LOG_PREFIX,
      "Email identifier — skipping Firestore lookup",
      { email }
    );

    return email;
  }

  const usernameLookup =
    normalizeUsernameLookup(trimmed);

  const lookupAttempts = [
    {
      field: "usernameLower",
      value: usernameLookup,
      logLabel:
        "Case-insensitive lookup (usernameLower)",
    },
    {
      field: "username",
      value: trimmed,
      logLabel:
        'Exact username lookup (where("username", "==", trimmed))',
    },
    {
      field: "username",
      value: usernameLookup,
      logLabel:
        "Lowercase username lookup (legacy docs without usernameLower)",
    },
  ];

  let matchedResult = null;

  for (const attempt of lookupAttempts) {
    const result = await queryUsersByField(
      attempt.field,
      attempt.value,
      { logLabel: attempt.logLabel }
    );

    if (result) {
      matchedResult = result;
      break;
    }
  }

  if (!matchedResult) {
    console.log(
      LOG_PREFIX,
      "Username lookup failed — no matching user document",
      {
        trimmed,
        usernameLookup,
        queriesAttempted:
          lookupAttempts.map(
            ({ field, value }) => ({
              field,
              value,
            })
          ),
      }
    );
    return null;
  }

  const { docId, data, field, value } =
    matchedResult;
  const resolvedEmail = data?.email
    ? normalizeEmail(data.email)
    : null;

  console.log(
    LOG_PREFIX,
    "Username lookup matched",
    {
      matchedField: field,
      matchedValue: value,
      documentId: docId,
      username: data?.username ?? null,
      usernameLower:
        data?.usernameLower ?? null,
      emailField: data?.email ?? null,
      resolvedEmail,
    }
  );

  if (!resolvedEmail) {
    console.warn(
      LOG_PREFIX,
      "Matched user document is missing a usable email field",
      {
        documentId: docId,
        username: data?.username ?? null,
      }
    );
    return null;
  }

  return resolvedEmail;
}
