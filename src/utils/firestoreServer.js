import {
  collection,
  documentId,
  getDocsFromServer,
  limit,
  orderBy,
  query,
  startAfter,
  where,
  writeBatch,
} from "firebase/firestore";

import { db } from "../firebase";

const PAGE_SIZE = 500;

export async function fetchAllCollectionDocsFromServer(
  collectionName
) {
  const coll = collection(
    db,
    collectionName
  );
  const allDocs = [];
  let lastDoc = null;

  while (true) {
    const pageQuery = lastDoc
      ? query(
          coll,
          orderBy(documentId()),
          startAfter(lastDoc),
          limit(PAGE_SIZE)
        )
      : query(
          coll,
          orderBy(documentId()),
          limit(PAGE_SIZE)
        );

    const snapshot =
      await getDocsFromServer(
        pageQuery
      );

    if (snapshot.empty) {
      break;
    }

    allDocs.push(...snapshot.docs);

    if (
      snapshot.docs.length <
      PAGE_SIZE
    ) {
      break;
    }

    lastDoc =
      snapshot.docs[
        snapshot.docs.length - 1
      ];
  }

  return allDocs;
}

export async function fetchWeekTeamScoresFromServer(
  weekNumber
) {
  const coll = collection(
    db,
    "teamScores"
  );
  const allDocs = [];
  let lastDoc = null;

  while (true) {
    const pageQuery = lastDoc
      ? query(
          coll,
          where(
            "week",
            "==",
            Number(weekNumber)
          ),
          orderBy(documentId()),
          startAfter(lastDoc),
          limit(PAGE_SIZE)
        )
      : query(
          coll,
          where(
            "week",
            "==",
            Number(weekNumber)
          ),
          orderBy(documentId()),
          limit(PAGE_SIZE)
        );

    const snapshot =
      await getDocsFromServer(
        pageQuery
      );

    if (snapshot.empty) {
      break;
    }

    allDocs.push(...snapshot.docs);

    if (
      snapshot.docs.length <
      PAGE_SIZE
    ) {
      break;
    }

    lastDoc =
      snapshot.docs[
        snapshot.docs.length - 1
      ];
  }

  return allDocs;
}

export async function fetchWeeklyScoresForWeekFromServer(
  weekNumber
) {
  const coll = collection(
    db,
    "weeklyScores"
  );
  const allDocs = [];
  let lastDoc = null;

  while (true) {
    const pageQuery = lastDoc
      ? query(
          coll,
          where(
            "week",
            "==",
            Number(weekNumber)
          ),
          orderBy(documentId()),
          startAfter(lastDoc),
          limit(PAGE_SIZE)
        )
      : query(
          coll,
          where(
            "week",
            "==",
            Number(weekNumber)
          ),
          orderBy(documentId()),
          limit(PAGE_SIZE)
        );

    const snapshot =
      await getDocsFromServer(
        pageQuery
      );

    if (snapshot.empty) {
      break;
    }

    allDocs.push(...snapshot.docs);

    if (
      snapshot.docs.length <
      PAGE_SIZE
    ) {
      break;
    }

    lastDoc =
      snapshot.docs[
        snapshot.docs.length - 1
      ];
  }

  return allDocs;
}

export async function deleteDocRefsInBatches(
  docRefs
) {
  if (!docRefs.length) {
    return 0;
  }

  let deleted = 0;

  for (
    let index = 0;
    index < docRefs.length;
    index += PAGE_SIZE
  ) {
    const batch = writeBatch(db);
    const chunk = docRefs.slice(
      index,
      index + PAGE_SIZE
    );

    for (const docRef of chunk) {
      batch.delete(docRef);
    }

    await batch.commit();
    deleted += chunk.length;
  }

  return deleted;
}

export async function deleteAllCollectionDocsFromServer(
  collectionName
) {
  const docs =
    await fetchAllCollectionDocsFromServer(
      collectionName
    );

  return deleteDocRefsInBatches(
    docs.map((docSnap) => docSnap.ref)
  );
}