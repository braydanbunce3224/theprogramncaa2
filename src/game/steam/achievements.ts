/**
 * Steam achievement definitions.
 * IDs must match the ones you create in the Steamworks partner site.
 * Use 480 (Spacewar) for testing.
 */
export interface AchievementDef {
  id: string;
  name: string;
  description: string;
  hidden: boolean;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: "FIRST_WIN", name: "First Win", description: "Win your first game.", hidden: false },
  { id: "FIRST_CONF_TITLE", name: "Conference Champ", description: "Win your first conference title.", hidden: false },
  { id: "FIRST_NCAA_BID", name: "Tournament Bound", description: "Earn your first NCAA Tournament bid.", hidden: false },
  { id: "SWEET_16", name: "Sweet 16", description: "Reach the Sweet 16.", hidden: false },
  { id: "FINAL_FOUR", name: "Final Four", description: "Reach the Final Four.", hidden: false },
  { id: "NATIONAL_TITLE", name: "National Champion", description: "Win the national title.", hidden: false },
  { id: "RIVAL_10", name: "Rivalry Dominator", description: "Beat your rival 10 times.", hidden: false },
  { id: "TITLE_UNDER_55", name: "Giant Killer", description: "Win a title at a school rated under 55.", hidden: false },
  { id: "WINS_100", name: "Century", description: "Reach 100 career wins.", hidden: false },
  { id: "WINS_500", name: "Hall of Fame", description: "Reach 500 career wins.", hidden: false },
  { id: "WINS_1000", name: "Legend", description: "Reach 1,000 career wins.", hidden: false },
  { id: "SEASONS_10", name: "Veteran", description: "Coach 10 seasons.", hidden: false },
  { id: "SEASONS_50", name: "Lifer", description: "Coach 50 seasons.", hidden: false },
  { id: "SEASONS_100", name: "Immortal", description: "Coach 100 seasons.", hidden: false },
  { id: "FIVE_STAR", name: "Blue Chip", description: "Sign a 5-star recruit.", hidden: false },
  { id: "NBA_LOTTERY", name: "Lottery Bound", description: "Send a player to the NBA lottery.", hidden: false },
  { id: "SURVIVE_TARGET", name: "Barely Alive", description: "Survive a season below your contract's win target.", hidden: true },
  { id: "FIRST_LOSS", name: "Welcome to the Job", description: "Lose your first game.", hidden: false },
  { id: "UNDEFEATED", name: "Perfect Season", description: "Finish a season undefeated.", hidden: false },
  { id: "UPSET_KING", name: "Upset King", description: "Beat a team ranked 20+ spots higher.", hidden: false },
  { id: "RECRUIT_STREAK", name: "Hot Hand", description: "Sign three 4-star or better recruits in one class.", hidden: false },
  { id: "COACH_OF_YEAR", name: "Coach of the Year", description: "Win Coach of the Year.", hidden: false },
  { id: "PLAYER_OF_YEAR", name: "Player of the Year", description: "Have a player win Player of the Year.", hidden: false },
  { id: "TOURNAMENT_SWEEP", name: "Bracket Buster", description: "Win the conference tournament and the national title in the same season.", hidden: false },
  { id: "RIVAL_STREAK", name: "Rivalry Streak", description: "Beat your rival 5 times in a row.", hidden: false },
  { id: "LOW_MAJOR_TITLE", name: "Cinderella", description: "Win a national title as a mid-major.", hidden: false },
  { id: "DRAFT_NIGHT", name: "Draft Night", description: "Have a player selected in the NBA Draft.", hidden: false },
  { id: "SEASON_30", name: "Three Decades", description: "Coach 30 seasons.", hidden: false },
  { id: "WINS_250", name: "Milestone", description: "Reach 250 career wins.", hidden: false },
  { id: "HIDDEN_SURVIVAL", name: "Contract Survival", description: "Finished a season under the win target and kept the job.", hidden: true },
];

export const ACHIEVEMENT_IDS = ACHIEVEMENTS.map((a) => a.id);
