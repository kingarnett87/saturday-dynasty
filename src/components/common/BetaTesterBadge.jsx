import { Badge } from "../ui";

export default function BetaTesterBadge({
  className = "",
}) {
  return (
    <Badge
      variant="green"
      className={className}
    >
      Beta Tester
    </Badge>
  );
}
