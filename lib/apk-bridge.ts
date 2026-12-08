"use client";

export interface QsonNativeBridge {
  getPlatform?: () => string;
  getBackendUrl?: () => string;
  getDeviceId?: () => string;
  getSavedTgId?: () => string;
  saveTgId?: (tgId: string) => void;
  checkRoot?: () => boolean;
  rebootDevice?: () => boolean;
  getAppVersionCode?: () => number;
  getAppVersionName?: () => string;
  launchPackage?: (packageName: string) => boolean;
  saveBase64File?: (filename: string, base64Data: string) => string;
  startRootScript?: (taskId: string, scriptContent: string) => string;
  startFlashModule?: (
    taskId: string,
    moduleId: string,
    base64Zip: string
  ) => string;
}

type TaskLogHandler = (line: string) => void;
type TaskDoneHandler = (exitCode: number) => void;

const logListeners = new Map<string, TaskLogHandler>();
const doneListeners = new Map<string, TaskDoneHandler>();
let handlersBound = false;

function decodeBase64Utf8(b64: string): string {
  try {
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
  } catch {
    return b64;
  }
}

function ensureWindowHandlers() {
  if (typeof window === "undefined" || handlersBound) return;
  handlersBound = true;
  const win = window as unknown as {
    __qsonOnTaskLog?: (taskId: string, b64Line: string) => void;
    __qsonOnTaskDone?: (taskId: string, exitCode: number) => void;
  };
  win.__qsonOnTaskLog = (taskId: string, b64Line: string) => {
    const cb = logListeners.get(taskId);
    if (cb) cb(decodeBase64Utf8(b64Line));
  };
  win.__qsonOnTaskDone = (taskId: string, exitCode: number) => {
    const cb = doneListeners.get(taskId);
    logListeners.delete(taskId);
    doneListeners.delete(taskId);
    if (cb) cb(exitCode);
  };
}

export function getNativeBridge(): QsonNativeBridge | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as { QsonBridge?: QsonNativeBridge };
  if (win.QsonBridge?.getPlatform?.() === "android-apk") {
    return win.QsonBridge;
  }
  return null;
}

export function isApkClient(): boolean {
  return getNativeBridge() !== null;
}

export function getApkDeviceId(): string | null {
  const id = getNativeBridge()?.getDeviceId?.();
  return id && id !== "unknown" ? id : null;
}

export function getSavedApkTgId(): string {
  return getNativeBridge()?.getSavedTgId?.() || "";
}

export function saveApkTgId(tgId: string): void {
  getNativeBridge()?.saveTgId?.(tgId);
}

export function checkApkRoot(): boolean {
  return Boolean(getNativeBridge()?.checkRoot?.());
}

export function rebootApkDevice(): boolean {
  return Boolean(getNativeBridge()?.rebootDevice?.());
}

export function getApkVersionInfo(): {
  versionCode: number;
  versionName: string;
} | null {
  const bridge = getNativeBridge();
  if (!bridge) return null;
  const versionCode = Number(bridge.getAppVersionCode?.() || 0);
  const versionName = String(bridge.getAppVersionName?.() || "").trim();
  if (!versionCode && !versionName) return null;
  return { versionCode, versionName: versionName || "0.0.0" };
}

export function launchApkPackage(packageName: string): boolean {
  const clean = packageName.trim();
  if (!clean) return false;
  return Boolean(getNativeBridge()?.launchPackage?.(clean));
}

export async function arrayBufferToBase64(buf: ArrayBuffer): Promise<string> {
  const bytes = new Uint8Array(buf);
  const chunkSize = 0x8000;
  let binary = "";
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

export async function saveBlobViaApk(
  filename: string,
  blob: Blob
): Promise<string> {
  const bridge = getNativeBridge();
  if (!bridge?.saveBase64File) {
    throw new Error("当前 APK 版本不支持原生文件保存");
  }
  const b64 = await arrayBufferToBase64(await blob.arrayBuffer());
  const savedPath = bridge.saveBase64File(filename, b64);
  if (!savedPath) {
    throw new Error("写入手机存储失败，请检查存储权限");
  }
  return savedPath;
}

export function runApkRootScript(
  scriptContent: string,
  onLog: (line: string) => void
): Promise<number> {
  const bridge = getNativeBridge();
  if (!bridge?.startRootScript) {
    return Promise.reject(new Error("当前 APK 版本不支持 Root 脚本执行"));
  }
  ensureWindowHandlers();
  const taskId = `script_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
  return new Promise<number>((resolve, reject) => {
    logListeners.set(taskId, onLog);
    doneListeners.set(taskId, resolve);
    const status = bridge.startRootScript!(taskId, scriptContent);
    if (status !== "started") {
      logListeners.delete(taskId);
      doneListeners.delete(taskId);
      reject(new Error("无法创建本地临时脚本文件"));
    }
  });
}

export function runApkFlashModule(
  moduleId: string,
  base64Zip: string,
  onLog: (line: string) => void
): Promise<number> {
  const bridge = getNativeBridge();
  if (!bridge?.startFlashModule) {
    return Promise.reject(new Error("当前 APK 版本不支持模块刷入"));
  }
  ensureWindowHandlers();
  const taskId = `flash_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
  return new Promise<number>((resolve, reject) => {
    logListeners.set(taskId, onLog);
    doneListeners.set(taskId, resolve);
    const status = bridge.startFlashModule!(taskId, moduleId, base64Zip);
    if (status !== "started") {
      logListeners.delete(taskId);
      doneListeners.delete(taskId);
      reject(new Error("无法写入本地模块压缩包"));
    }
  });
}
