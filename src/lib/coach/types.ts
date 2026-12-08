export type Side = "hit" | "pitch" | "catch" | "run" | "field" | "any";

export type Position = "hitter" | "pitcher" | "catcher" | "runner" | "two-way";

export type AgeBand = "youth" | "hs" | "college" | "pro";

export type Locale = "en" | "zh-Hant";

export type Venue = "field" | "cage" | "gym" | "home" | "hotel";

export type GymAccess = "yes" | "no" | "already" | "unknown";

export type RegionId = "hk" | "tw" | "jp" | "kr" | "us" | "ca" | "latam" | "eu" | "me" | "sea" | "cn" | "au" | "other";

export type Profile = {
  position: Position;
  ageBand: AgeBand;
  pain: number;
  daysToGame: number;
  /** App language. English is the standard. */
  locale?: Locale;
  /** Minutes the athlete actually has, including any trip. */
  minutes?: number;
  venue?: Venue;
  gym?: GymAccess;
  region?: RegionId;
  /** Local hour 0–23. Null means the clock is not set, so late-night and heat cuts stay off. */
  hour?: number | null;
  /** Desk analysis. Local never calls Grok. Private uses the server key. */
  deskForm?: "local" | "private";
};

export const DEFAULT_PROFILE: Profile = {
  position: "hitter",
  ageBand: "hs",
  pain: 0,
  daysToGame: 3,
  locale: "en",
  minutes: 75,
  venue: "field",
  gym: "unknown",
  region: "hk",
  hour: null,
  deskForm: "private",
};

export type TabId = "desk" | "plan" | "film" | "quiz" | "library";

export type Reading = {
  id: string;
  name: string;
  value: number;
  unit: string;
  tag: "good" | "watch" | "info";
  note: string;
  from: "earlier" | "now";
};

export type DeficitId =
  | "pain"
  | "recovery"
  | "pregame"
  | "eve"
  | "decision"
  | "contact"
  | "attack"
  | "power"
  | "pop"
  | "speed"
  | "pitcher-power"
  | "maintain"
  | "need-split";

export type SessionBlock = {
  title: string;
  lines: string[];
};

export type SessionCard = {
  deficit: DeficitId;
  title: string;
  why: string;
  blocks: SessionBlock[];
  after: string[];
  health: string[];
  tomorrow: string;
  need: string[];
  held: string[] | null;
  medBall: "hitter" | "pitcher" | "none";
};

export type CoachReply = {
  kind: "plan" | "library" | "chat";
  prose: string;
  card: SessionCard | null;
  readings: Reading[];
  memoryNote: string | null;
};
