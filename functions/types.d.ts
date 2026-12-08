export {};

declare global {
  interface Fetcher {
    fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>;
  }

  interface KVNamespace {
    get(key: string, type?: "text"): Promise<string | null>;
    get<T = unknown>(key: string, type: "json"): Promise<T | null>;
    put(
      key: string,
      value: string,
      options?: { expirationTtl?: number }
    ): Promise<void>;
    delete(key: string): Promise<void>;
  }

  interface PagesEnv {
    ASSETS: Fetcher;
    QSON_KV?: KVNamespace;
    GITHUB_REPO?: string;
    GITHUB_TOKEN?: string;
    BACKEND_URL?: string;
    TG_BOT_TOKEN?: string;
    TG_ADMIN_IDS?: string;
    TG_WEBHOOK_SECRET?: string;
    ADMIN_PASSWORD?: string;
    AUTH_SECRET?: string;
    ALLOWED_TG_IDS?: string;
  }

  interface EventContext<
    Env = PagesEnv,
    P extends string = string,
    Data = Record<string, unknown>,
  > {
    request: Request & { cf?: { colo?: string; country?: string } };
    functionPath: string;
    waitUntil: (promise: Promise<unknown>) => void;
    passThroughOnException: () => void;
    next: (input?: Request | string, init?: RequestInit) => Promise<Response>;
    env: Env;
    params: Record<P, string>;
    data: Data;
  }

  type PagesFunction<
    Env = PagesEnv,
    P extends string = string,
    Data = Record<string, unknown>,
  > = (
    context: EventContext<Env, P, Data>
  ) => Response | Promise<Response>;
}
