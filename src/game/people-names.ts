import { pick, type Rng } from "./rng";

export const FIRST_NAMES = [
  "Aiden","Amari","Andre","Anthony","Ashton","Austin","Avery","Bennett","Brandon","Braylon",
  "Brooks","Caleb","Cam","Cameron","Carter","Cedric","Chris","Cole","Colin","Conrad",
  "Cooper","Darius","Davion","Declan","DeShawn","Devin","Dominic","Donovan","Drew","Dorian",
  "Elias","Eli","Emmett","Ezra","Finn","Gabriel","Grant","Grayson","Hassan","Henry",
  "Isaiah","Ivan","Jace","Jackson","Jalen","Jamal","James","Jasper","Jayden","Jaylen",
  "Jeremiah","Jonah","Jordan","Julian","Kai","Kameron","Keegan","Kellan","Khalil","Kobe",
  "Landon","Langston","Leo","Liam","Luca","Malachi","Malik","Marcus","Mateo","Micah",
  "Miles","Milo","Mitchell","Nasir","Nathan","Nico","Noah","Nolan","Omar","Owen",
  "Parker","Patrick","Quincy","Rafael","Reece","Riley","Roman","Ryan","Samir","Sawyer",
  "Sean","Silas","Simeon","Solomon","Theo","Tobias","Trent","Tyler","Victor","Wesley",
  "Xavier","Zion","Zane","Andres","Diego","Luis","Sergio","Tomas","Enzo","Rocco",
  "Aaron","Abel","Abram","Adam","Adrian","Alan","Albert","Alec","Alex","Alfred",
  "Amos","Andrew","Angelo","Archie","Ari","Arlo","Arthur","Asher","August","Axel",
  "Barry","Beau","Blake","Brady","Brent","Brett","Brian","Bruce","Byron","Cade",
  "Calvin","Carl","Carlos","Casey","Chad","Chance","Charles","Chase","Clark","Clay",
  "Cliff","Cody","Colby","Corey","Craig","Curtis","Dale","Damon","Daniel","Danny",
  "Darren","Darryl","David","Dean","Dennis","Derek","Derrick","Desmond","Dexter","Dirk",
  "Donald","Douglas","Drake","Duane","Duncan","Dustin","Earl","Eddie","Edgar","Edwin",
  "Elliot","Eric","Ernest","Ethan","Eugene","Evan","Felix","Floyd","Frank","Fred",
  "Garrett","Gary","Gene","George","Gerald","Glen","Gordon","Graham","Greg","Guy",
  "Harold","Harvey","Hector","Hugo","Ian","Isaac","Jack","Jake","Jared","Jason",
  "Jeff","Jeremy","Jerry","Jesse","Jim","Joe","Joel","John","Johnny","Jose",
  "Joseph","Josh","Juan","Justin","Keith","Kenneth","Kenny","Kevin","Kirk","Kyle",
  "Lance","Larry","Lawrence","Leon","Leonard","Leroy","Lester","Lloyd","Logan","Louis",
  "Luke","Manuel","Marc","Mark","Marshall","Martin","Marvin","Matt","Maurice","Max",
  "Melvin","Michael","Mike","Milton","Morris","Neil","Nelson","Nick","Norman","Oscar",
  "Otto","Paul","Pedro","Peter","Philip","Preston","Ralph","Randy","Ray","Raymond",
  "Reginald","Richard","Rick","Ricky","Robert","Roberto","Rodney","Roger","Roland","Ron",
  "Ronald","Roy","Ruben","Russell","Salvador","Samuel","Scott","Shane","Shawn","Stanley",
  "Stephen","Steve","Steven","Stuart","Terrence","Terry","Theodore","Thomas","Tim","Timothy",
  "Todd","Tom","Tommy","Tony","Travis","Troy","Vernon","Vincent","Walter","Warren",
  "Wayne","Wendell","Will","William","Willie","Zachary"
];

export const LAST_NAMES = [
  "Adams","Allen","Alvarez","Anderson","Bailey","Barnes","Bennett","Bishop","Boyd","Brooks",
  "Brown","Bryant","Burke","Butler","Campbell","Carter","Castillo","Clark","Cole","Collins",
  "Cooper","Cox","Cruz","Daniels","Davis","Diaz","Dixon","Edwards","Ellis","Evans",
  "Flores","Ford","Foster","Garcia","Gibson","Gomez","Gonzalez","Grant","Gray","Green",
  "Griffin","Hall","Harris","Hayes","Henderson","Hernandez","Hill","Howard","Hughes","Hunt",
  "Ingram","Jackson","James","Jenkins","Johnson","Jones","Jordan","Kelly","Kim","King",
  "Knight","Lane","Lee","Lewis","Lopez","Marshall","Martin","Martinez","Mason","Matthews",
  "Miller","Mitchell","Moore","Morales","Morgan","Morris","Murphy","Myers","Nelson","Nguyen",
  "Ortiz","Owens","Parker","Patel","Perez","Perry","Peterson","Phillips","Porter","Powell",
  "Price","Ramirez","Reed","Reyes","Reynolds","Richardson","Rivera","Roberts","Robinson","Rogers",
  "Ross","Russell","Sanchez","Sanders","Scott","Simmons","Singh","Smith","Stewart","Sullivan",
  "Taylor","Thomas","Thompson","Torres","Turner","Walker","Wallace","Ward","Washington","Watson",
  "Wells","West","White","Williams","Wilson","Wood","Wright","Young","Vaughn","Hodge",
  "Abbott","Acosta","Adkins","Aguilar","Alexander","Alford","Andrews","Armstrong","Arnold","Atkins",
  "Austin","Ayers","Baker","Ball","Banks","Barber","Barker","Barrett","Barton","Bass",
  "Bates","Beck","Bell","Berry","Black","Blair","Blake","Boone","Bowen","Bowman",
  "Boyce","Brady","Brewer","Bridges","Briggs","Brock","Bryan","Burgess","Burns","Burton",
  "Bush","Caldwell","Cannon","Carlson","Carpenter","Carr","Carson","Chambers","Chandler","Chapman",
  "Christensen","Church","Cobb","Coffey","Cohen","Conner","Conrad","Conway","Cook","Copeland",
  "Cortez","Craig","Crawford","Cross","Cummings","Cunningham","Curry","Curtis","Dalton","Daniel",
  "Davidson","Dawson","Day","Dean","Decker","Delgado","Dennis","Dillon","Douglas","Doyle",
  "Drake","Dudley","Duffy","Duncan","Dunn","Durham","Dyer","Eaton","Elliott","Erickson",
  "Estrada","Farmer","Faulkner","Ferguson","Fernandez","Fields","Fischer","Fisher","Fitzgerald","Fleming",
  "Fletcher","Floyd","Flynn","Foley","Forbes","Francis","Franklin","Frazier","Freeman","French",
  "Fuller","Gallagher","Gardner","Garner","Garrett","George","Gibbs","Gilbert","Giles","Gill",
  "Glover","Golden","Goodman","Goodwin","Gordon","Gould","Graham","Graves","Greene","Greer",
  "Gregory","Gross","Guerrero","Gutierrez","Hale","Hammond","Hampton","Hansen","Hanson","Hardy",
  "Harmon","Harper","Harrington","Hart","Hartman","Harvey","Hawkins","Haynes","Heath","Hebert",
  "Hendricks","Henry","Hensley","Herman","Herrera","Hester","Hickman","Higgins","Hines","Hinton",
  "Hobbs","Hoffman","Holland","Holloway","Holmes","Holt","Hood","Hoover","Hopkins","Horn",
  "Horton","House","Houston","Howell","Hubbard","Hudson","Huff","Huffman","Humphrey","Hurley",
  "Hutchinson","Jacobs","Jefferson","Jensen","Jimenez","Johns","Johnston","Joyce","Kane","Kaufman",
  "Keith","Keller","Kennedy","Kent","Kerr","Key","Kirby","Kirk","Klein","Knox",
  "Koch","Kramer","Lamb","Lambert","Lancaster","Landry","Larson","Lawson","Leach","Leonard",
  "Lester","Levine","Lindsey","Little","Lloyd","Logan","Long","Love","Lowe","Lucas",
  "Lynch","Lyons","MacDonald","Mack","Madden","Maldonado","Malone","Mann","Manning","Marks",
  "Marsh","Massey","Mathews","Maxwell","May","Mayer","Mayo","McBride","McCarthy","McCormick",
  "McCoy","McDaniel","McDonald","McGee","McGuire","McIntosh","McKay","McKenzie","McKinney","McLaughlin",
  "McLean","McMahon","McMillan","Meadows","Medina","Melton","Mendez","Mendoza","Meyer","Miles",
  "Mills","Miranda","Monroe","Montgomery","Moody","Moon","Mooney","Moran","Moreno","Morton",
  "Moses","Moss","Mueller","Mullins","Munoz","Murray","Nash","Navarro","Neal","Newman",
  "Newton","Nichols","Nixon","Noble","Nolan","Norman","Norris","Norton","Nunez","O'Brien",
  "O'Connor","O'Donnell","O'Neal","Oliver","Olsen","Olson","Ortega","Osborne","Owen","Pace",
  "Pacheco","Padilla","Page","Palmer","Park","Parks","Parrish","Parsons","Patrick","Patterson",
  "Patton","Paul","Payne","Pearson","Peck","Pena","Pennington","Perkins","Peters","Phelps",
  "Pierce","Pittman","Poole","Pope","Potter","Powers","Pratt","Preston","Prince","Pugh",
  "Quinn","Ramos","Ramsey","Randall","Randolph","Rasmussen","Ray","Raymond","Reeves","Reid",
  "Reilly","Rhodes","Rice","Richards","Riley","Rios","Rivas","Robbins","Roberson","Robertson",
  "Rocha","Rodgers","Rodriguez","Rollins","Roman","Romero","Rose","Rowe","Roy","Ruiz",
  "Rush","Ryan","Salazar","Sampson","Santos","Saunders","Savage","Sawyer","Schmitt","Schneider",
  "Schroeder","Schultz","Schwartz","Sharp","Shaw","Shelton","Shepard","Sherman","Shields","Short",
  "Silva","Simon","Simpson","Sims","Skinner","Sloan","Small","Sparks","Spears","Spencer",
  "Stanley","Stanton","Stark","Steele","Stein","Stephens","Stevens","Stevenson","Stone","Stout",
  "Strickland","Strong","Suarez","Summers","Sutton","Swanson","Sweeney","Tate","Terry","Thornton",
  "Todd","Townsend","Tran","Tucker","Tyler","Underwood","Valdez","Valentine","Vance","Vargas",
  "Vasquez","Vaughan","Vega","Velasquez","Vincent","Wade","Wagner","Walters","Walton","Warner",
  "Warren","Waters","Watkins","Weaver","Webb","Weber","Webster","Weeks","Weiss","Welch",
  "Wheeler","Whitaker","Wilcox","Wiley","Wilkins","Wilkinson","Williamson","Willis","Winters","Wise",
  "Witt","Wolfe","Wong","Woods","Woodward","Wooten","Wyatt","Yates","York","Zimmerman"
];

function lastStem(last: string) {
  return last.toLowerCase().replace(/\s+(jr|sr|ii|iii|iv|v)$/g, "").replace(/\d+$/g, "").trim();
}

function lastTaken(used: Set<string>, last: string) {
  const want = lastStem(last);
  for (const key of used) {
    const rest = key.split(" ").slice(1).join(" ");
    if (rest && lastStem(rest) === want) return true;
  }
  return false;
}

/** A last name that is not already on this roster. */
export function distinctLast(rng: Rng, last: string, taken: Set<string>): string {
  if (!taken.has(lastStem(last))) return last;
  for (let i = 0; i < 40; i++) {
    const next = pick(rng, LAST_NAMES);
    if (!taken.has(lastStem(next))) return next;
  }
  return `${pick(rng, LAST_NAMES)}-${pick(rng, LAST_NAMES)}`;
}

export function lastStems(names: { last: string }[]): Set<string> {
  return new Set(names.map((p) => lastStem(p.last)));
}


/** Every live name in the world: players, recruits, walk-ons, portal, head coaches. */
export function activeNameSet(state: {
  players?: { first?: string; last?: string }[];
  recruits?: { first?: string; last?: string }[];
  teams?: Record<string, { coachName?: string }>;
  portal?: { transfers?: { first?: string; last?: string }[] } | null;
  identity?: { first?: string; last?: string };
}): Set<string> {
  const used = new Set<string>();
  const add = (first?: string, last?: string) => {
    const key = `${first ?? ""} ${last ?? ""}`.trim().toLowerCase();
    if (key && key !== "staff") used.add(key);
  };
  for (const pl of state.players ?? []) add(pl.first, pl.last);
  for (const r of state.recruits ?? []) add(r.first, r.last);
  for (const t of state.portal?.transfers ?? []) add(t.first, t.last);
  for (const t of Object.values(state.teams ?? {})) {
    if (t.coachName && t.coachName !== "Staff") used.add(t.coachName.trim().toLowerCase());
  }
  if (state.identity?.first && state.identity?.last) add(state.identity.first, state.identity.last);
  return used;
}

export function randomPersonName(rng: Rng, used?: Set<string>, uniqueLast = false, teamLasts?: Set<string>): { first: string; last: string } {
  // uniqueLast is per team. `used` stays the league-wide full-name set.
  const lasts = teamLasts ?? (uniqueLast ? used : undefined);
  for (let i = 0; i < 200; i++) {
    const first = pick(rng, FIRST_NAMES);
    let last = pick(rng, LAST_NAMES);
    const roll = rng();
    if (roll < 0.06) last = `${last} Jr`;
    else if (roll < 0.09) last = `${last} III`;
    const key = `${first} ${last}`.toLowerCase();
    if (used?.has(key)) continue;
    if (lasts && lastTaken(lasts, last)) continue;
    used?.add(key);
    teamLasts?.add(key);
    return { first, last };
  }
  let first = pick(rng, FIRST_NAMES);
  let last = pick(rng, LAST_NAMES);
  if (rng() < 0.03) last = `${last}-${pick(rng, LAST_NAMES)}`;
  let guard = 0;
  while (used?.has(`${first} ${last}`.toLowerCase()) && guard++ < 24) {
    first = pick(rng, FIRST_NAMES);
    last = `${pick(rng, LAST_NAMES)}-${pick(rng, LAST_NAMES)}-${guard}`;
  }
  if (uniqueLast && used && lastTaken(used, last)) last = `${last}-${pick(rng, ["Jr", "II", "III", "IV"])}`;
  used?.add(`${first} ${last}`.toLowerCase());
  return { first, last };
}

export function randomIntlName(rng: Rng, used?: Set<string>, country?: string): { first: string; last: string } {
  const table: Record<string, { first: string[]; last: string[] }> = {
    AU: { first: ["Dyson", "Josh", "Isaac", "Lachlan"], last: ["Wright", "Clarke", "Walsh", "Nguyen"] },
    ES: { first: ["Pau", "Sergi", "Hugo", "Alex"], last: ["Garcia", "Lopez", "Ruiz", "Navarro"] },
    FR: { first: ["Theo", "Mathis", "Leo", "Enzo"], last: ["Martin", "Bernard", "Petit", "Moreau"] },
    CA: { first: ["Liam", "Nate", "Owen", "Jamal"], last: ["Roy", "Tremblay", "Walker", "Singh"] },
    NG: { first: ["Chidi", "Emeka", "Tunde", "Ifeanyi"], last: ["Okafor", "Adeyemi", "Nwosu", "Balogun"] },
    SN: { first: ["Mamadou", "Cheikh", "Ibrahima"], last: ["Diop", "Ndiaye", "Fall", "Sarr"] },
    LT: { first: ["Domantas", "Jonas", "Marius"], last: ["Jankauskas", "Kazlauskas", "Petrauskas"] },
    GR: { first: ["Nikos", "Giannis", "Kostas"], last: ["Papadopoulos", "Nikolaou", "Georgiou"] },
    DE: { first: ["Lukas", "Jonas", "Felix"], last: ["Mueller", "Schmidt", "Wagner"] },
    HR: { first: ["Luka", "Ivan", "Mateo"], last: ["Horvat", "Kovac", "Bogdan"] },
    RS: { first: ["Nikola", "Stefan", "Marko"], last: ["Jovanovic", "Nikolic", "Petrovic"] },
    BR: { first: ["Lucas", "Pedro", "Rafael"], last: ["Silva", "Santos", "Oliveira"] },
  };
  const pack = (country && table[country]) || table.AU!;
  for (let i = 0; i < 16; i++) {
    const first = pick(rng, pack.first);
    const last = pick(rng, pack.last);
    const key = `${first} ${last}`.toLowerCase();
    if (!used || !used.has(key)) {
      used?.add(key);
      return { first, last };
    }
  }
  return randomPersonName(rng, used);
}
