import { Navigate } from "react-router-dom";

import { auth } from "../firebase";
import PageNav from "../components/PageNav";
import AdminFeedbackQueue from "../components/AdminFeedbackQueue";

export default function AdminFeedback() {
  if (
    auth.currentUser?.email !==
    "kingarnett87@gmail.com"
  ) {
    return (
      <Navigate
        to="/dashboard"
        replace
      />
    );
  }

  return (
    <div
      style={{
        maxWidth: "1200px",
        margin: "40px auto",
      }}
    >
      <PageNav />

      <h1>
        📋 Feedback Management
      </h1>

      <AdminFeedbackQueue />
    </div>
  );
}
