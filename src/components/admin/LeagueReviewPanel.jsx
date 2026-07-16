import {
  useEffect,
  useState,
} from "react";

import {
  useNavigate,
} from "react-router-dom";

import {
  collection,
  getDocs,
  query,
  orderBy,
  limit,
} from "firebase/firestore";

import { db } from "../../firebase";
import {
  Badge,
  Button,
} from "../ui";
import LeagueActivityFeed from "../LeagueActivityFeed";
import ModerationStandingsPreview from "./ModerationStandingsPreview";
import {
  formatLeagueCreatedDate,
  formatLeagueTypeLabel,
  isLeagueSuspended,
  LEAGUE_STATUS_ACTIVE,
  LEAGUE_STATUS_DELETED,
  permanentlyDeleteLeague,
  restoreLeague,
  saveAdminNotes,
  suspendLeague,
} from "../../utils/leagueModeration";
import {
  getLeagueStatusBadge,
} from "../../utils/leagueModerationUi";
import {
  formatAnnouncementDate,
} from "../../utils/formatters";
import OfficialLeagueBadge from "../OfficialLeagueBadge";
import { isOfficialLeague } from "../../utils/officialLeague";

export default function LeagueReviewPanel({
  league,
  ownerUsername,
  adminEmail,
  onClose,
  onUpdated,
}) {
  const navigate = useNavigate();
  const [announcements,
    setAnnouncements] =
    useState([]);
  const [reports, setReports] =
    useState([]);
  const [adminNotes, setAdminNotes] =
    useState(
      league?.adminNotes || ""
    );
  const [deleteConfirm,
    setDeleteConfirm] =
    useState("");
  const [showDeletePrompt,
    setShowDeletePrompt] =
    useState(false);
  const [actionMessage,
    setActionMessage] =
    useState("");
  const [busy, setBusy] =
    useState(false);

  const statusBadge =
    getLeagueStatusBadge(league);
  const status =
    statusBadge.status;

  useEffect(() => {
    setAdminNotes(
      league?.adminNotes || ""
    );
    setDeleteConfirm("");
    setShowDeletePrompt(false);
    setActionMessage("");
  }, [league]);

  useEffect(() => {
    if (!league?.id) {
      return;
    }

    const loadPanelData = async () => {
      try {
        const [
          announcementsSnapshot,
          reportsSnapshot,
        ] =
          await Promise.all([
            getDocs(
              query(
                collection(
                  db,
                  "leagues",
                  league.id,
                  "announcements"
                ),
                orderBy(
                  "createdAt",
                  "desc"
                ),
                limit(10)
              )
            ),
            getDocs(
              query(
                collection(
                  db,
                  "leagues",
                  league.id,
                  "reports"
                ),
                orderBy(
                  "createdAt",
                  "desc"
                ),
                limit(10)
              )
            ).catch(() => ({
              docs: [],
            })),
          ]);

        setAnnouncements(
          announcementsSnapshot.docs.map(
            (item) => ({
              id: item.id,
              ...item.data(),
            })
          )
        );

        setReports(
          reportsSnapshot.docs.map(
            (item) => ({
              id: item.id,
              ...item.data(),
            })
          )
        );
      } catch (error) {
        console.error(error);
        setAnnouncements([]);
        setReports([]);
      }
    };

    loadPanelData();
  }, [league?.id]);

  const handleSuspend = async () => {
    if (
      !window.confirm(
        `Suspend "${league.leagueName}"? Members can view but cannot edit picks or post announcements.`
      )
    ) {
      return;
    }

    setBusy(true);

    try {
      await suspendLeague(
        league.id,
        adminEmail
      );
      setActionMessage(
        "League suspended."
      );
      onUpdated();
    } catch (error) {
      console.error(error);
      setActionMessage(
        error.message
      );
    }

    setBusy(false);
  };

  const handleRestore = async () => {
    setBusy(true);

    try {
      await restoreLeague(
        league.id,
        adminEmail
      );
      setActionMessage(
        "League restored."
      );
      onUpdated();
    } catch (error) {
      console.error(error);
      setActionMessage(
        error.message
      );
    }

    setBusy(false);
  };

  const handleDelete = async () => {
    if (deleteConfirm !== "DELETE") {
      setActionMessage(
        'Type DELETE to confirm permanent removal.'
      );
      return;
    }

    setBusy(true);

    try {
      const result =
        await permanentlyDeleteLeague(
          league,
          adminEmail
        );
      setActionMessage(
        result.message
      );
      onUpdated(league.id);
      onClose();
    } catch (error) {
      console.error(error);
      setActionMessage(
        error.message
      );
    }

    setBusy(false);
  };

  const handleSaveNotes = async () => {
    setBusy(true);

    try {
      await saveAdminNotes(
        league.id,
        adminNotes
      );
      setActionMessage(
        "Admin notes saved."
      );
      onUpdated();
    } catch (error) {
      console.error(error);
      setActionMessage(
        error.message
      );
    }

    setBusy(false);
  };

  if (!league) {
    return null;
  }

  return (
    <div
      className="sd-moderation-panel__backdrop"
      onClick={onClose}
    >
      <div
        className="sd-moderation-panel"
        onClick={(event) =>
          event.stopPropagation()
        }
      >
        <div className="sd-moderation-panel__header">
          <div>
            <h2 className="sd-moderation-panel__title">
              League Review Panel
            </h2>
            <p className="sd-text sd-text--muted sd-text--sm">
              <span>{league.leagueName}</span>
              {isOfficialLeague(league) && (
                <>
                  {" "}
                  <OfficialLeagueBadge />
                </>
              )}
            </p>
          </div>
          <div className="sd-moderation-panel__header-actions">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                onClose();
                navigate(
                  `/admin/league/${league.id}`
                );
              }}
            >
              👁 Open Admin View
            </Button>
            <button
              type="button"
              className="sd-moderation-panel__close"
              onClick={onClose}
              aria-label="Close review panel"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="sd-moderation-panel__body">
          <section className="sd-moderation-panel__section">
            <h3 className="sd-moderation-panel__section-title">
              League Info
            </h3>
            <div className="sd-moderation-info-grid">
              <div>
                <span className="sd-moderation-info-grid__label">
                  League Name
                </span>
                <strong>
                  <span>{league.leagueName}</span>
                  {isOfficialLeague(league) && (
                    <>
                      {" "}
                      <OfficialLeagueBadge />
                    </>
                  )}
                </strong>
              </div>
              <div>
                <span className="sd-moderation-info-grid__label">
                  Owner
                </span>
                <strong>
                  {ownerUsername}
                </strong>
                <p className="sd-text sd-text--muted sd-text--sm">
                  {league.owner}
                </p>
              </div>
              <div>
                <span className="sd-moderation-info-grid__label">
                  Creation Date
                </span>
                <strong>
                  {formatLeagueCreatedDate(
                    league.createdAt
                  )}
                </strong>
              </div>
              <div>
                <span className="sd-moderation-info-grid__label">
                  Type
                </span>
                <strong>
                  {formatLeagueTypeLabel(
                    league
                  )}
                </strong>
              </div>
              <div>
                <span className="sd-moderation-info-grid__label">
                  Members
                </span>
                <strong>
                  {league.members
                    ?.length || 0}
                </strong>
              </div>
              <div>
                <span className="sd-moderation-info-grid__label">
                  Status
                </span>
                <Badge
                  variant={
                    statusBadge.variant
                  }
                >
                  {statusBadge.label}
                </Badge>
              </div>
            </div>
          </section>

          <section className="sd-moderation-panel__section">
            <h3 className="sd-moderation-panel__section-title">
              League Activity
            </h3>
            <LeagueActivityFeed
              leagueId={league.id}
            />
          </section>

          <section className="sd-moderation-panel__section">
            <h3 className="sd-moderation-panel__section-title">
              League Standings
            </h3>
            <ModerationStandingsPreview
              leagueId={league.id}
              leagueOwner={league.owner}
            />
          </section>

          <section className="sd-moderation-panel__section">
            <h3 className="sd-moderation-panel__section-title">
              Recent Announcements
            </h3>
            {announcements.length ===
            0 ? (
              <p className="sd-text sd-text--muted sd-text--sm">
                No announcements yet.
              </p>
            ) : (
              <div className="sd-moderation-announcements">
                {announcements.map(
                  (item) => (
                    <div
                      key={item.id}
                      className="sd-moderation-announcements__item"
                    >
                      <p className="sd-text sd-text--sm sd-text--muted">
                        {item.createdByUsername ||
                          item.createdBy ||
                          "Owner"}{" "}
                        ·{" "}
                        {formatAnnouncementDate(
                          item.createdAt
                        )}
                      </p>
                      <p className="sd-text sd-text--sm">
                        {item.message}
                      </p>
                    </div>
                  )
                )}
              </div>
            )}
          </section>

          <section className="sd-moderation-panel__section">
            <h3 className="sd-moderation-panel__section-title">
              Reports
            </h3>
            {reports.length === 0 ? (
              <p className="sd-text sd-text--muted sd-text--sm">
                No complaints or moderation flags.
              </p>
            ) : (
              <div className="sd-moderation-reports">
                {reports.map((report) => (
                  <div
                    key={report.id}
                    className="sd-moderation-reports__item"
                  >
                    <p className="sd-text sd-text--sm">
                      {report.message ||
                        report.reason ||
                        "Report submitted"}
                    </p>
                    <p className="sd-text sd-text--muted sd-text--sm">
                      {report.submittedBy ||
                        "Anonymous"}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="sd-moderation-panel__section">
            <h3 className="sd-moderation-panel__section-title">
              Admin Notes
            </h3>
            <textarea
              className="sd-input sd-moderation-notes"
              rows={4}
              value={adminNotes}
              onChange={(event) =>
                setAdminNotes(
                  event.target.value
                )
              }
              placeholder="Internal moderation notes (admin only)"
            />
            <Button
              variant="secondary"
              onClick={handleSaveNotes}
              disabled={busy}
            >
              Save Notes
            </Button>
          </section>

          {actionMessage && (
            <p className="sd-text sd-text--sm">
              {actionMessage}
            </p>
          )}

          <section className="sd-moderation-panel__actions">
            {status ===
              LEAGUE_STATUS_ACTIVE && (
              <Button
                variant="danger"
                onClick={handleSuspend}
                disabled={busy}
              >
                ⏸ Suspend League
              </Button>
            )}

            {isLeagueSuspended(
              league
            ) && (
              <Button
                variant="secondary"
                onClick={handleRestore}
                disabled={busy}
              >
                Restore League
              </Button>
            )}

            {status !==
              LEAGUE_STATUS_DELETED && (
              <Button
                variant="secondary"
                onClick={() =>
                  setShowDeletePrompt(
                    true
                  )
                }
                disabled={busy}
              >
                🗑 Delete League
              </Button>
            )}
          </section>

          {showDeletePrompt && (
            <div className="sd-moderation-delete">
              <p className="sd-text sd-text--sm">
                Type{" "}
                <strong>DELETE</strong>{" "}
                to permanently remove this
                league and all related data.
              </p>
              <input
                className="sd-input"
                value={deleteConfirm}
                onChange={(event) =>
                  setDeleteConfirm(
                    event.target.value
                  )
                }
                placeholder="DELETE"
              />
              <div className="sd-row">
                <Button
                  variant="secondary"
                  onClick={() => {
                    setShowDeletePrompt(
                      false
                    );
                    setDeleteConfirm("");
                  }}
                  disabled={busy}
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  onClick={handleDelete}
                  disabled={
                    busy ||
                    deleteConfirm !==
                      "DELETE"
                  }
                >
                  Permanently Delete
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
