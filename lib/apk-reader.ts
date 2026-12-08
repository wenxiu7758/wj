import fs from "fs";
import path from "path";
import AdmZip from "adm-zip";

const REPO_ROOT = process.cwd();
const DECODED_DIR = path.join(REPO_ROOT, "decoded_res");

export interface SpoofCatalogItem {
  id: string;
  brand: string;
  platform: string;
  chip: string;
  model: string;
  module: string;
  desc: string;
  os: string;
  ver: string;
}

export interface CleanScriptInfo {
  id: string;
  filename: string;
  gameName: string;
  packageName: string;
  version: string;
  logfile: string;
  identDir: string;
  lineCount: number;
  sizeBytes: number;
  highlights: string[];
  content: string;
}

export interface ManifestSummary {
  appName: string;
  disguisedLabel: string;
  packageName: string;
  apkFileName: string;
  versionName: string;
  versionCode: string;
  minSdkVersion: string;
  targetSdkVersion: string;
  permissions: string[];
  activities: Array<{ name: string; exported: boolean; label?: string }>;
  receivers: Array<{ name: string; exported: boolean }>;
  providers: Array<{ name: string; authorities: string }>;
  themeColors: Record<string, string>;
}

export interface RepoEntry {
  name: string;
  path: string;
  type: "dir" | "file";
  size: number;
  ext: string;
}

export interface ZipEntryDetail {
  name: string;
  size: number;
  compressedSize: number;
  content: string;
}

function resolveSafeRepoPath(relativePath: string): string | null {
  const cleaned = relativePath.replace(/^\/+/, "");
  const resolved = path.resolve(REPO_ROOT, cleaned);
  if (resolved !== REPO_ROOT && !resolved.startsWith(REPO_ROOT + path.sep)) {
    return null;
  }
  return resolved;
}

export function getManifestSummary(): ManifestSummary {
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
  const labelMatch = manifestXml.match(/<application[^>]*android:label="([^"]+)"/);

  const apkFileMatch = apktoolYml.match(/apkFileName:\s*(.+)/);
  const verNameMatch = apktoolYml.match(/versionName:\s*(.+)/);
  const verCodeMatch = apktoolYml.match(/versionCode:\s*(.+)/);
  const minSdkMatch = apktoolYml.match(/minSdkVersion:\s*(.+)/);
  const targetSdkMatch = apktoolYml.match(/targetSdkVersion:\s*(.+)/);

  const permissions: string[] = [];
  const permRegex = /<uses-permission android:name="([^"]+)"/g;
  let m: RegExpExecArray | null;
  while ((m = permRegex.exec(manifestXml)) !== null) {
    permissions.push(m[1]);
  }

  const activities: Array<{ name: string; exported: boolean; label?: string }> = [];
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

  const receivers: Array<{ name: string; exported: boolean }> = [];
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

  const providers: Array<{ name: string; authorities: string }> = [];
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

  const themeColors: Record<string, string> = {};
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

export function getSpoofCatalog(): SpoofCatalogItem[] {
  const catalogPath = path.join(DECODED_DIR, "assets", "spoof_catalog.json");
  if (!fs.existsSync(catalogPath)) return [];
  const raw = fs.readFileSync(catalogPath, "utf-8");
  return JSON.parse(raw) as SpoofCatalogItem[];
}

export function getSpoofModuleZipPath(id: string): string | null {
  if (!/^m\d{3}$/.test(id)) return null;
  const zipPath = path.join(DECODED_DIR, "assets", "spoof", `${id}.zip`);
  return fs.existsSync(zipPath) ? zipPath : null;
}

export function getSpoofModuleArchive(id: string): {
  id: string;
  sizeBytes: number;
  entries: ZipEntryDetail[];
} | null {
  const zipPath = getSpoofModuleZipPath(id);
  if (!zipPath) return null;

  const stats = fs.statSync(zipPath);
  const zip = new AdmZip(zipPath);
  const entries: ZipEntryDetail[] = zip
    .getEntries()
    .filter((entry) => !entry.isDirectory)
    .map((entry) => ({
      name: entry.entryName,
      size: entry.header.size,
      compressedSize: entry.header.compressedSize,
      content: entry.getData().toString("utf-8"),
    }));

  return {
    id,
    sizeBytes: stats.size,
    entries,
  };
}

const SCRIPT_META: Record<string, { gameName: string; version: string }> = {
  "dfm_clean.sh": { gameName: "三角洲行动", version: "v3.0" },
  "pubgm_clean.sh": { gameName: "和平精英", version: "v2.7" },
  "arena_clean.sh": { gameName: "暗区突围", version: "v1.2" },
  "valorant_clean.sh": { gameName: "无畏契约：源能行动", version: "v2.7" },
};

export function getCleanScripts(): CleanScriptInfo[] {
  const assetsDir = path.join(DECODED_DIR, "assets");
  if (!fs.existsSync(assetsDir)) return [];

  const files = fs
    .readdirSync(assetsDir)
    .filter((f) => f.endsWith(".sh"))
    .sort();

  return files.map((filename) => {
    const fullPath = path.join(assetsDir, filename);
    const content = fs.readFileSync(fullPath, "utf-8");
    const stats = fs.statSync(fullPath);
    const lines = content.split(/\r?\n/);

    const pkgMatch = content.match(/^PKG="([^"]+)"/m);
    const gnameMatch = content.match(/^GAME_NAME="([^"]+)"/m);
    const logMatch = content.match(/^LOGFILE="([^"]+)"/m);
    const identMatch = content.match(/^IDENT_DIR="([^"]+)"/m);

    const highlights: string[] = [];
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

    const meta = SCRIPT_META[filename] ?? {
      gameName: gnameMatch?.[1] || filename,
      version: "v1.0",
    };

    return {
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
    };
  });
}

const SKIP_DIRS = new Set([".git", "node_modules", ".next", "public"]);

export function listRepoDirectory(relativeDir = "decoded_res"): {
  currentPath: string;
  entries: RepoEntry[];
} | null {
  const safePath = resolveSafeRepoPath(relativeDir || ".");
  if (!safePath || !fs.existsSync(safePath)) return null;
  const stat = fs.statSync(safePath);
  if (!stat.isDirectory()) return null;

  const items = fs.readdirSync(safePath, { withFileTypes: true });
  const entries: RepoEntry[] = [];

  for (const item of items) {
    if (SKIP_DIRS.has(item.name)) continue;
    const itemAbs = path.join(safePath, item.name);
    const itemRel = path.relative(REPO_ROOT, itemAbs).replace(/\\/g, "/");
    if (item.isDirectory()) {
      entries.push({
        name: item.name,
        path: itemRel,
        type: "dir",
        size: 0,
        ext: "",
      });
    } else {
      const fstat = fs.statSync(itemAbs);
      entries.push({
        name: item.name,
        path: itemRel,
        type: "file",
        size: fstat.size,
        ext: path.extname(item.name).toLowerCase(),
      });
    }
  }

  entries.sort((a, b) => {
    if (a.type !== b.type) return a.type === "dir" ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

  return {
    currentPath: path.relative(REPO_ROOT, safePath).replace(/\\/g, "/") || ".",
    entries,
  };
}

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
  "",
]);

export function readRepoFile(relativeFile: string): {
  path: string;
  name: string;
  size: number;
  ext: string;
  isBinary: boolean;
  content: string | null;
  truncated: boolean;
} | null {
  const safePath = resolveSafeRepoPath(relativeFile);
  if (!safePath || !fs.existsSync(safePath)) return null;
  const stat = fs.statSync(safePath);
  if (!stat.isFile()) return null;

  const ext = path.extname(safePath).toLowerCase();
  const name = path.basename(safePath);
  const isText =
    TEXT_EXTENSIONS.has(ext) ||
    name === ".gitignore" ||
    name === "README.md" ||
    name === "apktool.yml";

  if (!isText) {
    return {
      path: path.relative(REPO_ROOT, safePath).replace(/\\/g, "/"),
      name,
      size: stat.size,
      ext,
      isBinary: true,
      content: null,
      truncated: false,
    };
  }

  const MAX_BYTES = 180 * 1024;
  const buf = fs.readFileSync(safePath);
  const truncated = buf.length > MAX_BYTES;
  const content = buf.subarray(0, MAX_BYTES).toString("utf-8");

  return {
    path: path.relative(REPO_ROOT, safePath).replace(/\\/g, "/"),
    name,
    size: stat.size,
    ext,
    isBinary: false,
    content,
    truncated,
  };
}

export function searchDecodedFiles(query: string, limit = 80): RepoEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const results: RepoEntry[] = [];

  function walk(dirAbs: string) {
    if (results.length >= limit) return;
    const items = fs.readdirSync(dirAbs, { withFileTypes: true });
    for (const item of items) {
      if (results.length >= limit) break;
      if (SKIP_DIRS.has(item.name)) continue;
      const abs = path.join(dirAbs, item.name);
      const rel = path.relative(REPO_ROOT, abs).replace(/\\/g, "/");
      if (item.isDirectory()) {
        walk(abs);
      } else if (rel.toLowerCase().includes(q)) {
        const st = fs.statSync(abs);
        results.push({
          name: item.name,
          path: rel,
          type: "file",
          size: st.size,
          ext: path.extname(item.name).toLowerCase(),
        });
      }
    }
  }

  if (fs.existsSync(DECODED_DIR)) {
    walk(DECODED_DIR);
  }
  return results;
}

export function countDecodedFiles(): { totalFiles: number; totalBytes: number } {
  let totalFiles = 0;
  let totalBytes = 0;

  function walk(dirAbs: string) {
    const items = fs.readdirSync(dirAbs, { withFileTypes: true });
    for (const item of items) {
      const abs = path.join(dirAbs, item.name);
      if (item.isDirectory()) {
        walk(abs);
      } else {
        totalFiles++;
        totalBytes += fs.statSync(abs).size;
      }
    }
  }

  if (fs.existsSync(DECODED_DIR)) {
    walk(DECODED_DIR);
  }
  return { totalFiles, totalBytes };
}
