export default function AdminOfficialLeagueNote({
  onManage,
}) {
  return (
    <div className="sd-official-identity sd-official-identity--admin">
      <p className="sd-official-identity__admin-title">
        Official League Management
      </p>
      <p className="sd-official-identity__admin-copy">
        Admin view. Use the Admin Dashboard to
        manage OFFICIAL FULL SEASON PICK 2026.
      </p>
      {onManage && (
        <button
          type="button"
          className="sd-hero__quick-btn"
          onClick={onManage}
        >
          Admin Dashboard
        </button>
      )}
    </div>
  );
}
