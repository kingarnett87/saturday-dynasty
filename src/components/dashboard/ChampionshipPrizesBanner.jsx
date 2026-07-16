import { useState } from "react";

import { Button } from "../ui";
import ChampionshipPrizesModal from "../championship/ChampionshipPrizesModal";
import { useAppBetaMode } from "../../hooks/useAppBetaMode";
import {
  CHAMPIONSHIP_BANNER_SUMMARY,
  CHAMPIONSHIP_BANNER_TITLE,
} from "../../data/championshipPrizes";

export default function ChampionshipPrizesBanner() {
  const { isBetaMode } =
    useAppBetaMode();
  const [modalOpen, setModalOpen] =
    useState(false);

  if (isBetaMode) {
    return null;
  }

  return (
    <>
      <div
        className="sd-championship-banner"
        role="status"
      >
        <div className="sd-championship-banner__content">
          <div className="sd-championship-banner__copy">
            <p className="sd-championship-banner__title">
              {CHAMPIONSHIP_BANNER_TITLE}
            </p>
            <ul className="sd-championship-banner__list">
              {CHAMPIONSHIP_BANNER_SUMMARY.map(
                (line) => (
                  <li
                    key={line}
                  >
                    {line}
                  </li>
                )
              )}
            </ul>
          </div>
          <Button
            variant="gold"
            size="sm"
            onClick={() =>
              setModalOpen(true)
            }
          >
            Learn More
          </Button>
        </div>
      </div>

      {modalOpen && (
        <ChampionshipPrizesModal
          onClose={() =>
            setModalOpen(false)
          }
        />
      )}
    </>
  );
}
