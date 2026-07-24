import AppShell from "../components/layout/AppShell";
import { Card } from "../components/ui";

function FaqItem({
  question,
  children,
}) {
  return (
    <div>
      <p className="sd-text">
        <strong>Q: {question}</strong>
      </p>
      <div className="sd-text sd-text--muted">
        {children}
      </div>
    </div>
  );
}

function FaqSection({
  title,
  children,
}) {
  return (
    <Card title={title}>
      <div className="sd-stack sd-stack--lg">
        {children}
      </div>
    </Card>
  );
}

export default function OfficialFAQ() {
  return (
    <AppShell>
      <div className="sd-stadium-panel sd-stack sd-stack--lg sd-page--narrow">
        <Card title="Saturday Dynasty FAQ">
          <p className="sd-text sd-text--muted">
            Answers to common questions about
            OFFICIAL FULL SEASON PICK 2026,
            scoring, leagues, privacy, and
            platform rules.
          </p>
        </Card>

        <FaqSection title="Section 1: General">
          <FaqItem question="What is Saturday Dynasty?">
            <p>
              A: Saturday Dynasty is a college
              football fantasy-style game where
              you build a dynasty by selecting one
              team from each major conference and
              earning points based on real college
              football results throughout the
              season.
            </p>
          </FaqItem>

          <FaqItem question="Why do I have to complete OFFICIAL FULL SEASON PICK 2026 first?">
            <p>
              A: Every Saturday Dynasty member is
              automatically enrolled in OFFICIAL
              FULL SEASON PICK 2026 when they
              create an account. This is the
              official platform-wide competition
              and serves as the foundation of
              Saturday Dynasty. Completing your
              official picks unlocks full access to
              the platform.
            </p>
          </FaqItem>

          <FaqItem question="What teams do I select?">
            <p>A: You must select:</p>
            <ul
              style={{
                margin: "0.5rem 0 0",
                paddingLeft: "1.25rem",
              }}
            >
              <li>1 SEC Team</li>
              <li>1 Big Ten Team</li>
              <li>1 ACC Team</li>
              <li>1 Big 12 Team</li>
              <li>1 Group of 5 Team</li>
            </ul>
          </FaqItem>

          <FaqItem question="Can I change my OFFICIAL FULL SEASON PICK 2026 teams?">
            <p>
              A: No. Once confirmed, Official Full
              Season Pick selections are locked for
              the entire season.
            </p>
          </FaqItem>

          <FaqItem question="Can I change teams in other leagues?">
            <p>
              A: Yes. Standard leagues allow weekly
              team changes before the weekly lock
              deadline. Official Full Season Pick
              2026 is the only league where teams
              remain locked for the entire season.
            </p>
          </FaqItem>

          <FaqItem question="Are all users automatically added to OFFICIAL FULL SEASON PICK 2026?">
            <p>
              A: Yes. Every new account is
              automatically enrolled in OFFICIAL
              FULL SEASON PICK 2026.
            </p>
          </FaqItem>
        </FaqSection>

        <FaqSection title="Section 2: Scoring">
          <FaqItem question="How does scoring work?">
            <ul
              style={{
                margin: "0.5rem 0 0",
                paddingLeft: "1.25rem",
              }}
            >
              <li>Win Game = +1</li>
              <li>Defeat Ranked Team = +2</li>
              <li>Cover the Point Spread = +1</li>
              <li>
                Lose as a 10+ Point Favorite = -3
              </li>
            </ul>
          </FaqItem>

          <FaqItem question="What is the maximum score possible?">
            <p>
              A: Maximum per team is 4 points.
            </p>
            <ul
              style={{
                margin: "0.5rem 0 0",
                paddingLeft: "1.25rem",
              }}
            >
              <li>+1 Win</li>
              <li>+2 Ranked Win</li>
              <li>+1 Cover Spread</li>
            </ul>
            <p style={{ marginTop: "0.5rem" }}>
              With 5 selected teams, the maximum
              weekly score is 20 points.
            </p>
          </FaqItem>

          <FaqItem question="How is Weekly MVP determined?">
            <p>
              A: The member with the highest weekly
              score receives the Weekly MVP award.
            </p>
          </FaqItem>

          <FaqItem question="How are season standings determined?">
            <p>
              A: Season standings are based on total
              accumulated points throughout the
              season.
            </p>
          </FaqItem>

          <FaqItem question="What happens if there is a tie?">
            <p>A: Ties are broken using:</p>
            <ol
              style={{
                margin: "0.5rem 0 0",
                paddingLeft: "1.25rem",
              }}
            >
              <li>Total Ranked Wins</li>
              <li>Total MVP Awards</li>
              <li>
                Army vs Navy Tiebreaker Prediction
                <ol
                  style={{
                    margin: "0.5rem 0 0",
                    paddingLeft: "1.25rem",
                  }}
                >
                  <li>Correct winner picked</li>
                  <li>Closest combined final score</li>
                  <li>Closest score margin</li>
                </ol>
              </li>
              <li>
                Additional system tiebreakers if
                necessary
              </li>
            </ol>
          </FaqItem>

          <FaqItem question="What is the Army vs Navy tiebreaker?">
            <p>
              A: Before the season begins, every
              member predicts the final Army vs Navy
              score. When members are tied on total
              points, the prediction breaks the tie in
              this order:
            </p>
            <ol
              style={{
                margin: "0.5rem 0 0",
                paddingLeft: "1.25rem",
              }}
            >
              <li>Correct winner picked</li>
              <li>Closest combined final score</li>
              <li>Closest score margin</li>
            </ol>
            <p>
              The Army/Navy game week is imported to
              capture the official final score used for
              tiebreakers.
            </p>
          </FaqItem>
        </FaqSection>

        <FaqSection title="Section 3: Leagues">
          <FaqItem question="Can I create my own league?">
            <p>A: Yes.</p>
            <div className="sd-stack sd-stack--sm">
              <div>
                <strong>Basic</strong>
                <ul
                  style={{
                    margin: "0.25rem 0 0",
                    paddingLeft: "1.25rem",
                  }}
                >
                  <li>$5</li>
                  <li>1 League</li>
                  <li>10 Members</li>
                </ul>
              </div>
              <div>
                <strong>Premium</strong>
                <ul
                  style={{
                    margin: "0.25rem 0 0",
                    paddingLeft: "1.25rem",
                  }}
                >
                  <li>$15 Per Year</li>
                  <li>3 Leagues</li>
                  <li>20 Members Per League</li>
                </ul>
              </div>
              <div>
                <strong>Pro</strong>
                <ul
                  style={{
                    margin: "0.25rem 0 0",
                    paddingLeft: "1.25rem",
                  }}
                >
                  <li>$25 Per Year</li>
                  <li>5 Leagues</li>
                  <li>50 Members Per League</li>
                  <li>Email Invites</li>
                </ul>
              </div>
              <div>
                <strong>Elite</strong>
                <ul
                  style={{
                    margin: "0.25rem 0 0",
                    paddingLeft: "1.25rem",
                  }}
                >
                  <li>$50 Per Year</li>
                  <li>10 Leagues</li>
                  <li>Unlimited Members</li>
                  <li>Public Leagues</li>
                  <li>Email Invites</li>
                  <li>Text Invites</li>
                </ul>
              </div>
            </div>
            <p style={{ marginTop: "0.75rem" }}>
              Users may upgrade at any time.
            </p>
          </FaqItem>

          <FaqItem question="What is a Public League?">
            <p>
              A: Public leagues can be discovered
              and joined by other Saturday Dynasty
              members.
            </p>
          </FaqItem>

          <FaqItem question="What is a Private League?">
            <p>
              A: Private leagues require an invite
              code, invitation, or owner approval.
            </p>
          </FaqItem>

          <FaqItem question="What is a Big Challenge League?">
            <p>
              A: Big Challenge Leagues are
              season-long competitive leagues with
              special rules and scoring structures.
            </p>
          </FaqItem>

          <FaqItem question="Can two leagues have the same name?">
            <p>
              A: No. Every league name must be
              unique across Saturday Dynasty.
            </p>
          </FaqItem>

          <FaqItem question="What are the league name requirements?">
            <p>A: League names must:</p>
            <ul
              style={{
                margin: "0.5rem 0 0",
                paddingLeft: "1.25rem",
              }}
            >
              <li>Be unique</li>
              <li>Be at least 10 characters long</li>
              <li>Contain at least 2 numbers</li>
              <li>Be family friendly</li>
              <li>Follow community guidelines</li>
            </ul>
            <p style={{ marginTop: "0.75rem" }}>
              League names may not:
            </p>
            <ul
              style={{
                margin: "0.5rem 0 0",
                paddingLeft: "1.25rem",
              }}
            >
              <li>Contain profanity</li>
              <li>Contain hate speech</li>
              <li>Contain offensive language</li>
              <li>Impersonate Saturday Dynasty</li>
              <li>Impersonate administrators</li>
              <li>Mislead users</li>
            </ul>
          </FaqItem>
        </FaqSection>

        <FaqSection title="Section 4: Account & Privacy">
          <FaqItem question="Are usernames moderated?">
            <p>
              A: Yes. Usernames must be family
              friendly, contain at least 1 number,
              and follow community standards.
            </p>
          </FaqItem>

          <FaqItem question="Is my email address visible to other users?">
            <p>
              A: No. Saturday Dynasty never displays
              email addresses publicly.
            </p>
          </FaqItem>

          <FaqItem question="What information is public?">
            <p>
              A: Only usernames are displayed
              publicly in:
            </p>
            <ul
              style={{
                margin: "0.5rem 0 0",
                paddingLeft: "1.25rem",
              }}
            >
              <li>Leaderboards</li>
              <li>League Activity</li>
              <li>Records</li>
              <li>MVP Awards</li>
              <li>Public Leagues</li>
              <li>Standings</li>
              <li>Member Lists</li>
            </ul>
          </FaqItem>

          <FaqItem question="Can league owners see my email address?">
            <p>
              A: No. League owners only see usernames
              and league-related information.
            </p>
          </FaqItem>

          <FaqItem question="Can administrators see my account?">
            <p>
              A: Administrators may access account
              information for support, moderation,
              security, fraud prevention, and
              platform management purposes.
            </p>
          </FaqItem>
        </FaqSection>

        <FaqSection title="Section 5: Moderation">
          <FaqItem question="Can a league be suspended?">
            <p>
              A: Yes. Saturday Dynasty
              administrators may suspend leagues
              that violate platform rules.
            </p>
          </FaqItem>

          <FaqItem question="Can a league be deleted?">
            <p>
              A: Yes. League owners and
              administrators may delete leagues
              according to platform policies.
            </p>
          </FaqItem>

          <FaqItem question="What happens if a league owner becomes inactive?">
            <p>
              A: Administrative action may be taken
              to preserve league integrity.
            </p>
          </FaqItem>

          <FaqItem question="Can I leave a league?">
            <p>
              A: Yes. Most leagues may be left at
              any time unless restricted by league
              settings.
            </p>
          </FaqItem>

          <FaqItem question="Can I participate in multiple leagues?">
            <p>
              A: Yes. Users may participate in
              multiple leagues. Ownership limits
              depend on subscription level.
            </p>
          </FaqItem>
        </FaqSection>

        <FaqSection title="Section 6: Official League">
          <FaqItem question="Are my Official Full Season Pick teams shared across all leagues?">
            <p>
              A: No. OFFICIAL FULL SEASON PICK
              2026 is separate from custom league
              selections.
            </p>
          </FaqItem>

          <FaqItem question="What makes OFFICIAL FULL SEASON PICK 2026 different?">
            <ul
              style={{
                margin: "0.5rem 0 0",
                paddingLeft: "1.25rem",
              }}
            >
              <li>Mandatory for all users</li>
              <li>Picks lock for the entire season</li>
              <li>
                Every account is automatically
                enrolled
              </li>
              <li>
                Official platform-wide competition
              </li>
              <li>Unlocks full platform access</li>
            </ul>
          </FaqItem>

          <FaqItem question="How often are standings updated?">
            <p>
              A: Standings update after official
              weekly score processing is completed.
            </p>
          </FaqItem>
        </FaqSection>

        <Card title="Platform Reminders">
          <div className="sd-stack sd-stack--sm">
            <p className="sd-text">
              🏆 OFFICIAL FULL SEASON PICK 2026 is
              mandatory for all members.
            </p>
            <p className="sd-text">
              🔒 Official picks are locked for the
              entire season.
            </p>
            <p className="sd-text">
              🔄 Standard leagues allow weekly team
              changes.
            </p>
            <p className="sd-text">
              📧 Email addresses are never displayed
              publicly.
            </p>
            <p className="sd-text">
              👤 Usernames are the only public
              identity shown throughout the platform.
            </p>
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
