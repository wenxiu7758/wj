import { requireAuthorizedSession } from "../lib/auth-guard";

interface IndexEntry {
  name: string;
  path: string;
  type: "dir" | "file";
  size: number;
  ext: string;
  isBinary?: boolean;
  truncated?: boolean;
}

interface FileIndexPayload {
  dirs: Record<string, IndexEntry[]>;
  files: IndexEntry[];
}

function sanitizeRelPath(raw: string): string | null {
  const normalized = raw.replace(/\\/g, "/").replace(/^\/+/, "");
  if (!normalized || normalized.includes("..")) return null;
  return normalized;
}

export const onRequestGet: PagesFunction = async (context) => {
  const guard = await requireAuthorizedSession(context.request, context.env);
  if (!guard.ok) return guard.response;

  const indexUrl = new URL("/data/file-index.json", context.request.url);
  const indexRes = await context.env.ASSETS.fetch(indexUrl);
  if (!indexRes.ok) {
    return Response.json({ error: "file-index.json missing" }, { status: 500 });
  }

  const index = (await indexRes.json()) as FileIndexPayload;
  const reqUrl = new URL(context.request.url);
  const searchParam = reqUrl.searchParams.get("search");
  const fileParam = reqUrl.searchParams.get("file");
  const dirParam = reqUrl.searchParams.get("dir");

  if (searchParam !== null) {
    const q = searchParam.trim().toLowerCase();
    const matches = q
      ? index.files.filter((f) => f.path.toLowerCase().includes(q)).slice(0, 100)
      : [];
    return Response.json(
      { query: searchParam, matches },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  }

  if (fileParam) {
    const safeRel = sanitizeRelPath(fileParam);
    if (!safeRel) {
      return Response.json({ error: "Invalid file path" }, { status: 400 });
    }
    const meta = index.files.find((f) => f.path === safeRel);
    if (!meta) {
      return Response.json({ error: "File not found" }, { status: 404 });
    }
    if (meta.isBinary) {
      return Response.json(
        {
          path: meta.path,
          name: meta.name,
          size: meta.size,
          ext: meta.ext,
          isBinary: true,
          content: null,
          truncated: false,
        },
        { headers: { "Cache-Control": "private, no-store" } }
      );
    }

    const rawUrl = new URL(`/data/raw/${safeRel}`, context.request.url);
    const rawRes = await context.env.ASSETS.fetch(rawUrl);
    if (!rawRes.ok) {
      return Response.json({ error: "File content not found" }, { status: 404 });
    }
    const content = await rawRes.text();
    return Response.json(
      {
        path: meta.path,
        name: meta.name,
        size: meta.size,
        ext: meta.ext,
        isBinary: false,
        content,
        truncated: Boolean(meta.truncated),
      },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  }

  const dirKey = dirParam ? sanitizeRelPath(dirParam) || "." : "decoded_res";
  const entries = index.dirs[dirKey];
  if (!entries) {
    return Response.json({ error: "Directory not found" }, { status: 404 });
  }

  return Response.json(
    {
      currentPath: dirKey,
      entries,
    },
    { headers: { "Cache-Control": "private, no-store" } }
  );
};
