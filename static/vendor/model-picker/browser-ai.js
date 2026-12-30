var $ = Object.defineProperty;
var S = (e, t, n) => t in e ? $(e, t, { enumerable: !0, configurable: !0, writable: !0, value: n }) : e[t] = n;
var p = (e, t, n) => S(e, typeof t != "symbol" ? t + "" : t, n);
import { M as h, l as k, r as j, a as N, f as d, p as g, v as I, P as C, s as x, i as P, b as U, c as K } from "./chunk-config.js";
const R = 3;
async function B(e, t, n) {
  var o, r;
  try {
    return { value: await n(e), candidate: e };
  } catch (a) {
    if (!(a instanceof h) || (o = t.signal) != null && o.aborted)
      throw a;
    const s = await k(e, t.signal).catch(() => {
      throw a;
    }), i = j(e.model, s, N[e.provider]);
    for (const c of i.slice(0, R)) {
      const l = { ...e, model: c };
      try {
        const u = await n(l);
        return (r = t.onModelReplaced) == null || r.call(t, { provider: e.provider, from: e.model, to: c }), { value: u, candidate: l };
      } catch (u) {
        if (!(u instanceof h))
          throw u;
      }
    }
    throw a;
  }
}
const D = 4096, L = "https://api.anthropic.com/v1/messages";
function q({ content: e, images: t = [] }) {
  return t.length ? [
    ...t.map(({ mimeType: n, data: o }) => ({ type: "image", source: { type: "base64", media_type: n, data: o } })),
    ...e ? [{ type: "text", text: e }] : []
  ] : e;
}
function F(e) {
  return e.filter((t) => t.role !== "system").map((t) => ({ role: t.role, content: q(t) }));
}
function J(e, t) {
  var n;
  return t ?? ((n = e.find((o) => o.role === "system")) == null ? void 0 : n.content);
}
function X(e, t, n, o) {
  const r = J(t, n.systemInstruction);
  return {
    model: e.model,
    max_tokens: n.maxTokens ?? D,
    ...r ? { system: r } : {},
    messages: F(t)
  };
}
function G(e) {
  return {
    "Content-Type": "application/json",
    "x-api-key": e.apiKey,
    "anthropic-version": "2023-06-01",
    "anthropic-dangerous-direct-browser-access": "true"
  };
}
const z = (e) => e.filter((t) => t.type === "text").map((t) => t.text ?? "").join("");
async function W(e, t, n = {}) {
  const o = await d(L, { method: "POST", headers: G(e), body: JSON.stringify(X(e, t, n)) }, n.signal, n.timeoutMs);
  if (!o.ok)
    throw await g(o);
  const r = await o.json();
  return z(r.content ?? []);
}
const H = 1024;
function V({ content: e, images: t = [] }) {
  return [
    ...t.map(({ mimeType: n, data: o }) => ({ inlineData: { mimeType: n, data: o } })),
    ...e || !t.length ? [{ text: e }] : []
  ];
}
function Y(e) {
  return e.filter((t) => t.role !== "system").map((t) => ({ role: t.role === "assistant" ? "model" : "user", parts: V(t) }));
}
function Q(e, t) {
  var n;
  return t ?? ((n = e.find((o) => o.role === "system")) == null ? void 0 : n.content);
}
function Z(e, t) {
  const n = Q(e, t.systemInstruction);
  return {
    contents: Y(e),
    generationConfig: {
      maxOutputTokens: t.maxTokens ?? H,
      ...t.jsonMode ? { responseMimeType: "application/json" } : {}
    },
    ...n ? { systemInstruction: { parts: [{ text: n }] } } : {}
  };
}
async function ee(e, t, n = {}) {
  var s, i, c, l, u;
  const o = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(e.model)}:generateContent`, r = await d(o, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": e.apiKey },
    body: JSON.stringify(Z(t, n))
  }, n.signal, n.timeoutMs);
  if (!r.ok)
    throw await g(r);
  return ((u = (l = (c = (i = (s = (await r.json()).candidates) == null ? void 0 : s[0]) == null ? void 0 : i.content) == null ? void 0 : c.parts) == null ? void 0 : l[0]) == null ? void 0 : u.text) ?? "";
}
const te = 1024;
function ne({ role: e, content: t, images: n = [] }) {
  return { role: e, content: t, ...n.length ? { images: n.map((o) => o.data) } : {} };
}
function oe(e, t) {
  return [...!e.some((r) => r.role === "system") && t ? [{ role: "system", content: t }] : [], ...e.map(ne)];
}
function re(e, t, n, o) {
  return {
    model: e.model,
    messages: oe(t, n.systemInstruction),
    stream: o,
    options: { num_predict: n.maxTokens ?? te }
  };
}
function E(e, t) {
  return e.status === 404 ? new h(`Ollama has no model named ${t} installed`) : new Error(`Ollama error: HTTP ${e.status}. Is Ollama running?`);
}
async function se(e, t, n, o) {
  if (!n.some((s) => {
    var i;
    return "images" in s && ((i = s.images) == null ? void 0 : i.length);
  }))
    return;
  const r = await d(`${e}/api/show`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model: t.model })
  }, o.signal, o.timeoutMs);
  if (!r.ok)
    throw E(r, t.model);
  const { capabilities: a } = await r.json();
  if (Array.isArray(a) && !a.includes("vision"))
    throw new Error(`Ollama model ${t.model} can't read images`);
}
async function ae(e, t, n = {}) {
  var s;
  const o = I(e.ollamaUrl);
  await se(o, e, t, n);
  const r = await d(`${o}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(re(e, t, n, !1))
  }, n.signal, n.timeoutMs);
  if (!r.ok)
    throw E(r, e.model);
  return ((s = (await r.json()).message) == null ? void 0 : s.content) ?? "";
}
const ie = 1024, ce = {
  openai: "https://api.openai.com/v1/chat/completions",
  groq: "https://api.groq.com/openai/v1/chat/completions"
};
function le({ content: e, images: t = [] }) {
  return t.length ? [
    ...t.map(({ mimeType: n, data: o }) => ({ type: "image_url", image_url: { url: `data:${n};base64,${o}` } })),
    ...e ? [{ type: "text", text: e }] : []
  ] : e;
}
function ue(e, t) {
  return [...!e.some((r) => r.role === "system") && t ? [{ role: "system", content: t }] : [], ...e.map((r) => ({ role: r.role, content: le(r) }))];
}
const me = (e, t) => ({
  [e === "openai" ? "max_completion_tokens" : "max_tokens"]: t.maxTokens ?? ie
}), de = ({ provider: e, model: t }) => e === "openai" && t.endsWith("-luna") ? { reasoning_effort: "none" } : {};
function pe(e, t, n, o) {
  return {
    model: e.model,
    ...me(e.provider, n),
    ...de(e),
    messages: ue(t, n.systemInstruction),
    ...n.jsonMode ? { response_format: { type: "json_object" } } : {}
  };
}
async function fe(e, t, n, o, r) {
  const a = await d(ce[e], {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${t.apiKey}` },
    body: JSON.stringify(pe(t, n, o))
  }, o.signal, o.timeoutMs);
  if (!a.ok)
    throw await g(a);
  return a;
}
async function he(e, t, n, o = {}) {
  var s, i, c;
  return ((c = (i = (s = (await (await fe(e, t, n, o)).json()).choices) == null ? void 0 : s[0]) == null ? void 0 : i.message) == null ? void 0 : c.content) ?? "";
}
class M extends Error {
  constructor() {
    super("No AI provider is configured — add a provider and key (or Ollama) in AI settings."), this.name = "NoProviderConfiguredError";
  }
}
class w extends Error {
  constructor(n) {
    super(`All configured AI providers failed: ${n.map((o) => `${o.provider} (${o.error})`).join("; ")}`);
    p(this, "attempts");
    this.name = "AllProvidersExhaustedError", this.attempts = n;
  }
}
function ye(e) {
  const t = [];
  for (const n of e.providers) {
    if (n.provider === "ollama") {
      t.push({ provider: "ollama", model: n.model, apiKey: "", ollamaUrl: e.ollamaUrl });
      continue;
    }
    for (const o of n.apiKeys)
      o && t.push({ provider: n.provider, model: n.model, apiKey: o, ollamaUrl: e.ollamaUrl });
  }
  return t;
}
function ge(e) {
  return typeof e == "string" ? [{ role: "user", content: e }] : e;
}
function we(e, t, n) {
  switch (e.provider) {
    case "gemini":
      return ee(e, t, n);
    case "anthropic":
      return W(e, t, n);
    case "ollama":
      return ae(e, t, n);
    case "openai":
    case "groq":
      return he(e.provider, e, t, n);
  }
}
async function v(e, t, n = {}) {
  const o = ye(e);
  if (o.length === 0)
    throw new M();
  const r = ge(t), a = [];
  for (const s of o)
    try {
      const { value: i } = await B(s, n, (c) => we(c, r, n));
      return i;
    } catch (i) {
      a.push({ provider: s.provider, error: i.message });
    }
  throw new w(a);
}
const ve = /no longer available|not found|does not exist|decommission|deprecat|retired|unknown model|invalid model|not supported/i;
function Oe(e) {
  return ve.test(e);
}
function O(e) {
  var t;
  return (((t = /(\d+(?:\.\d+)*)/.exec(e)) == null ? void 0 : t[1]) ?? "0").split(".").map(Number);
}
function Ae(e) {
  return [...e].sort((t, n) => {
    const [o, r] = [O(t), O(n)];
    for (let a = 0; a < Math.max(o.length, r.length); a++) {
      const s = (r[a] ?? 0) - (o[a] ?? 0);
      if (s !== 0) return s;
    }
    return 0;
  });
}
function Te(e, t) {
  const n = (o) => Ae(t.filter((r) => o.test(r)))[0] ?? null;
  switch (e) {
    case "gemini":
      return n(/^gemini-\d+(\.\d+)?-flash$/) ?? n(/^gemini-\d+(\.\d+)?-flash-lite$/);
    case "openai":
      return n(/^gpt-\d+(\.\d+)?-mini$/);
    case "anthropic":
      return t.find((o) => /^claude-haiku-/.test(o)) ?? null;
    case "groq":
      return n(/^openai\/gpt-oss-120b$/) ?? n(/^openai\/gpt-oss-20b$/) ?? n(/^llama-[\d.]+-.*-(versatile|instant)$/);
    default:
      return null;
  }
}
async function be(e, t, n = fetch) {
  switch (e) {
    case "gemini": {
      const o = await n(
        `https://generativelanguage.googleapis.com/v1beta/models?pageSize=200&key=${encodeURIComponent(t)}`
      );
      return ((await f(o)).models ?? []).filter((a) => {
        var s;
        return (s = a.supportedGenerationMethods) == null ? void 0 : s.includes("generateContent");
      }).map((a) => a.name.replace(/^models\//, ""));
    }
    case "anthropic": {
      const o = await n("https://api.anthropic.com/v1/models?limit=100", {
        headers: {
          "x-api-key": t,
          "anthropic-version": "2023-06-01",
          "anthropic-dangerous-direct-browser-access": "true"
        }
      });
      return A(await f(o));
    }
    case "openai":
    case "groq": {
      const r = await n(`${e === "openai" ? "https://api.openai.com/v1" : "https://api.groq.com/openai/v1"}/models`, {
        headers: { Authorization: `Bearer ${t}` }
      });
      return A(await f(r));
    }
    default:
      return [];
  }
}
async function f(e) {
  if (!e.ok) throw new Error(`model list ${e.status}`);
  return e.json();
}
function A(e) {
  return (e.data ?? []).flatMap((n) => typeof n.id == "string" ? [n.id] : []);
}
async function xe(e, t, n = fetch) {
  let o = !1;
  const r = await Promise.all(
    e.providers.map(async (s) => {
      const i = s.apiKeys[0];
      if (s.provider === "ollama" || !i) return s;
      try {
        const c = await be(s.provider, i, n);
        if (c.includes(s.model)) return s;
        const l = Te(s.provider, c) ?? C[s.provider].defaultModel;
        return l === s.model ? s : (o = !0, { ...s, model: l });
      } catch {
        return s;
      }
    })
  );
  if (!o) return null;
  const a = { ...e, providers: r };
  return x(a, void 0, t), a;
}
const y = { config: "shas-radar:ai-config" }, Ee = 4e3;
class m extends Error {
  constructor(n, o) {
    super(o);
    p(this, "code");
    this.name = "BrowserAiError", this.code = n;
  }
}
function Me(e) {
  if (typeof e != "object" || e === null) return !1;
  const { role: t, content: n } = e;
  return (t === "user" || t === "assistant") && typeof n == "string";
}
function _e(e) {
  if (typeof e == "object" && e !== null) {
    const { system: t, messages: n } = e;
    if (typeof t == "string" && Array.isArray(n) && n.every(Me))
      return { system: t, messages: n };
  }
  throw new m("invalid_prompt", "The server returned an unexpected analysis prompt.");
}
function T(e) {
  return e instanceof m ? e : e instanceof M ? new m("no_credential", e.message) : e instanceof w ? new m("all_providers_exhausted", e.message) : new m("provider_error", e instanceof Error ? e.message : String(e));
}
function $e(e, t, n) {
  return {
    hasOwnKey: () => P(e()),
    async complete(o) {
      const { system: r, messages: a } = _e(o), s = {
        systemInstruction: r,
        maxTokens: Ee,
        ...n && { onModelReplaced: n }
      };
      try {
        return await v(e(), a, s);
      } catch (i) {
        if (t && i instanceof w && Oe(i.message)) {
          const c = await t(e());
          if (c)
            try {
              return await v(c, a, s);
            } catch (l) {
              throw T(l);
            }
        }
        throw T(i);
      }
    }
  };
}
const b = () => K(void 0, y), _ = $e(
  b,
  (e) => xe(e, y),
  (e) => x(U(b(), e), void 0, y)
);
function je() {
  return _.hasOwnKey();
}
function Ne(e) {
  return _.complete(e);
}
export {
  m as BrowserAiError,
  Ne as completeAnalysis,
  $e as createBrowserAi,
  je as hasOwnKey
};
