import { SignOutProvider } from "../auth/SignOutProvider";
import AppNav from "./AppNav";
import MobileTopHeader from "./MobileTopHeader";
import { AppChromeProvider } from "./AppChromeContext";
import { MobileMenuProvider } from "./MobileMenuContext";

export default function MobileChromeLayout({
  children,
}) {
  return (
    <SignOutProvider>
      <AppChromeProvider>
        <MobileMenuProvider>
          <AppNav />
          <MobileTopHeader />
          <main className="sd-page sd-page--with-mobile-chrome">
            {children}
          </main>
        </MobileMenuProvider>
      </AppChromeProvider>
    </SignOutProvider>
  );
}
