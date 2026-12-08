import { requireAuthorizedSession } from "../lib/auth-guard";

interface GitHubReleaseAsset {
  name: string;
  size: number;
  download_count: number;
  browser_download_url: string;
  updated_at: string;
}

interface GitHubReleaseResponse {
  tag_name: string;
  name: string;
  published_at: string;
  html_url: string;
  assets: GitHubReleaseAsset[];
}

export const onRequestGet: PagesFunction = async (context) => {
  const guard = await requireAuthorizedSession(context.request, context.env);
  if (!guard.ok) return guard.response;

  const repo = context.env.GITHUB_REPO || "wenxiu7758/wj";
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "QSON-Cloudflare-Pages-Function",
  };
  if (context.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${context.env.GITHUB_TOKEN}`;
  }

  try {
    const res = await fetch(
      `https://api.github.com/repos/${repo}/releases/latest`,
      { headers }
    );

    if (!res.ok) {
      let latestRunUrl: string | undefined;
      let latestRunStatus: string | undefined;
      try {
        const runsRes = await fetch(
          `https://api.github.com/repos/${repo}/actions/workflows/build-apk.yml/runs?per_page=1`,
          { headers }
        );
        if (runsRes.ok) {
          const runsData = (await runsRes.json()) as {
            workflow_runs?: Array<{
              html_url: string;
              status: string;
              conclusion: string | null;
            }>;
          };
          const latest = runsData.workflow_runs?.[0];
          if (latest) {
            latestRunUrl = latest.html_url;
            latestRunStatus = latest.conclusion || latest.status;
          }
        }
      } catch {
        // ignore secondary lookup failures
      }

      return Response.json(
        {
          repo,
          hasRelease: false,
          status: res.status,
          actionsUrl: `https://github.com/${repo}/actions/workflows/build-apk.yml`,
          releasesUrl: `https://github.com/${repo}/releases`,
          latestRunUrl,
          latestRunStatus,
          message:
            res.status === 404
              ? latestRunUrl
                ? "尚未发布 GitHub Release，可在最新 Actions 运行页底部的 Artifacts 下载构建产物，或重新触发发布。"
                : "尚未发布 GitHub Release，可在仓库 Actions 中运行 Build & Sign Android APK 工作流生成签名包。"
              : `GitHub API 返回状态 ${res.status}`,
        },
        { headers: { "Cache-Control": "private, no-store" } }
      );
    }

    const release = (await res.json()) as GitHubReleaseResponse;
    const apkAssets = (release.assets || []).filter((a) =>
      a.name.endsWith(".apk")
    );

    return Response.json(
      {
        repo,
        hasRelease: true,
        tagName: release.tag_name,
        releaseName: release.name,
        publishedAt: release.published_at,
        htmlUrl: release.html_url,
        actionsUrl: `https://github.com/${repo}/actions/workflows/build-apk.yml`,
        apkAssets: apkAssets.map((a) => ({
          name: a.name,
          size: a.size,
          downloadCount: a.download_count,
          downloadUrl: a.browser_download_url,
          updatedAt: a.updated_at,
        })),
      },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (err) {
    return Response.json(
      {
        repo,
        hasRelease: false,
        actionsUrl: `https://github.com/${repo}/actions/workflows/build-apk.yml`,
        error: err instanceof Error ? err.message : "Failed to query GitHub",
      },
      { status: 200, headers: { "Cache-Control": "private, no-store" } }
    );
  }
};
