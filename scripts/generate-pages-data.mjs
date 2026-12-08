import fs from "fs";
import path from "path";
import AdmZip from "adm-zip";

const REPO_ROOT = process.cwd();
const DECODED_DIR = path.join(REPO_ROOT, "decoded_res");
const OUT_DATA_DIR = path.join(REPO_ROOT, "public", "data");
const SPOOF_JSON_DIR = path.join(OUT_DATA_DIR, "spoof");
const SPOOF_ZIP_DIR = path.join(OUT_DATA_DIR, "spoof-zips");
const RAW_DIR = path.join(OUT_DATA_DIR, "raw");

const SKIP_DIRS = new Set([
  ".git",
  "node_modules",
  ".next",
  "out",
  "public",
  "functions",
  ".wrangler",
]);

const TEXT_EXTENSIONS = new Set([
  ".xml",
  ".json",
  ".sh",
  ".yml",
  ".yaml",
  ".smali",
  ".txt",
  ".md",
  ".prop",
  ".gitignore",
  ".ts",
  ".tsx",
  ".mjs",
  ".toml",
]);

const MAX_TEXT_BYTES = 180 * 1024;

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function cleanDir(dirPath) {
  if (fs.existsSync(dirPath)) {
    fs.rmSync(dirPath, { recursive: true, force: true });
  }
  ensureDir(dirPath);
}

function parseManifest() {
  const manifestPath = path.join(DECODED_DIR, "AndroidManifest.xml");
  const apktoolPath = path.join(DECODED_DIR, "apktool.yml");
  const stringsPath = path.join(DECODED_DIR, "res", "values", "strings.xml");
  const stylesPath = path.join(DECODED_DIR, "res", "values", "styles.xml");

  const manifestXml = fs.existsSync(manifestPath)
    ? fs.readFileSync(manifestPath, "utf-8")
    : "";
  const apktoolYml = fs.existsSync(apktoolPath)
    ? fs.readFileSync(apktoolPath, "utf-8")
    : "";
  const stringsXml = fs.existsSync(stringsPath)
    ? fs.readFileSync(stringsPath, "utf-8")
    : "";
  const stylesXml = fs.existsSync(stylesPath)
    ? fs.readFileSync(stylesPath, "utf-8")
    : "";

  const appNameMatch = stringsXml.match(
    /<string name="app_name">([^<]+)<\/string>/
  );
  const pkgMatch = manifestXml.match(/package="([^"]+)"/);
  const labelMatch = manifestXml.match(
    /<application[^>]*android:label="([^"]+)"/
  );

  const apkFileMatch = apktoolYml.match(/apkFileName:\s*(.+)/);
  const verNameMatch = apktoolYml.match(/versionName:\s*(.+)/);
  const verCodeMatch = apktoolYml.match(/versionCode:\s*(.+)/);
  const minSdkMatch = apktoolYml.match(/minSdkVersion:\s*(.+)/);
  const targetSdkMatch = apktoolYml.match(/targetSdkVersion:\s*(.+)/);

  const permissions = [];
  const permRegex = /<uses-permission android:name="([^"]+)"/g;
  let m;
  while ((m = permRegex.exec(manifestXml)) !== null) {
    permissions.push(m[1]);
  }

  const activities = [];
  const actRegex = /<activity\b([^>]*)>/g;
  while ((m = actRegex.exec(manifestXml)) !== null) {
    const attrs = m[1];
    const nameM = attrs.match(/android:name="([^"]+)"/);
    const expM = attrs.match(/android:exported="([^"]+)"/);
    const lblM = attrs.match(/android:label="([^"]+)"/);
    if (nameM) {
      activities.push({
        name: nameM[1],
        exported: expM ? expM[1] === "true" : false,
        label: lblM ? lblM[1] : undefined,
      });
    }
  }

  const receivers = [];
  const recRegex = /<receiver\b([^>]*)>/g;
  while ((m = recRegex.exec(manifestXml)) !== null) {
    const attrs = m[1];
    const nameM = attrs.match(/android:name="([^"]+)"/);
    const expM = attrs.match(/android:exported="([^"]+)"/);
    if (nameM) {
      receivers.push({
        name: nameM[1],
        exported: expM ? expM[1] === "true" : false,
      });
    }
  }

  const providers = [];
  const provRegex = /<provider\b([^>]*)>/g;
  while ((m = provRegex.exec(manifestXml)) !== null) {
    const attrs = m[1];
    const nameM = attrs.match(/android:name="([^"]+)"/);
    const authM = attrs.match(/android:authorities="([^"]+)"/);
    if (nameM) {
      providers.push({
        name: nameM[1],
        authorities: authM ? authM[1] : "",
      });
    }
  }

  const themeColors = {};
  const qsonStyleMatch = stylesXml.match(
    /<style name="QsonTheme"[^>]*>([\s\S]*?)<\/style>/
  );
  if (qsonStyleMatch) {
    const itemRegex = /<item name="([^"]+)">([^<]+)<\/item>/g;
    while ((m = itemRegex.exec(qsonStyleMatch[1])) !== null) {
      if (m[2].startsWith("#")) {
        themeColors[m[1].replace("android:", "")] = m[2];
      }
    }
  }

  return {
    appName: appNameMatch?.[1]?.trim() || "QSON助手",
    disguisedLabel: labelMatch?.[1]?.trim() || "爱奇艺",
    packageName: pkgMatch?.[1]?.trim() || "com.youku.phone",
    apkFileName: apkFileMatch?.[1]?.trim() || "QSON-iQiyi-v3.1.42.apk",
    versionName: verNameMatch?.[1]?.trim() || "3.1.42",
    versionCode: verCodeMatch?.[1]?.trim() || "352",
    minSdkVersion: minSdkMatch?.[1]?.trim() || "24",
    targetSdkVersion: targetSdkMatch?.[1]?.trim() || "34",
    permissions,
    activities,
    receivers,
    providers,
    themeColors,
  };
}

function buildSpoofAssets() {
  const catalogPath = path.join(DECODED_DIR, "assets", "spoof_catalog.json");
  const catalog = fs.existsSync(catalogPath)
    ? JSON.parse(fs.readFileSync(catalogPath, "utf-8"))
    : [];

  fs.writeFileSync(
    path.join(OUT_DATA_DIR, "spoof_catalog.json"),
    JSON.stringify({
      total: catalog.length,
      brands: Array.from(new Set(catalog.map((i) => i.brand))).sort(),
      osList: Array.from(new Set(catalog.map((i) => i.os))).sort(),
      platforms: Array.from(new Set(catalog.map((i) => i.platform))).sort(),
      items: catalog,
    })
  );

  const spoofDir = path.join(DECODED_DIR, "assets", "spoof");
  if (fs.existsSync(spoofDir)) {
    const zips = fs.readdirSync(spoofDir).filter((f) => /^m\d{3}\.zip$/.test(f));
    for (const zipFile of zips) {
      const id = zipFile.replace(/\.zip$/, "");
      const srcZip = path.join(spoofDir, zipFile);
      const dstZip = path.join(SPOOF_ZIP_DIR, zipFile);
      fs.copyFileSync(srcZip, dstZip);

      const stat = fs.statSync(srcZip);
      const zip = new AdmZip(srcZip);
      const entries = zip
        .getEntries()
        .filter((e) => !e.isDirectory)
        .map((e) => ({
          name: e.entryName,
          size: e.header.size,
          compressedSize: e.header.compressedSize,
          content: e.getData().toString("utf-8"),
        }));

      fs.writeFileSync(
        path.join(SPOOF_JSON_DIR, `${id}.json`),
        JSON.stringify({
          id,
          sizeBytes: stat.size,
          entries,
        })
      );
    }
  }

  return catalog.length;
}

function buildCleanScripts() {
  const SCRIPT_META = {
    "dfm_clean.sh": { gameName: "三角洲行动", version: "v3.0" },
    "pubgm_clean.sh": { gameName: "和平精英", version: "v2.7" },
    "arena_clean.sh": { gameName: "暗区突围", version: "v1.2" },
    "valorant_clean.sh": { gameName: "无畏契约：源能行动", version: "v2.7" },
  };

  const assetsDir = path.join(DECODED_DIR, "assets");
  const scripts = [];

  if (fs.existsSync(assetsDir)) {
    const files = fs
      .readdirSync(assetsDir)
      .filter((f) => f.endsWith(".sh"))
      .sort();

    for (const filename of files) {
      const fullPath = path.join(assetsDir, filename);
      const content = fs.readFileSync(fullPath, "utf-8");
      const stats = fs.statSync(fullPath);
      const lines = content.split(/\r?\n/);

      const pkgMatch = content.match(/^PKG="([^"]+)"/m);
      const gnameMatch = content.match(/^GAME_NAME="([^"]+)"/m);
      const logMatch = content.match(/^LOGFILE="([^"]+)"/m);
      const identMatch = content.match(/^IDENT_DIR="([^"]+)"/m);

      const highlights = [];
      for (const line of lines.slice(0, 90)) {
        const trimmed = line.replace(/^#\s*/, "").trim();
        if (
          trimmed &&
          !trimmed.startsWith("!") &&
          !trimmed.startsWith("=") &&
          !trimmed.startsWith("-") &&
          highlights.length < 6
        ) {
          highlights.push(trimmed);
        }
      }

      const meta = SCRIPT_META[filename] || {
        gameName: gnameMatch?.[1] || filename,
        version: "v1.0",
      };

      scripts.push({
        id: filename.replace(/\.sh$/, ""),
        filename,
        gameName: gnameMatch?.[1] || meta.gameName,
        packageName: pkgMatch?.[1] || "unknown",
        version: meta.version,
        logfile: logMatch?.[1] || "",
        identDir: identMatch?.[1] || "",
        lineCount: lines.length,
        sizeBytes: stats.size,
        highlights,
        content,
      });
    }
  }

  fs.writeFileSync(
    path.join(OUT_DATA_DIR, "scripts.json"),
    JSON.stringify({ scripts })
  );
  return scripts.length;
}

function isTextFile(filePath, fileName) {
  const ext = path.extname(filePath).toLowerCase();
  return (
    TEXT_EXTENSIONS.has(ext) ||
    fileName === ".gitignore" ||
    fileName === "README.md" ||
    fileName === "apktool.yml"
  );
}

function buildFileIndex() {
  const dirs = {};
  const allFiles = [];
  let totalDecodedFiles = 0;
  let totalDecodedBytes = 0;

  function walk(absDir) {
    const relDir = path.relative(REPO_ROOT, absDir).replace(/\\/g, "/") || ".";
    const rawEntries = fs.readdirSync(absDir, { withFileTypes: true });
    const entries = [];

    for (const item of rawEntries) {
      if (SKIP_DIRS.has(item.name)) continue;
      const itemAbs = path.join(absDir, item.name);
      const itemRel = path.relative(REPO_ROOT, itemAbs).replace(/\\/g, "/");

      if (item.isDirectory()) {
        entries.push({
          name: item.name,
          path: itemRel,
          type: "dir",
          size: 0,
          ext: "",
        });
        walk(itemAbs);
      } else {
        const stat = fs.statSync(itemAbs);
        const ext = path.extname(item.name).toLowerCase();
        const isText = isTextFile(itemAbs, item.name);

        if (itemRel.startsWith("decoded_res/")) {
          totalDecodedFiles++;
          totalDecodedBytes += stat.size;
        }

        const fileEntry = {
          name: item.name,
          path: itemRel,
          type: "file",
          size: stat.size,
          ext,
          isBinary: !isText,
        };
        entries.push(fileEntry);
        allFiles.push(fileEntry);

        if (isText) {
          const outRawPath = path.join(RAW_DIR, itemRel);
          ensureDir(path.dirname(outRawPath));
          const buf = fs.readFileSync(itemAbs);
          if (buf.length > MAX_TEXT_BYTES) {
            fs.writeFileSync(outRawPath, buf.subarray(0, MAX_TEXT_BYTES));
            fileEntry.truncated = true;
          } else {
            fs.writeFileSync(outRawPath, buf);
            fileEntry.truncated = false;
          }
        }
      }
    }

    entries.sort((a, b) => {
      if (a.type !== b.type) return a.type === "dir" ? -1 : 1;
      return a.name.localeCompare(b.name);
    });

    dirs[relDir] = entries;
  }

  walk(REPO_ROOT);

  fs.writeFileSync(
    path.join(OUT_DATA_DIR, "file-index.json"),
    JSON.stringify({ dirs, files: allFiles })
  );

  return { totalDecodedFiles, totalDecodedBytes };
}

function main() {
  cleanDir(OUT_DATA_DIR);
  ensureDir(SPOOF_JSON_DIR);
  ensureDir(SPOOF_ZIP_DIR);
  ensureDir(RAW_DIR);

  const manifest = parseManifest();
  const spoofCount = buildSpoofAssets();
  const scriptCount = buildCleanScripts();
  const { totalDecodedFiles, totalDecodedBytes } = buildFileIndex();

  fs.writeFileSync(
    path.join(OUT_DATA_DIR, "overview.json"),
    JSON.stringify({
      manifest,
      counts: {
        spoofModules: spoofCount,
        cleanScripts: scriptCount,
        totalDecodedFiles,
        totalDecodedBytes,
      },
      generatedAt: new Date().toISOString(),
    })
  );

  console.log(
    `[generate-pages-data] Generated static data: ${spoofCount} spoof modules, ${scriptCount} scripts, ${totalDecodedFiles} decoded files.`
  );
}

main();
