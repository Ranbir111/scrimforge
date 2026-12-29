import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import fs from "fs";
import path from "path";

// Lightweight .env.local loader
const envPath = path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim();
    if (!process.env[key]) process.env[key] = val;
  }
}

const MONGODB_URI = process.env.MONGODB_URI;
if (!MONGODB_URI) {
  console.error("ERROR: MONGODB_URI is not set in .env.local or environment.");
  process.exit(1);
}

const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL || "admin@scrimforge.gg";
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD || "ChangeMe@Admin123";
const ADMIN_USERNAME = process.env.SEED_ADMIN_USERNAME || "scrimadmin";

const DEFAULT_PLACEMENTS = [
  { rank: 1, points: 12 },
  { rank: 2, points: 9 },
  { rank: 3, points: 8 },
  { rank: 4, points: 7 },
  { rank: 5, points: 6 },
  { rank: 6, points: 5 },
  { rank: 7, points: 4 },
  { rank: 8, points: 3 },
  { rank: 9, points: 2 },
  { rank: 10, points: 1 },
  { rank: 11, points: 0 },
  { rank: 12, points: 0 },
];

async function run() {
  await mongoose.connect(MONGODB_URI);
  const db = mongoose.connection.db;
  console.log("Connected to MongoDB:", db.databaseName);

  const now = new Date();
  const hash = (pw) => bcrypt.hashSync(pw, 10);

  // 1. Admin Account
  const usersCol = db.collection("users");
  let admin = await usersCol.findOne({ emailLower: ADMIN_EMAIL.toLowerCase() });
  if (!admin) {
    const res = await usersCol.insertOne({
      fullName: "SCRIMFORGE Administrator",
      username: ADMIN_USERNAME,
      usernameLower: ADMIN_USERNAME.toLowerCase(),
      email: ADMIN_EMAIL,
      emailLower: ADMIN_EMAIL.toLowerCase(),
      passwordHash: hash(ADMIN_PASSWORD),
      phone: "+977 9800000000",
      freeFireIgn: "SF_ADMIN",
      freeFireUid: "1000000001",
      profileImage: "",
      bio: "Official tournament administrator.",
      role: "admin",
      activeTeamId: null,
      emailVerified: true,
      tokenVersion: 0,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });
    admin = { _id: res.insertedId };
    console.log(`Created admin: ${ADMIN_EMAIL} (password: ${ADMIN_PASSWORD})`);
  } else {
    console.log(`Admin already exists: ${ADMIN_EMAIL}`);
  }

  // 2. Global Default Standard Scoring Config
  const configsCol = db.collection("scoringconfigurations");
  const existingDefault = await configsCol.findOne({ mode: "standard", isGlobalDefault: true });
  if (!existingDefault) {
    await configsCol.insertOne({
      name: "Standard Free Fire BR Scoring",
      mode: "standard",
      isGlobalDefault: true,
      placementPoints: DEFAULT_PLACEMENTS,
      killPointValue: 1,
      booyahBonus: 0,
      survivalBonus: 0,
      mvpBonus: 0,
      customBonuses: [],
      tieBreakers: ["totalPoints", "booyahs", "kills", "placementPoints", "bestPlacement"],
      rankedPositionsCount: 12,
      unrankedPoints: 0,
      description: "Official default Free Fire Battle Royale scoring table.",
      createdBy: admin._id,
      updatedBy: admin._id,
      createdAt: now,
      updatedAt: now,
    });
    console.log("Seeded default Standard Free Fire scoring configuration.");
  }

  // 3. Demo Custom Scoring Preset
  const existingCustom = await configsCol.findOne({ mode: "custom" });
  if (!existingCustom) {
    await configsCol.insertOne({
      name: "High-Kill Rush Scoring",
      mode: "custom",
      isGlobalDefault: false,
      placementPoints: [
        { rank: 1, points: 15 },
        { rank: 2, points: 12 },
        { rank: 3, points: 10 },
        { rank: 4, points: 8 },
        { rank: 5, points: 6 },
        { rank: 6, points: 4 },
        { rank: 7, points: 3 },
        { rank: 8, points: 2 },
        { rank: 9, points: 1 },
        { rank: 10, points: 0 },
      ],
      killPointValue: 2,
      booyahBonus: 3,
      survivalBonus: 1,
      mvpBonus: 2,
      customBonuses: [],
      tieBreakers: ["totalPoints", "kills", "booyahs", "placementPoints", "bestPlacement"],
      rankedPositionsCount: 10,
      unrankedPoints: 0,
      description: "Aggressive scoring mode rewarding eliminations with 2 pts/kill and +3 Booyah bonus.",
      createdBy: admin._id,
      updatedBy: admin._id,
      createdAt: now,
      updatedAt: now,
    });
    console.log("Seeded custom scoring preset.");
  }

  // 4. Sample Squads (2 eligible 4-player teams) for local testing
  const teamsCol = db.collection("teams");
  const sampleSquads = [
    {
      name: "Phoenix Esports",
      tag: "PHX",
      teamCode: "TM-PHX001",
      prefix: "phx",
      uidBase: 2000000100,
    },
    {
      name: "Vortex Gaming",
      tag: "VTX",
      teamCode: "TM-VTX001",
      prefix: "vtx",
      uidBase: 3000000100,
    },
  ];

  const createdSquads = [];
  for (const sq of sampleSquads) {
    let team = await teamsCol.findOne({ tagLower: sq.tag.toLowerCase() });
    if (!team) {
      const playerDocs = [];
      for (let i = 1; i <= 4; i++) {
        const uname = `${sq.prefix}_p${i}`;
        const email = `${uname}@scrimforge.dev`;
        let u = await usersCol.findOne({ usernameLower: uname });
        if (!u) {
          const uRes = await usersCol.insertOne({
            fullName: `${sq.name} Player ${i}`,
            username: uname,
            usernameLower: uname,
            email,
            emailLower: email,
            passwordHash: hash("Player@123"),
            phone: "+977 9811111111",
            freeFireIgn: `${sq.tag}xP${i}`,
            freeFireUid: String(sq.uidBase + i),
            profileImage: "",
            bio: "Competitive Free Fire squad member.",
            role: i === 1 ? "captain" : "player",
            activeTeamId: null,
            emailVerified: true,
            tokenVersion: 0,
            isActive: true,
            createdAt: now,
            updatedAt: now,
          });
          u = { _id: uRes.insertedId };
        }
        playerDocs.push(u._id);
      }

      const tRes = await teamsCol.insertOne({
        teamCode: sq.teamCode,
        name: sq.name,
        nameLower: sq.name.toLowerCase(),
        tag: sq.tag,
        tagLower: sq.tag.toLowerCase(),
        logo: "",
        description: `Official seeded squad for ${sq.name}.`,
        captainId: playerDocs[0],
        mainPlayers: playerDocs,
        substitutes: [],
        status: "active",
        stats: { matchesPlayed: 0, scrimsPlayed: 0, scrimsWon: 0, booyahs: 0, totalKills: 0, totalPoints: 0 },
        createdAt: now,
        updatedAt: now,
      });
      team = { _id: tRes.insertedId };
      await usersCol.updateMany(
        { _id: { $in: playerDocs } },
        { $set: { activeTeamId: team._id } }
      );
      console.log(`Seeded team ${sq.name} [${sq.tag}] (captain: ${sq.prefix}_p1 / Player@123)`);
    }
    createdSquads.push(team);
  }

  // 5. Sample Open Scrim
  const scrimsCol = db.collection("scrims");
  const matchesCol = db.collection("matches");
  let scrim = await scrimsCol.findOne({ scrimCode: "SC-OPEN01" });
  if (!scrim) {
    const scrimDate = new Date(Date.now() + 2 * 86400000);
    const deadline = new Date(Date.now() + 86400000);
    const sRes = await scrimsCol.insertOne({
      scrimCode: "SC-OPEN01",
      name: "Bermuda Pro Night Scrims",
      description: "High-intensity 3-match Free Fire Battle Royale scrim lobby open to verified 4-player squads.",
      game: "Free Fire",
      mode: "Battle Royale",
      map: "Bermuda",
      date: scrimDate,
      registrationDeadline: deadline,
      matchStartTime: "20:00",
      numberOfMatches: 3,
      minTeamSlots: 2,
      maxTeamSlots: 12,
      entryFee: 0,
      prizePool: 250,
      rules: "1. Mobile devices only.\n2. All 4 registered main players must be present.\n3. No teaming, bugs, or scripts.",
      status: "registration_open",
      startMode: "auto",
      requireApproval: true,
      scoringMode: "standard",
      scoringConfigSnapshot: {
        name: "Standard Free Fire BR Scoring",
        mode: "standard",
        placementPoints: DEFAULT_PLACEMENTS,
        killPointValue: 1,
        booyahBonus: 0,
        survivalBonus: 0,
        mvpBonus: 0,
        customBonuses: [],
        tieBreakers: ["totalPoints", "booyahs", "kills", "placementPoints", "bestPlacement"],
        rankedPositionsCount: 12,
        unrankedPoints: 0,
      },
      featured: true,
      bannerImage: "",
      createdBy: admin._id,
      createdAt: now,
      updatedAt: now,
    });
    for (let i = 1; i <= 3; i++) {
      await matchesCol.insertOne({
        scrimId: sRes.insertedId,
        matchNumber: i,
        name: `Match ${i}`,
        map: i === 2 ? "Purgatory" : "Bermuda",
        scheduledDate: scrimDate,
        scheduledTime: `20:${(i - 1) * 30 < 10 ? "00" : "30"}`,
        status: "scheduled",
        resultStatus: "none",
        currentVersion: 0,
        roomReleased: false,
        createdAt: now,
        updatedAt: now,
      });
    }
    console.log("Seeded sample open scrim: SC-OPEN01");
  }

  // 6. Welcome Announcement
  const annCol = db.collection("announcements");
  if ((await annCol.countDocuments()) === 0) {
    await annCol.insertOne({
      title: "Season 1 Scrims Are Live on SCRIMFORGE",
      content: "Create your 4-player squad, verify all Free Fire UIDs, and have your captain register for Bermuda Pro Night Scrims before slots fill up!",
      category: "tournament",
      pinned: true,
      published: true,
      createdBy: admin._id,
      publishedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    console.log("Seeded initial announcement.");
  }

  await mongoose.disconnect();
  console.log("Seed completed successfully.");
}

run().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});

