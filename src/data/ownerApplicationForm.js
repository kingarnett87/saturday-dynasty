export const LEAGUE_TYPE_OPTIONS = [
  "Free League",
  "Paid League",
  "Both",
];

export const EXPECTED_MEMBER_OPTIONS = [
  "2-10",
  "11-20",
  "21-50",
  "50+",
];

export const ENTRY_FEE_OPTIONS = [
  "Under $25",
  "$25-$50",
  "$51-$100",
  "$100+",
];

export const RECRUITMENT_METHODS = [
  "Friends & Family",
  "Facebook",
  "Instagram",
  "TikTok",
  "X (Twitter)",
  "Discord",
  "Sports Forums",
  "School Community",
  "Workplace",
  "Other",
];

export const AGREEMENT_ITEMS = [
  {
    id: "fairManagement",
    label:
      "I agree to manage my league fairly.",
  },
  {
    id: "prizeDisputes",
    label:
      "I understand Saturday Dynasty is not responsible for prize disputes.",
  },
  {
    id: "noMisrepresentation",
    label:
      "I will not misrepresent payouts or league prizes.",
  },
  {
    id: "revocation",
    label:
      "I understand ownership privileges can be revoked for abuse or policy violations.",
  },
];

export const LEAGUE_NAME_EXAMPLES = [
  "Saturday Dynasty Tennessee",
  "Volunteer Pick'em",
  "SEC Challenge",
];

export function showsPaidLeagueSection(
  leagueTypeIntent
) {
  return (
    leagueTypeIntent ===
      "Paid League" ||
    leagueTypeIntent === "Both"
  );
}
