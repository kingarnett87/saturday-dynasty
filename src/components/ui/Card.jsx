import { motion } from "framer-motion";

const motionProps = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.35, ease: "easeOut" },
};

export default function Card({
  children,
  title,
  badge,
  interactive = false,
  className = "",
  onClick,
  animate = true,
  ...props
}) {
  const classes = [
    "sd-card",
    interactive ? "sd-card--interactive" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  const Component = animate ? motion.div : "div";

  const hoverProps = interactive
    ? {
        whileHover: {
          y: -4,
          scale: 1.01,
          transition: { duration: 0.2 },
        },
      }
    : {
        whileHover: {
          y: -2,
          transition: { duration: 0.2 },
        },
      };

  return (
    <Component
      className={classes}
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (event) => {
              if (
                event.key === "Enter" ||
                event.key === " "
              ) {
                event.preventDefault();
                onClick(event);
              }
            }
          : undefined
      }
      {...(animate ? { ...motionProps, ...hoverProps } : {})}
      {...props}
    >
      {(title || badge) && (
        <div className="sd-card__header">
          {title && (
            <h3 className="sd-card__title">
              {title}
            </h3>
          )}
          {badge}
        </div>
      )}
      <div className="sd-card__body">
        {children}
      </div>
    </Component>
  );
}
