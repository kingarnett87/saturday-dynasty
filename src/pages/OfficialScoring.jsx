import AppShell from "../components/layout/AppShell";
import OfficialScoringContent from "../components/OfficialScoringContent";
import { Card } from "../components/ui";

export default function OfficialScoring() {
  return (
    <AppShell>
      <div className="sd-stadium-panel sd-page--narrow">
        <Card title="Scoring System">
          <OfficialScoringContent />
        </Card>
      </div>
    </AppShell>
  );
}
