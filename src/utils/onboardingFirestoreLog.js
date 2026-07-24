export function logOnboardingFirestoreOperation(
  step,
  {
    operation,
    collectionPath,
    documentPath,
    uid,
    payload = null,
  }
) {
  console.error("[ONBOARDING FIRESTORE]", step, {
    operation,
    collectionPath,
    documentPath,
    uid,
    payload,
  });
}
