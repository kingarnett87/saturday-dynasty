export default function PageHeader({
  title,
  subtitle,
  actions,
  className = "",
}) {
  return (
    <div
      className={`sd-row sd-row--between ${className}`}
      style={{
        marginBottom: "var(--sd-space-lg)",
        alignItems: "flex-start",
      }}
    >
      <div>
        <h1 className="sd-heading sd-heading--xl">
          {title}
        </h1>
        {subtitle && (
          <p
            className="sd-text sd-text--muted"
            style={{
              marginTop: "var(--sd-space-sm)",
            }}
          >
            {subtitle}
          </p>
        )}
      </div>
      {actions && (
        <div className="sd-row">
          {actions}
        </div>
      )}
    </div>
  );
}
