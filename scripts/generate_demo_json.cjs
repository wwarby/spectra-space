const fs = require("fs");
const path = require("path");

const rootPath = "/Users/demo-user";

function createDir(name, parentPath) {
  const dirPath = parentPath === "/" ? `/${name}` : `${parentPath}/${name}`;
  return {
    name,
    path: dirPath,
    is_dir: true,
    file_type: "Other",
    children: []
  };
}

function createFile(name, size, fileType, parentPath) {
  const filePath = parentPath === "/" ? `/${name}` : `${parentPath}/${name}`;
  return {
    name,
    path: filePath,
    is_dir: false,
    size,
    file_type: fileType
  };
}

const root = createDir("demo-user", "/Users");
// Override root path to match expectations
root.path = rootPath;

// --- 1. DOWNLOADS (exactly 150 files, representative sizes, no single file dwarfing the rest) ---
const downloads = createDir("Downloads", rootPath);
root.children.push(downloads);

const downloadTemplates = [
  // Applications / Installers
  { name: "Slack-4.38.1-macOS-arm64.dmg", type: "Archive", min: 110, max: 135 },
  { name: "VSCode-darwin-universal.zip", type: "Archive", min: 190, max: 215 },
  { name: "Docker-Desktop-4.28.0.dmg", type: "Archive", min: 620, max: 680 },
  { name: "node-v20.11.1-arm64.pkg", type: "Archive", min: 38, max: 45 },
  { name: "Figma-Desktop-116.15.4.dmg", type: "Archive", min: 90, max: 110 },
  { name: "zoomusInstaller-arm64.pkg", type: "Archive", min: 52, max: 60 },
  { name: "Postman-v10.22.0.dmg", type: "Archive", min: 140, max: 165 },
  { name: "mongodb-compass-1.42.0-darwin.dmg", type: "Archive", min: 125, max: 140 },
  { name: "googlechrome-stable.dmg", type: "Archive", min: 95, max: 105 },
  { name: "SpotifyInstaller.dmg", type: "Archive", min: 28, max: 35 },
  { name: "Steam.dmg", type: "Archive", min: 42, max: 48 },
  { name: "OBS-Studio-30.0.2.dmg", type: "Archive", min: 135, max: 150 },
  { name: "vlc-3.0.20-arm64.dmg", type: "Archive", min: 48, max: 55 },
  { name: "Brave-Browser-arm64.dmg", type: "Archive", min: 98, max: 108 },
  { name: "DBeaver-23.3.0.dmg", type: "Archive", min: 112, max: 122 },
  { name: "Transmit_5.9.2.zip", type: "Archive", min: 32, max: 38 },
  { name: "iTerm2-3_4_23.zip", type: "Archive", min: 22, max: 28 },
  { name: "sourcetree_4.2.4.zip", type: "Archive", min: 65, max: 75 },
  { name: "discord.dmg", type: "Archive", min: 78, max: 88 },
  { name: "notion-setup.dmg", type: "Archive", min: 82, max: 92 },
  { name: "macOS_Sonoma_14.4_Beta.dmg", type: "Archive", min: 820, max: 910 }, // Big but under 1GB so it doesn't dominate

  // Media
  { name: "family_vacation_june_2025.mov", type: "Video", min: 750, max: 850 },
  { name: "podcast_interview_uncompressed.wav", type: "Audio", min: 420, max: 480 },
  { name: "database_backup_2026_01.zip", type: "Archive", min: 580, max: 640 },
  { name: "raw_footage_intro.mov", type: "Video", min: 710, max: 790 },
  { name: "Screen_Recording_UI_Flow.mov", type: "Video", min: 320, max: 380 },
  { name: "audiobook_chapter_1.mp3", type: "Audio", min: 85, max: 110 },
  { name: "audiobook_chapter_2.mp3", type: "Audio", min: 90, max: 115 },
  { name: "concert_rehearsal.wav", type: "Audio", min: 280, max: 340 },
  { name: "high_res_render_output.tiff", type: "Image", min: 45, max: 65 },

  // Documents
  { name: "JavaScript_The_Good_Parts.pdf", type: "Document", min: 8, max: 14 },
  { name: "React_Design_Patterns.epub", type: "Document", min: 6, max: 12 },
  { name: "Monthly_Report_May.xlsx", type: "Document", min: 4, max: 8 },
  { name: "Employment_Contract_Draft.docx", type: "Document", min: 2, max: 4 },
  { name: "W-9_Form_2025.pdf", type: "Document", min: 1, max: 3 },
  { name: "Flight_Itinerary_JFK.pdf", type: "Document", min: 1, max: 2 },
  { name: "Hotel_Booking_Confirmation.pdf", type: "Document", min: 1, max: 2 },
  { name: "Mobile_App_Spec_Draft.docx", type: "Document", min: 3, max: 6 }
];

// Generate exactly 150 files for Downloads
for (let i = 0; i < 150; i++) {
  const template = downloadTemplates[i % downloadTemplates.length];
  const sizeMb = Math.random() * (template.max - template.min) + template.min;
  const sizeBytes = Math.floor(sizeMb * 1024 * 1024);
  const nameParts = template.name.split(".");
  const ext = nameParts.pop();
  const base = nameParts.join(".");
  const fileName = i < downloadTemplates.length ? template.name : `${base}_copy_${i - downloadTemplates.length + 1}.${ext}`;
  downloads.children.push(createFile(fileName, sizeBytes, template.type, downloads.path));
}

// --- 2. DESKTOP (about 120 files) ---
const desktop = createDir("Desktop", rootPath);
root.children.push(desktop);

const oldScreenshots = createDir("Old Screenshots", desktop.path);
desktop.children.push(oldScreenshots);
for (let i = 1; i <= 40; i++) {
  const size = Math.floor(Math.random() * 6 * 1024 * 1024) + 800 * 1024; // 800KB to 6.8MB
  const day = String(Math.floor(Math.random() * 28) + 1).padStart(2, "0");
  const hour = String(Math.floor(Math.random() * 12) + 1).padStart(2, "0");
  const min = String(Math.floor(Math.random() * 60)).padStart(2, "0");
  const sec = String(Math.floor(Math.random() * 60)).padStart(2, "0");
  const name = `Screenshot 2026-05-${day} at ${hour}.${min}.${sec} PM.png`;
  oldScreenshots.children.push(createFile(name, size, "Image", oldScreenshots.path));
}

const drafts = createDir("Drafts", desktop.path);
desktop.children.push(drafts);
const draftFiles = [
  { name: "Presentation_draft_v1.pptx", type: "Document", size: 14 },
  { name: "Presentation_draft_v2.pptx", type: "Document", size: 18 },
  { name: "invoice_draft_june.xlsx", type: "Document", size: 2 },
  { name: "memo_notes.txt", type: "Document", size: 0.1 },
  { name: "logo_sketch.png", type: "Image", size: 3.5 },
  { name: "feedback_form.pdf", type: "Document", size: 1.2 },
  { name: "project_timeline.xlsx", type: "Document", size: 4.8 },
  { name: "todo_list.md", type: "Document", size: 0.05 }
];
draftFiles.forEach(f => {
  drafts.children.push(createFile(f.name, Math.floor(f.size * 1024 * 1024), f.type, drafts.path));
});

// ~72 other files directly on Desktop
const desktopExtensions = [
  { ext: "pdf", type: "Document", size: 2.5 },
  { ext: "docx", type: "Document", size: 1.8 },
  { ext: "png", type: "Image", size: 3.2 },
  { ext: "jpg", type: "Image", size: 4.1 },
  { ext: "zip", type: "Archive", size: 15 },
  { ext: "txt", type: "Document", size: 0.02 }
];
for (let i = 1; i <= 72; i++) {
  const extInfo = desktopExtensions[i % desktopExtensions.length];
  const size = Math.floor((Math.random() * extInfo.size + 0.1) * 1024 * 1024);
  const name = `desktop_item_${i}.${extInfo.ext}`;
  desktop.children.push(createFile(name, size, extInfo.type, desktop.path));
}

// --- 3. DOCUMENTS (~1,500 files) ---
const documents = createDir("Documents", rootPath);
root.children.push(documents);

const work = createDir("Work", documents.path);
documents.children.push(work);

// Work/Invoices (400 files)
const invoices = createDir("Invoices", work.path);
work.children.push(invoices);
for (let i = 1; i <= 400; i++) {
  const size = Math.floor(Math.random() * 250 * 1024) + 45 * 1024; // 45KB - 295KB
  const name = `Invoice-2025-${String(i).padStart(3, "0")}.pdf`;
  invoices.children.push(createFile(name, size, "Document", invoices.path));
}

// Work/Contracts (80 files)
const contracts = createDir("Contracts", work.path);
work.children.push(contracts);
const clientNames = ["AcmeCorp", "Hooli", "StarkIndustries", "WayneEnterprises", "Initech", "Soylent", "Umbrella", "Cyberdyne"];
for (let i = 1; i <= 80; i++) {
  const client = clientNames[i % clientNames.length];
  const size = Math.floor(Math.random() * 4 * 1024 * 1024) + 300 * 1024; // 300KB - 4.3MB
  const isDocx = Math.random() > 0.5;
  const name = `NDA_${client}_Executed_${2024 + (i % 3)}.${isDocx ? "docx" : "pdf"}`;
  contracts.children.push(createFile(name, size, "Document", contracts.path));
}

// Work/Reports (120 files)
const reports = createDir("Reports", work.path);
work.children.push(reports);
for (let i = 1; i <= 120; i++) {
  const size = Math.floor(Math.random() * 12 * 1024 * 1024) + 100 * 1024; // 100KB - 12.1MB
  const isXlsx = Math.random() > 0.4;
  const name = `Q${(i % 4) + 1}_Financial_Status_Report_v${i % 5}.${isXlsx ? "xlsx" : "csv"}`;
  reports.children.push(createFile(name, size, "Document", reports.path));
}

// Work/Presentations (50 files)
const presentations = createDir("Presentations", work.path);
work.children.push(presentations);
for (let i = 1; i <= 50; i++) {
  const size = Math.floor(Math.random() * 45 * 1024 * 1024) + 2 * 1024 * 1024; // 2MB - 47MB
  const isKey = Math.random() > 0.5;
  const name = `Investor_Pitch_Deck_${clientNames[i % clientNames.length]}_v${i % 4}.${isKey ? "key" : "pptx"}`;
  presentations.children.push(createFile(name, size, "Document", presentations.path));
}

// Personal (~600 files)
const personal = createDir("Personal", documents.path);
documents.children.push(personal);

// Personal/Taxes (150 files)
const taxes = createDir("Taxes", personal.path);
personal.children.push(taxes);
for (let i = 1; i <= 150; i++) {
  const size = Math.floor(Math.random() * 5 * 1024 * 1024) + 120 * 1024; // 120KB - 5.1MB
  const year = 2010 + (i % 16);
  const name = `1040_Tax_Return_${year}_Form_${i}.pdf`;
  taxes.children.push(createFile(name, size, "Document", taxes.path));
}

// Personal/Receipts (300 files)
const receipts = createDir("Receipts", personal.path);
personal.children.push(receipts);
const merchants = ["Amazon", "AppleStore", "Uber", "Lyft", "Starbucks", "BestBuy", "HomeDepot", "Target", "Costco"];
for (let i = 1; i <= 300; i++) {
  const size = Math.floor(Math.random() * 800 * 1024) + 30 * 1024; // 30KB - 830KB
  const merchant = merchants[i % merchants.length];
  const isImg = Math.random() > 0.6;
  const name = `Receipt_${merchant}_2025_INV-${4923 + i}.${isImg ? "jpg" : "pdf"}`;
  receipts.children.push(createFile(name, size, isImg ? "Image" : "Document", receipts.path));
}

// Personal/Scans (150 files)
const scans = createDir("Scans", personal.path);
personal.children.push(scans);
for (let i = 1; i <= 150; i++) {
  const size = Math.floor(Math.random() * 18 * 1024 * 1024) + 800 * 1024; // 800KB - 18.8MB
  const name = `Scan_Doc_00${i}.${Math.random() > 0.7 ? "png" : "pdf"}`;
  scans.children.push(createFile(name, size, Math.random() > 0.7 ? "Image" : "Document", scans.path));
}

// eBooks (100 files)
const ebooks = createDir("eBooks", documents.path);
documents.children.push(ebooks);
for (let i = 1; i <= 100; i++) {
  const size = Math.floor(Math.random() * 24 * 1024 * 1024) + 1.5 * 1024 * 1024; // 1.5MB - 25.5MB
  const name = `Book_Reference_${i}.${Math.random() > 0.3 ? "pdf" : "epub"}`;
  ebooks.children.push(createFile(name, size, "Document", ebooks.path));
}

// Notes (150 files)
const notes = createDir("Notes", documents.path);
documents.children.push(notes);
for (let i = 1; i <= 150; i++) {
  const size = Math.floor(Math.random() * 15 * 1024) + 200; // 200B - 15.2KB
  const name = `daily_reflection_2025_09_${String(i % 30 + 1).padStart(2, "0")}.${Math.random() > 0.5 ? "md" : "txt"}`;
  notes.children.push(createFile(name, size, "Document", notes.path));
}

// --- 4. PICTURES (~1,200 files) ---
const pictures = createDir("Pictures", rootPath);
root.children.push(pictures);

// Photos Library.photoslibrary folder package containing ~800 files
const photosLib = createDir("Photos Library.photoslibrary", pictures.path);
pictures.children.push(photosLib);
const originals = createDir("originals", photosLib.path);
photosLib.children.push(originals);

const photoYears = ["2024", "2025", "2026"];
photoYears.forEach(year => {
  const yearDir = createDir(year, originals.path);
  originals.children.push(yearDir);
  for (let i = 1; i <= 260; i++) {
    const size = Math.floor(Math.random() * 9 * 1024 * 1024) + 3 * 1024 * 1024; // 3MB - 12MB
    const name = `IMG_${year}_${String(i).padStart(4, "0")}.HEIC`;
    yearDir.children.push(createFile(name, size, "Image", yearDir.path));
  }
});

// Screenshots (200 files)
const screenshots = createDir("Screenshots", pictures.path);
pictures.children.push(screenshots);
for (let i = 1; i <= 200; i++) {
  const size = Math.floor(Math.random() * 3.2 * 1024 * 1024) + 800 * 1024; // 800KB - 4MB
  const name = `Screenshot 2026-06-${String(Math.floor(i / 8) + 1).padStart(2, "0")} at ${String(Math.floor(Math.random() * 12) + 1).padStart(2, "0")}.15.00 PM.png`;
  screenshots.children.push(createFile(name, size, "Image", screenshots.path));
}

// Wallpapers (20 files)
const wallpapers = createDir("Wallpapers", pictures.path);
pictures.children.push(wallpapers);
const wallpaperNames = [
  "Cosmic_Aurora_8K.jpg", "Ocean_Mist_4K.webp", "Forest_Breeze.png", "Geometric_Neon.png",
  "Abstract_Flow_Red.jpg", "Minimalist_Mountain.jpg", "Cyberpunk_Streets.webp", "Desert_Dunes.png",
  "Misty_Hills.jpg", "Starry_Night_Sky.png", "Fuji_Sunrise.webp", "Icelandic_Valley.tiff",
  "Nordic_Winter.png", "Retro_Grid.jpg", "Urban_Skyline.webp", "Golden_Gate.tiff"
];
for (let i = 0; i < 20; i++) {
  const size = Math.floor(Math.random() * 20 * 1024 * 1024) + 5 * 1024 * 1024; // 5MB - 25MB
  const name = wallpaperNames[i % wallpaperNames.length] + (i >= wallpaperNames.length ? `_alt_${i}.png` : "");
  wallpapers.children.push(createFile(name, size, "Image", wallpapers.path));
}

// Portfolio (180 files)
const portfolio = createDir("Portfolio", pictures.path);
pictures.children.push(portfolio);
for (let i = 1; i <= 180; i++) {
  const size = Math.floor(Math.random() * 15 * 1024 * 1024) + 1 * 1024 * 1024; // 1MB - 16MB
  const name = `design_project_v${i}_render.png`;
  portfolio.children.push(createFile(name, size, "Image", portfolio.path));
}

// --- 5. DEVELOPER (~5,000 files) ---
const developer = createDir("Developer", rootPath);
root.children.push(developer);

const workspaces = createDir("Workspaces", developer.path);
developer.children.push(workspaces);

// React frontend-app project
const reactApp = createDir("frontend-app", workspaces.path);
workspaces.children.push(reactApp);

// Standard files
reactApp.children.push(
  createFile("package.json", 1540, "Document", reactApp.path),
  createFile("tailwind.config.js", 840, "Code", reactApp.path),
  createFile("vite.config.js", 620, "Code", reactApp.path),
  createFile("tsconfig.json", 2400, "Document", reactApp.path),
  createFile("index.html", 450, "Document", reactApp.path),
  createFile("README.md", 3200, "Document", reactApp.path)
);

const srcDir = createDir("src", reactApp.path);
reactApp.children.push(srcDir);
srcDir.children.push(
  createFile("App.tsx", 12500, "Code", srcDir.path),
  createFile("main.tsx", 850, "Code", srcDir.path),
  createFile("index.css", 4200, "Code", srcDir.path)
);

const componentsDir = createDir("components", srcDir.path);
srcDir.children.push(componentsDir);
const compNames = ["Button", "Modal", "Input", "Navbar", "Sidebar", "Card", "Chart", "Dropdown", "Tooltip", "Footer"];
compNames.forEach(name => {
  componentsDir.children.push(
    createFile(`${name}.tsx`, 4000 + Math.floor(Math.random() * 8000), "Code", componentsDir.path),
    createFile(`${name}.module.css`, 500 + Math.floor(Math.random() * 3000), "Code", componentsDir.path)
  );
});

// node_modules (~4,000 files in 100 packages)
const nodeModules = createDir("node_modules", reactApp.path);
reactApp.children.push(nodeModules);

const jsPackages = [
  "react", "react-dom", "typescript", "vite", "postcss", "autoprefixer", "tailwindcss",
  "lucide-react", "lodash", "axios", "classnames", "zod", "framer-motion", "recharts",
  "jest", "eslint", "prettier", "rimraf", "cross-env", "dotenv", "glob", "minimist"
];
for (let p = 0; p < 100; p++) {
  const pkgName = jsPackages[p % jsPackages.length] + (p >= jsPackages.length ? `-${Math.floor(p / jsPackages.length)}` : "");
  const pkgDir = createDir(pkgName, nodeModules.path);
  nodeModules.children.push(pkgDir);

  pkgDir.children.push(
    createFile("package.json", 1200, "Document", pkgDir.path),
    createFile("README.md", 2400, "Document", pkgDir.path),
    createFile("index.js", 800, "Code", pkgDir.path)
  );

  const subdirs = ["lib", "src", "dist"];
  const subdirObjects = subdirs.map(s => {
    const sd = createDir(s, pkgDir.path);
    pkgDir.children.push(sd);
    return sd;
  });

  // Put files in each package
  for (let f = 1; f <= 34; f++) {
    const target = subdirObjects[f % subdirObjects.length];
    const size = Math.floor(Math.random() * 15000) + 100; // 100B - 15.1KB
    const ext = f % 5 === 0 ? "json" : f % 8 === 0 ? "md" : "js";
    const type = ext === "js" ? "Code" : "Document";
    target.children.push(createFile(`file_${f}.${ext}`, size, type, target.path));
  }
}

// Rust Project with target folder (~900 files)
const rustApp = createDir("rust-tool", workspaces.path);
workspaces.children.push(rustApp);
rustApp.children.push(
  createFile("Cargo.toml", 850, "Document", rustApp.path),
  createFile("Cargo.lock", 24500, "Document", rustApp.path)
);
const rustSrc = createDir("src", rustApp.path);
rustApp.children.push(rustSrc);
rustSrc.children.push(
  createFile("main.rs", 1200, "Code", rustSrc.path),
  createFile("utils.rs", 8500, "Code", rustSrc.path),
  createFile("errors.rs", 3400, "Code", rustSrc.path)
);

const targetDir = createDir("target", rustApp.path);
rustApp.children.push(targetDir);
const debugDir = createDir("debug", targetDir.path);
targetDir.children.push(debugDir);
const buildDir = createDir("build", debugDir.path);
debugDir.children.push(buildDir);

// Generate files in cargo target directory representing build assets
for (let f = 1; f <= 880; f++) {
  const size = Math.floor(Math.random() * 95000) + 400; // 400B to 95KB
  const ext = f % 12 === 0 ? "rs" : f % 4 === 0 ? "o" : f % 7 === 0 ? "d" : "rlib";
  const type = ext === "o" || ext === "rlib" ? "System" : ext === "rs" ? "Code" : "Other";
  buildDir.children.push(createFile(`rust_obj_${f}.${ext}`, size, type, buildDir.path));
}

// --- 6. LIBRARY (~1,200 files) ---
const library = createDir("Library", rootPath);
root.children.push(library);

const appSupport = createDir("Application Support", library.path);
library.children.push(appSupport);

const spotifySupport = createDir("Spotify", appSupport.path);
appSupport.children.push(spotifySupport);
// Spotify local database files
for (let i = 1; i <= 300; i++) {
  const size = Math.floor(Math.random() * 5 * 1024 * 1024) + 10 * 1024; // 10KB - 5.01MB
  const name = `spotify_db_${i}.${i % 8 === 0 ? "log" : "db"}`;
  spotifySupport.children.push(createFile(name, size, "System", spotifySupport.path));
}

const chromeSupport = createDir("Google/Chrome", appSupport.path);
appSupport.children.push(chromeSupport);
const chromeCache = createDir("Default/Cache", chromeSupport.path);
chromeSupport.children.push(chromeCache);
// Chrome cache files
for (let i = 1; i <= 600; i++) {
  const size = Math.floor(Math.random() * 1.5 * 1024 * 1024) + 4 * 1024; // 4KB - 1.5MB
  const name = `f_000${String(i).padStart(3, "0")}`;
  chromeCache.children.push(createFile(name, size, "System", chromeCache.path));
}

const caches = createDir("Caches", library.path);
library.children.push(caches);
// Other application caches
for (let i = 1; i <= 300; i++) {
  const size = Math.floor(Math.random() * 850 * 1024) + 2 * 1024; // 2KB - 852KB
  const name = `cache_record_${i}.bin`;
  caches.children.push(createFile(name, size, "System", caches.path));
}

// --- 7. MUSIC (~600 files) ---
const music = createDir("Music", rootPath);
root.children.push(music);

const itunes = createDir("iTunes", music.path);
music.children.push(itunes);
const itunesMedia = createDir("iTunes Media", itunes.path);
itunes.children.push(itunesMedia);
const itunesMusic = createDir("Music", itunesMedia.path);
itunesMedia.children.push(itunesMusic);

const artists = ["Daft Punk", "Pink Floyd", "Radiohead", "Hans Zimmer", "Taylor Swift", "The Weeknd", "Led Zeppelin", "Beatles"];
const albums = ["Greatest Hits", "Live Concert", "Remixes", "Acoustic Sessions", "Studio Album"];
artists.forEach(artist => {
  const artistDir = createDir(artist, itunesMusic.path);
  itunesMusic.children.push(artistDir);

  albums.forEach(album => {
    const albumDir = createDir(album, artistDir.path);
    artistDir.children.push(albumDir);

    // Put songs in each album folder
    for (let track = 1; track <= 9; track++) {
      const size = Math.floor(Math.random() * 12 * 1024 * 1024) + 3 * 1024 * 1024; // 3MB - 15MB
      const name = `${String(track).padStart(2, "0")} - Song_Track_${track}.mp3`;
      albumDir.children.push(createFile(name, size, "Audio", albumDir.path));
    }
  });
});

// --- 8. MOVIES (~10 files) ---
const movies = createDir("Movies", rootPath);
root.children.push(movies);

const vlogs = createDir("Vlogs", movies.path);
movies.children.push(vlogs);
vlogs.children.push(
  createFile("vlog_july_2025.mp4", 1849203841, "Video", vlogs.path),
  createFile("vlog_august_2025.mp4", 2291048203, "Video", vlogs.path),
  createFile("b-roll_city_shots.mov", 620104820, "Video", vlogs.path)
);

const sharedMovies = createDir("Shared", movies.path);
movies.children.push(sharedMovies);
sharedMovies.children.push(
  createFile("wedding_video_hq.mov", 4829104820, "Video", sharedMovies.path),
  createFile("family_christmas_2024.mov", 1928038590, "Video", sharedMovies.path)
);

const tuts = createDir("Tutorials", movies.path);
movies.children.push(tuts);
tuts.children.push(
  createFile("nextjs_app_router_course.mp4", 948203859, "Video", tuts.path),
  createFile("docker_for_beginners.mp4", 1120048203, "Video", tuts.path)
);

// --- COUNT TOTAL ENTRIES ---
let totalEntriesCount = 0;
function countNodes(node) {
  totalEntriesCount++;
  if (node.is_dir && node.children) {
    node.children.forEach(countNodes);
  }
}
countNodes(root);

console.log(`Generated tree has ${totalEntriesCount} total entries (directories and files).`);

// Save to src/assets/demo_data.json
const outputFilePath = path.join(__dirname, "..", "src", "assets", "demo_data.json");

// Ensure the directory exists
const dirOfOutput = path.dirname(outputFilePath);
if (!fs.existsSync(dirOfOutput)) {
  fs.mkdirSync(dirOfOutput, { recursive: true });
}

fs.writeFileSync(outputFilePath, JSON.stringify(root, null, 2), "utf8");
console.log(`Successfully wrote demo data tree to ${outputFilePath}`);
