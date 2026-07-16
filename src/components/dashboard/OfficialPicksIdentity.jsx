import { motion } from "framer-motion";

import OfficialLeagueBadge from "../OfficialLeagueBadge";
import { FLAGSHIP_LEAGUE_NAME } from "../../utils/flagshipLeague";

const OFFICIAL_PICK_ROWS = [
  {
    key: "secTeam",
    label: "SEC Team",
  },
  {
    key: "bigTenTeam",
    label: "B1G Team",
  },
  {
    key: "accTeam",
    label: "ACC Team",
  },
  {
    key: "big12Team",
    label: "Big 12 Team",
  },
  {
    key: "g5Team",
    label: "G5 Team",
  },
];

export default function OfficialPicksIdentity({
  picks,
  loading = false,
}) {
  if (loading) {
    return (
      <div className="sd-official-identity">
        <p className="sd-official-identity__loading">
          Loading official picks...
        </p>
      </div>
    );
  }

  if (!picks?.leagueId) {
    return (
      <div className="sd-official-identity">
        <p className="sd-official-identity__loading">
          Official picks unavailable.
        </p>
      </div>
    );
  }

  return (
    <motion.div
      className="sd-official-identity"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
    >
      <div className="sd-official-identity__header">
        <h2 className="sd-official-identity__title">
          {FLAGSHIP_LEAGUE_NAME}
        </h2>
        <OfficialLeagueBadge />
      </div>

      <div className="sd-official-identity__grid">
        {OFFICIAL_PICK_ROWS.map(
          (row, index) => (
            <motion.div
              key={row.key}
              className={`sd-official-identity__pick ${
                picks[row.key]
                  ? "sd-official-identity__pick--filled"
                  : ""
              }`}
              initial={{
                opacity: 0,
                scale: 0.96,
              }}
              animate={{
                opacity: 1,
                scale: 1,
              }}
              transition={{
                delay: index * 0.04,
              }}
            >
              <span className="sd-official-identity__pick-label">
                {row.label}
              </span>
              <span className="sd-official-identity__pick-team">
                {picks[row.key] || "—"}
              </span>
            </motion.div>
          )
        )}
      </div>
    </motion.div>
  );
}
