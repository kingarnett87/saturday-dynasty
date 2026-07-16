export default function Badge({
  children,
  variant = "navy",
  className = "",
}) {
  const classes = [
    "sd-badge",
    `sd-badge--${variant}`,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <span className={classes}>
      {children}
    </span>
  );
}
