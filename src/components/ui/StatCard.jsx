import { motion } from "framer-motion";
import { Link } from "react-router-dom";

import { useCountUp } from "../../hooks/useCountUp";

export default function StatCard({
  label,
  value,
  icon,
  delay = 0,
  className = "",
  countUp,
  formatCount,
  to,
  onClick,
  actionLabel,
}) {
  const isClickable = Boolean(
    to || onClick
  );

  const shouldCount =
    typeof countUp === "number" &&
    !Number.isNaN(countUp);

  const animatedValue = useCountUp(
    shouldCount ? countUp : 0,
    {
      duration: 1500,
      enabled: shouldCount,
    }
  );

  const displayValue = shouldCount
    ? formatCount
      ? formatCount(animatedValue)
      : animatedValue
    : value;

  const cardClassName = [
    "sd-stat-card",
    "sd-stat-card--premium",
    "sd-stat-card--flagship",
    isClickable
      ? "sd-stat-card--clickable"
      : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  const content = (
    <>
      <div
        className="sd-stat-card__shine"
        aria-hidden="true"
      />
      {icon && (
        <div className="sd-stat-card__icon">
          {icon}
        </div>
      )}
      <div className="sd-stat-card__label">
        {label}
      </div>
      <div className="sd-stat-card__value sd-stat-card__value--animated">
        {displayValue}
      </div>
      {actionLabel && (
        <div className="sd-stat-card__action">
          {actionLabel}
        </div>
      )}
    </>
  );

  const motionProps = {
    className: cardClassName,
    initial: {
      opacity: 0,
      y: 24,
      scale: 0.94,
    },
    animate: {
      opacity: 1,
      y: 0,
      scale: 1,
    },
    transition: {
      duration: 0.5,
      delay,
    },
    whileHover: isClickable
      ? {
          y: -6,
          scale: 1.03,
          transition: {
            duration: 0.2,
          },
        }
      : {
          y: -6,
          scale: 1.03,
          transition: {
            duration: 0.2,
          },
        },
    whileTap: isClickable
      ? { scale: 0.97 }
      : undefined,
  };

  if (to) {
    return (
      <Link
        to={to}
        className="sd-stat-card__link"
        aria-label={`${label}: ${displayValue}. ${actionLabel || "View details"}`}
      >
        <motion.div {...motionProps}>
          {content}
        </motion.div>
      </Link>
    );
  }

  if (onClick) {
    return (
      <motion.button
        type="button"
        onClick={onClick}
        className={`${cardClassName} sd-stat-card__button`}
        aria-label={`${label}: ${displayValue}. ${actionLabel || "View details"}`}
        initial={motionProps.initial}
        animate={motionProps.animate}
        transition={motionProps.transition}
        whileHover={motionProps.whileHover}
        whileTap={motionProps.whileTap}
      >
        {content}
      </motion.button>
    );
  }

  return (
    <motion.div {...motionProps}>
      {content}
    </motion.div>
  );
}
