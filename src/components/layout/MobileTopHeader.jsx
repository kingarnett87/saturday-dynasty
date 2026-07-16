import { createPortal } from "react-dom";
import { Link } from "react-router-dom";

import Logo from "../common/Logo";
import MobileSlideMenu from "./MobileSlideMenu";
import { useMobileMenu } from "./MobileMenuContext";
import { useOnboardingGate } from "../../hooks/useOnboardingGate";
import {
  resolvePublicDisplayName,
} from "../../utils/publicDisplay";

export default function MobileTopHeader() {
  const { menuOpen, toggleMenu } =
    useMobileMenu();

  const { user, userDoc } =
    useOnboardingGate();

  if (!user) {
    return null;
  }

  const displayName =
    resolvePublicDisplayName({
      username: userDoc?.username,
      uid: user.uid,
    });

  const header = (
    <>
      <header className="sd-m-top-header">
        <Link
          to="/dashboard"
          className="sd-m-top-header__brand"
          aria-label="Saturday Dynasty home"
        >
          <Logo size="nav" glow />
        </Link>

        <div className="sd-m-top-header__welcome">
          <span className="sd-m-top-header__greeting">
            Welcome Back
          </span>
          <span className="sd-m-top-header__username">
            {displayName}
          </span>
        </div>

        <button
          type="button"
          className="sd-m-top-header__menu-btn"
          aria-label={
            menuOpen
              ? "Close menu"
              : "Open menu"
          }
          aria-expanded={menuOpen}
          onClick={toggleMenu}
        >
          <span
            className="sd-m-top-header__menu-icon"
            aria-hidden="true"
          >
            {menuOpen ? "×" : "☰"}
          </span>
        </button>
      </header>

      <MobileSlideMenu />
    </>
  );

  return createPortal(
    header,
    document.body
  );
}
