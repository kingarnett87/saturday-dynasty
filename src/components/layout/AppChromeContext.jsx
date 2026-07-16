import {
  createContext,
  useContext,
} from "react";

const AppChromeContext =
  createContext(false);

export function AppChromeProvider({
  children,
}) {
  return (
    <AppChromeContext.Provider
      value={true}
    >
      {children}
    </AppChromeContext.Provider>
  );
}

export function useAppChromeProvided() {
  return useContext(
    AppChromeContext
  );
}
