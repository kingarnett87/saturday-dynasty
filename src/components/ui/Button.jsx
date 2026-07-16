export default function Button({
  children,
  variant = "primary",
  size = "md",
  className = "",
  type = "button",
  ...props
}) {
  const variantClass =
    variant === "primary" || variant === "gold"
      ? "sd-button-primary"
      : variant === "secondary" || variant === "ghost"
        ? "sd-button-secondary"
        : `sd-btn--${variant}`;

  const classes = [
    "sd-btn",
    variantClass,
    size === "sm" ? "sd-btn--sm" : "",
    size === "lg" ? "sd-btn--lg sd-button-cta" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      type={type}
      className={classes}
      {...props}
    >
      {children}
    </button>
  );
}
