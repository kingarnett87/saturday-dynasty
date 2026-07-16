import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

const MobileMenuContext =
  createContext(null);

export function MobileMenuProvider({
  children,
}) {
  const [menuOpen, setMenuOpen] =
    useState(false);

  const openMenu = useCallback(
    () => setMenuOpen(true),
    []
  );

  const closeMenu = useCallback(
    () => setMenuOpen(false),
    []
  );

  const toggleMenu = useCallback(
    () =>
      setMenuOpen(
        (open) => !open
      ),
    []
  );

  useEffect(() => {
    if (!menuOpen) {
      document.body.classList.remove(
        "sd-mobile-menu-open"
      );
      return undefined;
    }

    document.body.classList.add(
      "sd-mobile-menu-open"
    );

    const previousOverflow =
      document.body.style.overflow;
    document.body.style.overflow =
      "hidden";

    return () => {
      document.body.classList.remove(
        "sd-mobile-menu-open"
      );
      document.body.style.overflow =
        previousOverflow;
    };
  }, [menuOpen]);

  const value = useMemo(
    () => ({
      menuOpen,
      openMenu,
      closeMenu,
      toggleMenu,
    }),
    [
      menuOpen,
      openMenu,
      closeMenu,
      toggleMenu,
    ]
  );

  return (
    <MobileMenuContext.Provider
      value={value}
    >
      {children}
    </MobileMenuContext.Provider>
  );
}

export function useMobileMenu() {
  const context = useContext(
    MobileMenuContext
  );

  if (!context) {
    throw new Error(
      "useMobileMenu must be used within MobileMenuProvider"
    );
  }

  return context;
}
