import { motion } from "framer-motion";

export default function SectionHeader({
  title,
  subtitle,
  badge,
  delay = 0,
}) {
  return (
    <motion.div
      className="sd-section-header"
      initial={{ opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.35, delay }}
    >
      <div className="sd-section-header__accent" />
      <div className="sd-section-header__content">
        <div className="sd-row sd-row--between" style={{ width: "100%" }}>
          <div>
            <h2 className="sd-section-header__title">
              {title}
            </h2>
            {subtitle && (
              <p className="sd-section-header__subtitle">
                {subtitle}
              </p>
            )}
          </div>
          {badge}
        </div>
      </div>
    </motion.div>
  );
}
