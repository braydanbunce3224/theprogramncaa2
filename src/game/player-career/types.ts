export type Pos = "PG" | "SG" | "SF" | "PF" | "C";
export type Skills = { shoot: number; finish: number; defense: number; iq: number };
export type Archetype = "Sharpshooter" | "Slasher" | "Lock Defender" | "Floor General" | "Two-Way Wing" | "Rim Protector";

export interface HsGame {
  week: number;
  opp: string;
  teamPts?: number;
  oppPts?: number;
  won?: boolean;
  min: number;
  pts: number;
  reb: number;
  ast: number;
  stl: number;
  blk: number;
  fgm: number;
  fga: number;
  tpm: number;
  tpa: number;
  ftm: number;
  fta: number;
  grade: string;
}

export interface RivalRecruit {
  id: string;
  first: string;
  last: string;
  pos: Pos;
  state: string;
  stars: number;
  ovr: number;
  rank: number;
  prevRank: number;
  ppg: number;
  rpg: number;
  apg: number;
}

export interface Offer {
  teamId: string;
  interest: number;
  role: "Immediate Starter" | "Sixth Man" | "Rotation" | "Developmental";
  nil: number;
  visited: boolean;
  committed: boolean;
}

export interface PlayerCareerState {
  version: 1;
  phase?: "hs" | "college";
  collegeYear?: number;
  collegePlayerId?: string | null;
  seed: number;
  first: string;
  last: string;
  highSchool?: string;
  leagueSchools?: string[];
  pos: Pos;
  height: number;
  homeState: string;
  archetype: Archetype;
  skills: Skills;
  ovr: number;
  stars: number;
  energy: number;
  week: number;
  rank: number;
  prevRank: number;
  games: HsGame[];
  rivals: RivalRecruit[];
  offers: Offer[];
  visitsLeft: number;
  committedTo: string | null;
  nilAgreed: number | null;
  totalNilEarned?: number;
  draftOutcome?: { drafted: boolean; round?: 1 | 2; pick?: number; proTeam: string; contract: string };
  messages?: { id: string; week: number; from: string; text: string; read?: boolean }[];
  stateChamp?: boolean;
  pointsLeft: number;
}

export const HS_WEEKS = 14;
export const START_BUDGET = 40;
export const BASE_SKILL = 52;
