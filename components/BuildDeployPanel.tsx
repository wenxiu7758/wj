"use client";

import { useEffect, useState } from "react";
import {
  Cloud,
  Download,
  GitBranch,
  KeyRound,
  PackageCheck,
  RefreshCw,
  Server,
  Workflow,
} from "lucide-react";
import { fetchApkReleaseStatus } from "@/lib/client-api";

interface ApkAssetInfo {
  name: string;
  size: number;
  downloadCount: number;
  downloadUrl: string;
  updatedAt: string;
}

interface ApkReleaseStatus {
  repo: string;
  hasRelease: boolean;
  tagName?: string;
  releaseName?: string;
  publishedAt?: string;
  htmlUrl?: string;
  actionsUrl?: string;
  releasesUrl?: string;
  latestRunUrl?: string;
  latestRunStatus?: string;
  message?: string;
  apkAssets?: ApkAssetInfo[];
}

const CF_ENDPOINTS = [
  { method: "GET", path: "/api/health", desc: "APK 与服务端连接状态检查" },
  { method: "POST", path: "/api/auth/tg-otp", desc: "向已授权 Telegram ID 私信发送 6 位验证码" },
  { method: "POST", path: "/api/auth/verify", desc: "校验 TG 验证码 / 卡密 / 管理员密码并签发会话令牌" },
  { method: "POST", path: "/api/tg/webhook", desc: "接收 Telegram Bot 指令（/myid, /allow, /revoke, /genkey）" },
  { method: "GET", path: "/api/spoof/:id?download=1", desc: "鉴权后下载 m001~m174 Magisk 伪装模块 ZIP" },
  { method: "GET", path: "/api/apk", desc: "获取 GitHub Releases 自动编译签名的 APK 下载地址" },
];

export default function BuildDeployPanel() {
  const [apkInfo, setApkInfo] = useState<ApkReleaseStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [edgeRuntime, setEdgeRuntime] = useState<string>("static-preview");

  async function loadStatus() {
    setLoading(true);
    let repo = "wenxiu7758/wj";
    try {
      const ovRes = await fetch("/api/overview");
      if (ovRes.ok) {
        const ov = (await ovRes.json()) as {
          edge?: { runtime?: string; colo?: string; githubRepo?: string };
        };
        if (ov.edge?.runtime) {
          setEdgeRuntime(`${ov.edge.runtime} (${ov.edge.colo || "edge"})`);
        }
        if (ov.edge?.githubRepo) {
          repo = ov.edge.githubRepo;
        }
      }
    } catch {
      setEdgeRuntime("local-next-dev");
    }

    try {
      const apiData = (await fetchApkReleaseStatus()) as ApkReleaseStatus | null;
      if (apiData) {
        setApkInfo(apiData);
        setLoading(false);
        return;
      }
    } catch {
      // fallback to public GitHub API if preview mode
    }
    try {
      const ghRes = await fetch(
        `https://api.github.com/repos/${repo}/releases/latest`
      );
      if (ghRes.ok) {
        const rel = (await ghRes.json()) as {
          tag_name: string;
          name: string;
          published_at: string;
          html_url: string;
          assets: Array<{
            name: string;
            size: number;
            download_count: number;
            browser_download_url: string;
            updated_at: string;
          }>;
        };
        setApkInfo({
          repo,
          hasRelease: true,
          tagName: rel.tag_name,
          releaseName: rel.name,
          publishedAt: rel.published_at,
          htmlUrl: rel.html_url,
          actionsUrl: `https://github.com/${repo}/actions/workflows/build-apk.yml`,
          apkAssets: (rel.assets || [])
            .filter((a) => a.name.endsWith(".apk"))
            .map((a) => ({
              name: a.name,
              size: a.size,
              downloadCount: a.download_count,
              downloadUrl: a.browser_download_url,
              updatedAt: a.updated_at,
            })),
        });
      } else {
        setApkInfo({
          repo,
          hasRelease: false,
          actionsUrl: `https://github.com/${repo}/actions/workflows/build-apk.yml`,
          releasesUrl: `https://github.com/${repo}/releases`,
          message:
            "尚未检测到已发布的 GitHub Release；在 GitHub Actions 运行 Build APK 工作流后将自动生成。",
        });
      }
    } catch {
      setApkInfo({
        repo,
        hasRelease: false,
        actionsUrl: `https://github.com/${repo}/actions/workflows/build-apk.yml`,
        message: "无法连接 GitHub API。",
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadStatus();
  }, []);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div className="space-y-6">
        <section className="rounded-xl border border-slate-800 bg-[#0F172A] p-5">
          <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
              <Cloud className="h-5 w-5 text-blue-400" />
              Cloudflare Pages 后端接口 ({edgeRuntime})
            </div>
          </div>

          <div className="mt-4 divide-y divide-slate-800/80">
            {CF_ENDPOINTS.map((ep) => (
              <div key={ep.path} className="py-2.5 text-xs">
                <div className="flex items-center gap-2 font-mono">
                  <span className="font-semibold text-blue-400">{ep.method}</span>
                  <span className="text-slate-100">{ep.path}</span>
                </div>
                <div className="mt-0.5 text-[11px] text-slate-400">{ep.desc}</div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-slate-800 bg-[#0F172A] p-5">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-4 text-sm font-semibold text-slate-100">
            <KeyRound className="h-4 w-4 text-blue-400" />
            Cloudflare Pages 环境变量与 KV 绑定清单
          </div>
          <div className="mt-4 divide-y divide-slate-800/80 text-xs">
            <div className="flex items-center justify-between gap-3 py-2">
              <code className="font-mono text-blue-300">QSON_KV</code>
              <span className="text-slate-400">KV 命名空间绑定（持久化存储白名单与卡密）</span>
            </div>
            <div className="flex items-center justify-between gap-3 py-2">
              <code className="font-mono text-blue-300">TG_BOT_TOKEN</code>
              <span className="text-slate-400">Telegram Bot Token（@BotFather 创建）</span>
            </div>
            <div className="flex items-center justify-between gap-3 py-2">
              <code className="font-mono text-blue-300">TG_ADMIN_IDS</code>
              <span className="text-slate-400">主管理员 TG 数字 ID，逗号分隔</span>
            </div>
            <div className="flex items-center justify-between gap-3 py-2">
              <code className="font-mono text-blue-300">TG_WEBHOOK_SECRET</code>
              <span className="text-slate-400">随机校验密钥，防止伪造 Webhook 请求</span>
            </div>
            <div className="flex items-center justify-between gap-3 py-2">
              <code className="font-mono text-blue-300">ADMIN_PASSWORD</code>
              <span className="text-slate-400">可选：固定后台密码（未填则网页首次初始化）</span>
            </div>
            <div className="flex items-center justify-between gap-3 py-2">
              <code className="font-mono text-blue-300">AUTH_SECRET</code>
              <span className="text-slate-400">可选：JWT/HMAC 签名密钥（未填由 QSON_KV 自动持久化）</span>
            </div>
          </div>
        </section>
      </div>

      <div className="space-y-6">
        <section className="rounded-xl border border-slate-800 bg-[#0F172A] p-5">
          <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
              <PackageCheck className="h-5 w-5 text-blue-400" />
              最新构建签名 APK 产物
            </div>
            <button
              type="button"
              onClick={() => void loadStatus()}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-300 whitespace-nowrap hover:bg-slate-800"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              刷新
            </button>
          </div>

          {apkInfo?.hasRelease && apkInfo.apkAssets && apkInfo.apkAssets.length > 0 ? (
            <div className="mt-4 space-y-3">
              <div className="text-xs text-slate-400">
                Release：<span className="font-semibold text-slate-100">{apkInfo.releaseName || apkInfo.tagName}</span>
              </div>
              <div className="divide-y divide-slate-800 rounded-lg border border-slate-800 bg-[#0B1120]">
                {apkInfo.apkAssets.map((asset) => (
                  <div
                    key={asset.name}
                    className="flex items-center justify-between gap-3 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-mono text-xs text-slate-100">
                        {asset.name}
                      </div>
                      <div className="mt-0.5 font-mono text-[11px] text-slate-400 tabular-nums">
                        {(asset.size / 1024 / 1024).toFixed(2)} MB · 下载 {asset.downloadCount} 次
                      </div>
                    </div>
                    <a
                      href={asset.downloadUrl}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white whitespace-nowrap hover:bg-blue-500"
                    >
                      <Download className="h-3.5 w-3.5" />
                      下载 APK
                    </a>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="mt-4 space-y-3 rounded-lg border border-slate-800 bg-[#0B1120] p-4 text-xs text-slate-400">
              <p>{apkInfo?.message || "正在检查 GitHub Releases..."}</p>
              <div className="flex flex-wrap items-center gap-2">
                {apkInfo?.actionsUrl && (
                  <a
                    href={apkInfo.actionsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-500"
                  >
                    打开 Actions 构建页
                  </a>
                )}
                {apkInfo?.latestRunUrl && (
                  <a
                    href={apkInfo.latestRunUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
                  >
                    查看最近构建 ({apkInfo.latestRunStatus || "unknown"})
                  </a>
                )}
                {apkInfo?.releasesUrl && (
                  <a
                    href={apkInfo.releasesUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
                  >
                    GitHub Releases
                  </a>
                )}
              </div>
            </div>
          )}
        </section>

        <section className="rounded-xl border border-slate-800 bg-[#0F172A] p-5">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-4 text-sm font-semibold text-slate-100">
            <Workflow className="h-5 w-5 text-blue-400" />
            GitHub Actions 自动化构建
          </div>
          <div className="mt-4 divide-y divide-slate-800/80 text-xs text-slate-400">
            <div className="pb-3">
              <div className="flex items-center gap-2 font-mono text-slate-200">
                <GitBranch className="h-3.5 w-3.5 text-blue-400" />
                .github/workflows/build-apk.yml
              </div>
              <p className="mt-1 leading-relaxed">
                自动从 <code className="font-mono text-slate-200">decoded_res/</code> 回编 APK（内嵌 <code className="font-mono text-slate-200">https://8833.cc.cd</code> 与设备 ID 桥接），完成 <code className="font-mono text-slate-200">zipalign</code> 与 <code className="font-mono text-slate-200">apksigner</code> V1/V2/V3 签名并发布 Release。建议在仓库 Secrets 配置 <code className="font-mono text-slate-200">KEYSTORE_BASE64</code>、<code className="font-mono text-slate-200">KEYSTORE_PASSWORD</code>、<code className="font-mono text-slate-200">KEY_ALIAS</code>、<code className="font-mono text-slate-200">KEY_PASSWORD</code> 以固定签名，实现覆盖升级免卸载。
              </p>
            </div>
            <div className="pt-3">
              <div className="flex items-center gap-2 font-mono text-slate-200">
                <Server className="h-3.5 w-3.5 text-blue-400" />
                .github/workflows/deploy-cloudflare-pages.yml
              </div>
              <p className="mt-1 leading-relaxed">
                构建静态导出 <code className="font-mono text-slate-200">out/</code> 并部署 <code className="font-mono text-slate-200">functions/</code> 到 Cloudflare Pages。
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
