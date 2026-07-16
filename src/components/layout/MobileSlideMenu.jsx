import { useEffect } from "react";
import { createPortal } from "react-dom";
import {
  Link,
  useLocation,
  useNavigate,
} from "react-router-dom";

import { useSignOut } from "../auth/SignOutProvider";
import { useOnboardingGate } from "../../hooks/useOnboardingGate";
import { useMobileMenu } from "./MobileMenuContext";
import {
  buildMobileMenuSections,
} from "./mobileMenuItems";

function MenuLink({
  item,
  active,
  onClick,
}) {
  const className = `sd-m-slide-menu__link ${
    active
      ? "sd-m-slide-menu__link--active"
      : ""
  } ${
    item.isSignOut
      ? "sd-m-slide-menu__link--signout"
      : ""
  }`;

  const content = (
    <>
      <span
        className="sd-m-slide-menu__icon"
        aria-hidden="true"
      >
        {item.icon}
      </span>
      <span>{item.label}</span>
    </>
  );

  if (item.isSignOut) {
    return (
      <button
        type="button"
        className={className}
        onClick={onClick}
      >
        {content}
      </button>
    );
  }

  if (item.scrollTo) {
    return (
      <button
        type="button"
        className={className}
        onClick={onClick}
      >
        {content}
      </button>
    );
  }

  return (
    <Link
      to={item.path}
      className={className}
      onClick={onClick}
    >
      {content}
    </Link>
  );
}

export default function MobileSlideMenu() {
  const location = useLocation();
  const navigate = useNavigate();
  const { menuOpen, closeMenu } =
    useMobileMenu();
  const { requestSignOut } =
    useSignOut();
  const {
    user,
    isAdmin,
    isOnboarding,
  } = useOnboardingGate();

  const {
    navItems,
    accountItems,
    signOutItem,
  } = buildMobileMenuSections({
    isOnboarding,
    isAdmin,
  });

  useEffect(() => {
    closeMenu();
  }, [location.pathname, closeMenu]);

  if (!menuOpen || !user) {
    return null;
  }

  const handleItemClick = (
    item
  ) => {
    if (item.isSignOut) {
      closeMenu();
      requestSignOut();
      return;
    }

    closeMenu();

    if (item.scrollTo) {
      navigate(item.path);

      window.setTimeout(() => {
        const section =
          document.getElementById(
            item.scrollTo
          );

        if (section) {
          section.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
        }
      }, 120);
    }
  };

  const renderItems = (
    items,
    { includeSignOut = false } = {}
  ) => (
    <ul className="sd-m-slide-menu__list">
      {items.map((item) => {
        const active =
          item.match?.(
            location.pathname
          ) ?? false;

        return (
          <li key={item.id}>
            <MenuLink
              item={item}
              active={active}
              onClick={() => {
                if (
                  item.scrollTo ||
                  item.isSignOut
                ) {
                  handleItemClick(item);
                } else {
                  closeMenu();
                }
              }}
            />
          </li>
        );
      })}
      {includeSignOut ? (
        <li>
          <MenuLink
            item={signOutItem}
            active={false}
            onClick={() =>
              handleItemClick(
                signOutItem
              )
            }
          />
        </li>
      ) : null}
    </ul>
  );

  const menu = (
    <div
      className="sd-m-slide-menu"
      role="presentation"
    >
      <button
        type="button"
        className="sd-m-slide-menu__backdrop"
        aria-label="Close menu"
        onClick={closeMenu}
      />
      <nav
        className="sd-m-slide-menu__panel"
        aria-label="Mobile menu"
      >
        <div className="sd-m-slide-menu__header">
          <h2 className="sd-m-slide-menu__title">
            Menu
          </h2>
          <button
            type="button"
            className="sd-m-slide-menu__close"
            aria-label="Close menu"
            onClick={closeMenu}
          >
            ×
          </button>
        </div>

        <div className="sd-m-slide-menu__sections">
          {renderItems(navItems)}
          <div
            className="sd-m-slide-menu__divider"
            aria-hidden="true"
          />
          {renderItems(accountItems)}
          <div
            className="sd-m-slide-menu__divider"
            aria-hidden="true"
          />
          {renderItems([], {
            includeSignOut: true,
          })}
        </div>
      </nav>
    </div>
  );

  return createPortal(
    menu,
    document.body
  );
}
