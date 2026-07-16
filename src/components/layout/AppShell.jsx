import AppNav from "./AppNav";
import MobileTopHeader from "./MobileTopHeader";
import { SignOutProvider } from "../auth/SignOutProvider";
import { useAppChromeProvided } from "./AppChromeContext";
import { MobileMenuProvider } from "./MobileMenuContext";

export default function AppShell({
  children,
  showNav = true,
  className = "",
}) {
  const chromeProvided =
    useAppChromeProvided();

  if (chromeProvided) {
    return (
      <div
        className={className}
      >
        {children}
      </div>
    );
  }

  const content = (
    <>
      {showNav && <AppNav />}
      {showNav && <MobileTopHeader />}
      <main
        className={`sd-page ${
          showNav
            ? "sd-page--with-mobile-chrome"
            : ""
        } ${className}`}
      >
        {children}
      </main>
    </>
  );

  if (!showNav) {
    return content;
  }

  return (
    <SignOutProvider>
      <MobileMenuProvider>
        {content}
      </MobileMenuProvider>
    </SignOutProvider>
  );
}
