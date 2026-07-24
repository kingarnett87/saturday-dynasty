const SEC = [
  "Alabama",
  "Arkansas",
  "Auburn",
  "Florida",
  "Georgia",
  "Kentucky",
  "LSU",
  "Mississippi State",
  "Missouri",
  "Oklahoma",
  "Ole Miss",
  "South Carolina",
  "Tennessee",
  "Texas",
  "Texas A&M",
  "Vanderbilt",
];

const BIGTEN = [
  "Illinois",
  "Indiana",
  "Iowa",
  "Maryland",
  "Michigan",
  "Michigan State",
  "Minnesota",
  "Nebraska",
  "Northwestern",
  "Ohio State",
  "Oregon",
  "Penn State",
  "Purdue",
  "Rutgers",
  "UCLA",
  "USC",
  "Washington",
  "Wisconsin",
];

const ACC = [
  "Boston College",
  "California",
  "Clemson",
  "Duke",
  "Florida State",
  "Georgia Tech",
  "Louisville",
  "Miami",
  "NC State",
  "North Carolina",
  "Pittsburgh",
  "SMU",
  "Stanford",
  "Syracuse",
  "Virginia",
  "Virginia Tech",
  "Wake Forest",
];

const BIG12 = [
  "Arizona",
  "Arizona State",
  "Baylor",
  "BYU",
  "Cincinnati",
  "Colorado",
  "Houston",
  "Iowa State",
  "Kansas",
  "Kansas State",
  "Oklahoma State",
  "TCU",
  "Texas Tech",
  "UCF",
  "Utah",
  "West Virginia",
];

const G5 = [
  "Air Force",
  "Akron",
  "App State",
  "Arkansas State",
  "Ball State",
  "Boise State",
  "Bowling Green",
  "Buffalo",
  "Charlotte",
  "Coastal Carolina",
  "Colorado State",
  "East Carolina",
  "Eastern Michigan",
  "FAU",
  "Fresno State",
  "Georgia Southern",
  "Georgia State",
  "Hawaii",
  "James Madison",
  "Jacksonville State",
  "Kent State",
  "Liberty",
  "Louisiana",
  "Louisiana Tech",
  "Marshall",
  "Memphis",
  "Miami (OH)",
  "Middle Tennessee",
  "Navy",
  "New Mexico",
  "New Mexico State",
  "North Texas",
  "Northern Illinois",
  "Ohio",
  "Old Dominion",
  "Rice",
  "Sam Houston",
  "San Diego State",
  "San Jose State",
  "South Alabama",
  "Southern Miss",
  "Temple",
  "Texas State",
  "Toledo",
  "Troy",
  "Tulane",
  "Tulsa",
  "UAB",
  "ULM",
  "UNLV",
  "UTEP",
  "UTSA",
  "Western Kentucky",
  "Western Michigan",
  "Wyoming",
  "Army",
  "UConn",
  "UMass",
];

const CONFERENCE_TEAMS = {
  SEC,
  BigTen: BIGTEN,
  ACC,
  Big12: BIG12,
  G5,
};

const ALL_FBS_TEAMS = [
  ...SEC,
  ...BIGTEN,
  ...ACC,
  ...BIG12,
  ...G5,
];

const TEAM_TO_CONFERENCE = ALL_FBS_TEAMS.reduce(
  (map, team) => {
    for (const [conference, teams] of Object.entries(
      CONFERENCE_TEAMS
    )) {
      if (teams.includes(team)) {
        map[team] = conference;
        return map;
      }
    }

    return map;
  },
  {}
);

const DEFAULT_RANKINGS = {
  Georgia: 1,
  "Ohio State": 2,
  Oregon: 3,
  Texas: 4,
  "Penn State": 5,
  Alabama: 6,
  "Notre Dame": 7,
  Clemson: 8,
  Miami: 9,
  LSU: 10,
  Oklahoma: 12,
  USC: 14,
  Auburn: 18,
  Florida: 21,
  Tennessee: 15,
  Michigan: 11,
  "Florida State": 13,
  "Texas Tech": 16,
  "Boise State": 22,
};

module.exports = {
  SEC,
  BIGTEN,
  ACC,
  BIG12,
  G5,
  CONFERENCE_TEAMS,
  ALL_FBS_TEAMS,
  TEAM_TO_CONFERENCE,
  DEFAULT_RANKINGS,
};
