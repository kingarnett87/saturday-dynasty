export function isOfficialLeague(league) {
  return Boolean(
    league?.officialLeague ||
      league?.createdByAdmin ||
      league?.isAdminLeague
  );
}
