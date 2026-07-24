import { Navigate } from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import { isAdminUser } from "../utils/admin";
import AppLoading from "./common/AppLoading";

export default function AdminOnlyRoute({
  children,
}) {
  const { user, authLoading } =
    useAuth();

  if (authLoading) {
    return (
      <AppLoading message="Checking access..." />
    );
  }

  if (!isAdminUser(user)) {
    return (
      <Navigate
        to="/dashboard"
        replace
      />
    );
  }

  return children;
}
