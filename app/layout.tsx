import type { Metadata } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const sansFont = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const monoFont = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

const APP_TITLE = "QSON助手 · 8833.cc.cd";
const APP_DESCRIPTION =
  "QSON助手控制台与 APK 授权后端：支持 Telegram Bot 管理员审批授权、174 款机型伪装模块、4 套游戏清理脚本与全量解码资源浏览。";

export const metadata: Metadata = {
  title: APP_TITLE,
  description: APP_DESCRIPTION,
  openGraph: {
    title: APP_TITLE,
    description: APP_DESCRIPTION,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="zh-CN"
      className={`dark ${sansFont.variable} ${monoFont.variable}`}
    >
      <body className="min-h-screen bg-[#0B1120] font-sans text-slate-100 antialiased selection:bg-blue-500/30 selection:text-white">
        {children}
      </body>
    </html>
  );
}
