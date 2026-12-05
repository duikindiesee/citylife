import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  DEVICE_ID_STORAGE_KEY,
  KOOKER_CLEAR_PATH,
  KOOKER_COOKIE_PATH,
  KOOKER_REFRESH_PATH,
  getAuthClient,
  resetSharedAuthClient,
} from "../src/colony/authClient";
import { AuthGate } from "../src/colony/ui/AuthGate";

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
}

function fakeJwtWithDeviceId(
  expEpochMs: number,
  deviceId: string | null,
  email = "legacy@example.invalid",
): string {
  const payload = btoa(
    JSON.stringify({
      sub: email,
      userId: "user-1",
      exp: Math.floor(expEpochMs / 1000),
      deviceId,
    }),
  )
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=/g, "");
  return `eyJhbGciOiJub25lIn0.${payload}.sig`;
}

function setupMountedDOM(search = "") {
  (globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

  class MockHTMLElement {}
  class MockHTMLIFrameElement extends MockHTMLElement {}

  for (const type of [
    "Element",
    "HTMLElement",
    "HTMLCanvasElement",
    "HTMLDivElement",
    "HTMLButtonElement",
    "HTMLInputElement",
    "HTMLFormElement",
    "HTMLTextAreaElement",
    "HTMLSelectElement",
    "HTMLAnchorElement",
    "HTMLImageElement",
    "HTMLSpanElement",
    "SVGElement",
  ]) {
    vi.stubGlobal(type, class extends MockHTMLElement {});
  }
  vi.stubGlobal("HTMLIFrameElement", MockHTMLIFrameElement);

  let mockDoc: Record<string, unknown>;
  const createMockNode = (tag: string): Record<string, unknown> => {
    const nodeListeners = new Map<string, Set<(e: unknown) => void>>();
    const propsStore: Record<string, unknown> = {};
    const baseNode: Record<string, unknown> = {
      tagName: tag.toUpperCase(),
      clientWidth: 800,
      clientHeight: 600,
      style: {},
      children: [] as unknown[],
      parentNode: null,
      ownerDocument: undefined as unknown,
      nodeType: 1,
      _listeners: nodeListeners,
      getAttribute: (attr: string) =>
        (baseNode[attr] as unknown) ?? (baseNode[`data-${attr}`] as unknown) ?? null,
      setAttribute: (attr: string, val: unknown) => {
        baseNode[attr] = val;
        propsStore[attr] = val;
      },
      removeAttribute: (attr: string) => {
        delete baseNode[attr];
      },
      hasAttribute: (attr: string) => baseNode[attr] != null,
      addEventListener: (evt: string, fn: (e: unknown) => void) => {
        if (!nodeListeners.has(evt)) nodeListeners.set(evt, new Set());
        nodeListeners.get(evt)!.add(fn);
      },
      removeEventListener: (evt: string, fn: (e: unknown) => void) => {
        nodeListeners.get(evt)?.delete(fn);
      },
      dispatchEvent: () => {},
      focus: () => {},
      blur: () => {},
      appendChild: (child: Record<string, unknown>) => {
        child.parentNode = baseNode;
        (baseNode.children as unknown[]).push(child);
        return child;
      },
      removeChild: (child: Record<string, unknown>) => {
        const arr = baseNode.children as unknown[];
        const idx = arr.indexOf(child);
        if (idx !== -1) arr.splice(idx, 1);
        child.parentNode = null;
        return child;
      },
      insertBefore: (newChild: Record<string, unknown>, refChild: unknown) => {
        const arr = baseNode.children as unknown[];
        const idx = arr.indexOf(refChild);
        if (idx !== -1) arr.splice(idx, 0, newChild);
        else arr.push(newChild);
        newChild.parentNode = baseNode;
        return newChild;
      },
    };
    return new Proxy(baseNode, {
      get(target, prop, receiver) {
        if (prop in target) return Reflect.get(target, prop, receiver);
        return propsStore[prop as string];
      },
      set(target, prop, value, receiver) {
        if (prop in target) return Reflect.set(target, prop, value, receiver);
        propsStore[prop as string] = value;
        return true;
      },
      ownKeys(target) {
        return Array.from(new Set([...Reflect.ownKeys(target), ...Reflect.ownKeys(propsStore)]));
      },
      getOwnPropertyDescriptor(target, prop) {
        if (prop in target) return Reflect.getOwnPropertyDescriptor(target, prop);
        if (prop in propsStore) {
          return {
            value: propsStore[prop as string],
            writable: true,
            enumerable: true,
            configurable: true,
          };
        }
        return undefined;
      },
    });
  };

  mockDoc = {
    nodeType: 9,
    createElement: (tag: string) => {
      const el = createMockNode(tag);
      el.ownerDocument = mockDoc;
      return el;
    },
    createElementNS: (_ns: string, tag: string) => {
      const el = createMockNode(tag);
      el.ownerDocument = mockDoc;
      return el;
    },
    createTextNode: (text: string) => ({ nodeType: 3, nodeValue: text }),
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => {},
    body: createMockNode("body"),
    defaultView: globalThis,
    HTMLIFrameElement: MockHTMLIFrameElement,
  };
  (mockDoc.body as Record<string, unknown>).ownerDocument = mockDoc;

  const windowListeners = new Map<string, Set<(e: unknown) => void>>();
  vi.stubGlobal("window", globalThis);
  vi.stubGlobal("document", mockDoc);
  vi.stubGlobal("location", {
    hostname: "citylife.example.invalid",
    search,
    origin: "https://citylife.example.invalid",
  });
  vi.stubGlobal("addEventListener", (evt: string, fn: (e: unknown) => void) => {
    if (!windowListeners.has(evt)) windowListeners.set(evt, new Set());
    windowListeners.get(evt)!.add(fn);
  });
  vi.stubGlobal("removeEventListener", (evt: string, fn: (e: unknown) => void) => {
    windowListeners.get(evt)?.delete(fn);
  });
  vi.stubGlobal("dispatchEvent", (evt: { type: string }) => {
    windowListeners.get(evt.type)?.forEach((fn) => fn(evt));
  });

  return mockDoc.createElement as (tag: string) => any;
}

function collectText(node: any): string {
  if (!node) return "";
  if (node.nodeType === 3) return String(node.nodeValue ?? "");
  const own = typeof node.textContent === "string" ? node.textContent : "";
  const children = Array.isArray(node.children)
    ? node.children.map(collectText).join(" ")
    : "";
  return `${own} ${children}`.trim();
}

function findNode(node: any, predicate: (n: any) => boolean): any {
  if (!node) return null;
  if (predicate(node)) return node;
  for (const child of node.children || []) {
    const found = findNode(child, predicate);
    if (found) return found;
  }
  return null;
}

function getReactProps(node: any): any {
  if (!node) return null;
  for (const key of Object.keys(node)) {
    if (key.startsWith("__reactProps$")) {
      return node[key];
    }
  }
  return null;
}

describe("AuthGate reactive session invalidation recovery", () => {
  beforeEach(() => {
    resetSharedAuthClient();
  });

  afterEach(() => {
    resetSharedAuthClient();
    vi.unstubAllGlobals();
  });

  it("automatically transitions mounted AuthGate back to LoginScreen on 401/403 refresh invalidation without reload", async () => {
    for (const status of [401, 403] as const) {
      resetSharedAuthClient();
      const createElement = setupMountedDOM("");
      const ls = createMemoryStorage();
      const ss = createMemoryStorage();
      ls.setItem(DEVICE_ID_STORAGE_KEY, "browser-device-77");
      vi.stubGlobal("localStorage", ls);
      vi.stubGlobal("sessionStorage", ss);

      const now = Date.now();
      const expiredAccess = fakeJwtWithDeviceId(now - 60_000, null);
      const legacyRefresh = fakeJwtWithDeviceId(now + 86_400_000, null);
      ss.setItem(
        "citylife.session.v5",
        JSON.stringify({
          token: expiredAccess,
          refreshToken: legacyRefresh,
          expiresAt: now - 60_000,
          operator: {
            id: "LegacyPlayer",
            userId: "user-1",
            scopes: ["newcomer:read"],
            roles: ["CITYLIFE_PLAYER"],
          },
        }),
      );

      let clearCalled = 0;
      vi.stubGlobal("fetch", async (url: string) => {
        if (url === KOOKER_REFRESH_PATH) {
          return {
            ok: false,
            status,
            json: async () => ({
              message: status === 403 ? "Device ID mismatch" : "Invalid refresh token",
            }),
          };
        }
        if (url === KOOKER_CLEAR_PATH) {
          clearCalled++;
          return { ok: true, status: 200, json: async () => ({}) };
        }
        return { ok: false, status: 404, json: async () => ({}) };
      });

      const container = createElement("div");
      let root: Root | null = null;
      await act(async () => {
        root = createRoot(container);
        root.render(
          React.createElement(
            AuthGate,
            null,
            React.createElement("div", { "data-testid": "protected-world" }, "World Ready"),
          ),
        );
      });

      expect(collectText(container)).toContain("World Ready");
      expect(findNode(container, (n) => n.placeholder === "kooker email")).toBeNull();

      // Simulate StarterWorldGate / API consumer calling getValidToken() which fails 401/403
      await act(async () => {
        const tok = await getAuthClient().getValidToken();
        expect(tok).toBeNull();
      });

      // Mounted AuthGate automatically switches to LoginScreen without page reload
      expect(collectText(container)).not.toContain("World Ready");
      expect(collectText(container)).toContain("Enter the Kookerverse");
      expect(findNode(container, (n) => n.placeholder === "kooker email")).not.toBeNull();
      expect(findNode(container, (n) => n.placeholder === "password")).not.toBeNull();
      expect(ss.getItem("citylife.session.v5")).toBeNull();
      expect(ls.getItem(DEVICE_ID_STORAGE_KEY)).toBe("browser-device-77");
      expect(clearCalled).toBe(1);

      await act(async () => {
        root?.unmount();
      });
    }
  });

  it("preserves ?login=1 forceLogin behavior until user signs in via LoginScreen, then recovers on invalidation", async () => {
    const createElement = setupMountedDOM("?login=1");
    const ls = createMemoryStorage();
    const ss = createMemoryStorage();
    ls.setItem(DEVICE_ID_STORAGE_KEY, "browser-device-force");
    vi.stubGlobal("localStorage", ls);
    vi.stubGlobal("sessionStorage", ss);

    const now = Date.now();
    const validAccess = fakeJwtWithDeviceId(now + 3600_000, "browser-device-force");
    const validRefresh = fakeJwtWithDeviceId(now + 86_400_000, "browser-device-force");
    ss.setItem(
      "citylife.session.v5",
      JSON.stringify({
        token: validAccess,
        refreshToken: validRefresh,
        deviceId: "browser-device-force",
        expiresAt: now + 3600_000,
        operator: {
          id: "ExistingPlayer",
          userId: "user-1",
          scopes: ["newcomer:read"],
          roles: ["CITYLIFE_PLAYER"],
        },
      }),
    );

    vi.stubGlobal("fetch", async (url: string) => {
      if (url.includes("/auth/basic")) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            accessToken: validAccess,
            refreshToken: validRefresh,
            user: { name: "SignedInPlayer" },
          }),
        };
      }
      if (url === KOOKER_COOKIE_PATH || url === KOOKER_CLEAR_PATH) {
        return { ok: true, status: 200, json: async () => ({}) };
      }
      return { ok: false, status: 404, json: async () => ({}) };
    });

    const container = createElement("div");
    let root: Root | null = null;
    await act(async () => {
      root = createRoot(container);
      root.render(
        React.createElement(
          AuthGate,
          null,
          React.createElement("div", { "data-testid": "protected-world" }, "World Ready"),
        ),
      );
    });

    // ?login=1 still shows LoginScreen even with a cached session
    expect(collectText(container)).not.toContain("World Ready");
    const emailInput = findNode(container, (n) => n.placeholder === "kooker email");
    const passInput = findNode(container, (n) => n.placeholder === "password");
    const form = findNode(container, (n) => n.tagName === "FORM");
    expect(emailInput).not.toBeNull();
    expect(passInput).not.toBeNull();
    expect(form).not.toBeNull();

    // User signs in via LoginScreen -> onAuthed renders protected children
    await act(async () => {
      getReactProps(emailInput).onChange({ target: { value: "player@example.invalid" } });
      getReactProps(passInput).onChange({ target: { value: "pw" } });
    });
    await act(async () => {
      await getReactProps(form).onSubmit({ preventDefault: () => {} });
    });

    expect(collectText(container)).toContain("World Ready");

    // Subsequent logout / invalidation still returns to LoginScreen
    await act(async () => {
      await getAuthClient().logout();
    });
    expect(collectText(container)).not.toContain("World Ready");
    expect(findNode(container, (n) => n.placeholder === "kooker email")).not.toBeNull();

    await act(async () => {
      root?.unmount();
    });
  });
});
