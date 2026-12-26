"use client";
import { useEffect, useState, useRef } from "react";
import { useForm } from "react-hook-form";
import {
  ArrowRight,
  ArrowLeft,
  LogIn,
  UserRoundPlus,
  KeyRound,
  Building2,
  Check,
  ChevronDown,
  Eye,
  EyeOff,
  Globe2,
  LockKeyhole,
  Mail,
  Moon,
  Sun,
  LoaderCircle,
  ShieldCheck,
  X,
} from "lucide-react";
import { createClient } from "@supabase/supabase-js";
import { Button as B } from "@/components/ui/button";
import { translate } from "@/lib/i18n";
import type { Row, State } from "@/lib/model";
import Workspace from "./workspace";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
export const sb = url
  ? createClient(url, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)
  : null;
export function Brand() {
  return (
    <div className="brand">
      <img alt="" src="/mark.svg" />
      <strong>METAL PROM</strong>
      <b>ERP</b>
    </div>
  );
}
export async function api(op: string, x: Row = {}, rev?: number, rid?: string) {
  const token = sb
    ? (await sb.auth.getSession()).data.session?.access_token
    : "";
  const res = await fetch("/api/erp", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Metal": "1",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: JSON.stringify({ op, x, rev, rid }),
  });
  const data = await res.json();
  if (data.error) throw Error(data.error);
  return data;
}
export type AppState = State & { me: Row };
export type Props = {
  s: AppState;
  t: (key: string) => string;
  run: (op: string, x?: Row) => Promise<any>;
  notify: (m: string, bad?: boolean) => void;
  tools: React.ReactNode;
  busy: boolean;
};
function Welcome({ t }: { t: (k: string) => string }) {
  const [index, setIndex] = useState(0);
  const sections = [
    ["steel", "tagline", "tagline2", "subtitle"],
    ["factory", "orderLead", "orderEnd", "orderSub"],
  ];
  const [photo, top, end, sub] = sections[index];
  return (
    <div className="photo">
      <div key={photo} className={"cover " + photo} aria-hidden="true" />
      <Brand />
      <div className="story">
        <div key={index} aria-live="polite">
          <h2>
            {t(top)}
            <br />
            {t(end)}
          </h2>
          <p>{t(sub)}</p>
        </div>
        <div className="slideNav">
          <div className="pageCount" aria-hidden="true">
            <b>0{index + 1}</b>
            <span>
              <i style={{ transform: "translateX(" + 100 * index + "%)" }} />
            </span>
            02
          </div>
          <button
            className="icon"
            type="button"
            aria-label={t("previousSlide")}
            onClick={() =>
              setIndex((index + sections.length - 1) % sections.length)
            }
          >
            <ArrowLeft />
          </button>
          <button
            className="icon"
            type="button"
            aria-label={t("nextSlide")}
            onClick={() => setIndex((index + 1) % sections.length)}
          >
            <ArrowRight />
          </button>
        </div>
      </div>
    </div>
  );
}
export default function Client() {
  const [lang, L] = useState(0),
    [dark, T] = useState(false),
    [s, S] = useState<AppState>(),
    [mode, M] = useState("loading"),
    [show, V] = useState(false),
    [toast, N] = useState<Row>(),
    [busy, Bu] = useState(false),
    [invite, I] = useState(""),
    [factor, F] = useState("");
  const { register, handleSubmit, reset } = useForm<Row>();
  const t = translate(lang),
    timer = useRef<any>(0),
    lock = useRef(false),
    state = useRef<AppState | undefined>(undefined),
    epoch = useRef(0);
  function notify(m: string, bad = false) {
    N({ m, bad });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => N(undefined), 4200);
  }
  function update(data: any) {
    if (data.same) return;
    if (data.guest) {
      S(undefined);
      state.current = undefined;
      M("login");
    }
    if (data.setup) {
      const code =
        new URLSearchParams(location.search).get("invite") ||
        sessionStorage.getItem("mp-invite") ||
        "";
      I(code);
      M(code ? "join" : "create");
    }
    if (data.state) {
      if (
        state.current?.id === data.state.id &&
        state.current!.rev > data.state.rev
      )
        return;
      state.current = data.state;
      S(data.state);
      M("app");
      sessionStorage.removeItem("mp-invite");
      if (location.search) history.replaceState(null, "", "/");
    }
  }
  async function refresh() {
    const gen = epoch.current;
    try {
      const d = await api("read", {}, state.current?.rev);
      if (gen === epoch.current) update(d);
    } catch (e: any) {
      if (e.message === "mfa" && sb) {
        F((await sb.auth.mfa.listFactors()).data?.totp[0]?.id || "");
        M("mfa");
        return;
      }
      if (e.message === "denied") {
        S(undefined);
        state.current = undefined;
        M("denied");
      } else if (!state.current) M("login");
      notify(e.message, true);
    }
  }
  useEffect(() => {
    L(Number(localStorage.getItem("mp-lang")) || 0);
    T(localStorage.getItem("mp-mode") === "dark");
    const invitation = new URLSearchParams(location.search).get("invite");
    if (invitation) {
      sessionStorage.setItem("mp-invite", invitation);
      I(invitation);
    }
    if ("serviceWorker" in navigator)
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    if (location.hash.includes("type=recovery")) M("reset");
    else refresh();
    const auth = sb?.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") M("reset");
    });
    return () => auth?.data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    document.documentElement.lang = ["uz", "ru", "en"][lang];
  }, [lang]);
  useEffect(() => {
    if (!s?.id) return;
    const interval = setInterval(refresh, sb ? 15000 : 1600);
    const channel = sb
      ?.channel("erp-" + s.id)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "companies",
          filter: "id=eq." + s.id,
        },
        refresh,
      )
      .subscribe();
    return () => {
      clearInterval(interval);
      if (channel) sb?.removeChannel(channel);
    };
  }, [s?.id]);
  async function run(op: string, x: Row = {}) {
    if (lock.current) return;
    lock.current = true;
    Bu(true);
    try {
      if (["others", "logout"].includes(op)) {
        if (sb) {
          const { error } = await sb.auth.signOut({
            scope: op === "others" ? "others" : "local",
          });
          if (error) throw error;
        } else await api(op);
        if (op === "logout") {
          epoch.current++;
          update({ guest: true });
          history.replaceState(null, "", "/");
          sessionStorage.removeItem("mp-invite");
          I("");
          reset();
          return true;
        }
        notify("saved");
        return true;
      }
      if (["login", "signup", "forgot", "reset", "mfa"].includes(op)) {
        if (sb) {
          const a = sb.auth,
            redirectTo = location.origin + location.search;
          const res =
            op === "login"
              ? await a.signInWithPassword({
                  email: x.email,
                  password: x.password,
                })
              : op === "signup"
                ? await a.signUp({
                    email: x.email,
                    password: x.password,
                    options: { emailRedirectTo: redirectTo },
                  })
                : op === "forgot"
                  ? await a.resetPasswordForEmail(x.email, {
                      redirectTo: location.origin,
                    })
                  : op === "mfa"
                    ? await a.mfa.challengeAndVerify({
                        factorId: factor,
                        code: x.code,
                      })
                    : await a.updateUser({ password: x.password });
          if (res.error)
            throw Error(op === "login" ? "credentials" : "invalid");
          if (
            op === "forgot" ||
            (op === "signup" && !(res.data as any)?.session)
          ) {
            notify("checkEmail");
            M("login");
            reset();
            return;
          }
        } else await api(op, x);
        reset();
        await refresh();
        return true;
      }
      for (const k of ["image", "receipt"])
        if (x[k] instanceof File) {
          const f = x[k];
          if (f.size > 2097152) throw Error("invalid");
          const data = await new Promise<string>((resolve, reject) => {
            const r = new FileReader();
            r.onload = () => resolve(String(r.result).split(",")[1]);
            r.onerror = reject;
            r.readAsDataURL(f);
          });
          x[k] = (await api("upload", { body: data, mime: f.type })).id;
        }
      const result = await api(op, x, s?.rev, crypto.randomUUID());
      update(result);
      notify("saved");
      return result;
    } catch (e: any) {
      notify(e.message, true);
      if (e.message === "stale") await refresh();
    } finally {
      lock.current = false;
      Bu(false);
    }
  }
  const tools = (
    <div className="tools">
      <div className="lang">
        <Globe2 />
        <select
          aria-label="Language"
          value={lang}
          onChange={(e) => {
            L(+e.target.value);
            localStorage.setItem("mp-lang", e.target.value);
          }}
        >
          {["O‘zbekcha", "Русский", "English"].map((v, i) => (
            <option key={i} value={i}>
              {v}
            </option>
          ))}
        </select>
        <ChevronDown />
      </div>
      <button
        className="icon"
        aria-label={t("theme")}
        onClick={() => {
          T(!dark);
          localStorage.setItem("mp-mode", !dark ? "dark" : "light");
        }}
      >
        {dark ? <Sun /> : <Moon />}
      </button>
    </div>
  );
  const setup = ["create", "join"].includes(mode),
    sign = ["login", "signup"].includes(mode);
  return (
    <div className={dark ? "dark root" : "root"}>
      {toast && (
        <button
          role="alert"
          onClick={() => N(undefined)}
          className={"toast " + (toast.bad ? "bad" : "")}
        >
          {toast.bad ? <X /> : <Check />}
          {t(toast.m) === toast.m ? t("failed") : t(toast.m)}
        </button>
      )}
      {busy && <div className="progress" />}
      {mode === "app" && s ? (
        <Workspace {...{ s, t, run, notify, tools, busy }} />
      ) : mode === "loading" ? (
        <div className="loading">
          <Brand />
          <LoaderCircle className="animate-spin" />
        </div>
      ) : (
        <main className="auth">
          <Welcome t={t} />
          <section>
            <header>{tools}</header>
            <form
              className="authbody"
              onSubmit={handleSubmit((x) => run(mode, { ...x, token: invite }))}
              key={mode}
            >
              <div className="entryBadge" aria-hidden="true">
                {mode === "signup" ? (
                  <UserRoundPlus />
                ) : setup ? (
                  <Building2 />
                ) : mode === "login" ? (
                  <LogIn />
                ) : (
                  <KeyRound />
                )}
              </div>
              <h1>{t(mode)}</h1>
              <p>
                {mode === "login"
                  ? t("welcome")
                  : mode === "signup"
                    ? t("joinHint")
                    : setup
                      ? t("setupHint")
                      : t("subtitle")}
              </p>
              {setup ? (
                <>
                  <label>
                    {t("fullName")}
                    <input required {...register("name")} />
                  </label>
                  {mode === "create" && (
                    <label>
                      {t("company")}
                      <input
                        required
                        defaultValue="OOO METAL PROM TASHKENT"
                        {...register("company")}
                      />
                    </label>
                  )}
                </>
              ) : (
                <>
                  {(sign || mode === "forgot") && (
                    <label>
                      {t("email")}
                      <div className="input-icon">
                        <Mail />
                        <input
                          required
                          autoComplete="email"
                          type="email"
                          placeholder="name@metalprom.uz"
                          {...register("email")}
                        />
                      </div>
                    </label>
                  )}
                  {(sign || mode === "reset") && (
                    <label>
                      <span className="line">
                        {t("password")}
                        {sb && mode === "login" && (
                          <button
                            className="link"
                            type="button"
                            onClick={() => M("forgot")}
                          >
                            {t("forgot")}
                          </button>
                        )}
                      </span>
                      <div className="input-icon">
                        <LockKeyhole />
                        <input
                          minLength={10}
                          required
                          type={show ? "text" : "password"}
                          placeholder={
                            mode === "login" ? "••••••••••" : t("pwdHint")
                          }
                          autoComplete={
                            mode === "login"
                              ? "current-password"
                              : "new-password"
                          }
                          {...register("password")}
                        />
                        <button
                          type="button"
                          className="icon"
                          aria-label={t(show ? "hidePassword" : "showPassword")}
                          aria-pressed={show}
                          onClick={() => V(!show)}
                        >
                          {show ? <EyeOff /> : <Eye />}
                        </button>
                      </div>
                    </label>
                  )}
                  {mode === "mfa" && (
                    <label>
                      {t("code")}
                      <input required {...register("code")} />
                    </label>
                  )}
                </>
              )}
              {mode !== "denied" && (
                <B disabled={busy} variant="default" className="w-full">
                  {t(
                    mode === "login"
                      ? "enter"
                      : mode === "forgot"
                        ? "reset"
                        : setup
                          ? mode
                          : "next",
                  )}{" "}
                  <ArrowRight />
                </B>
              )}
              <div className="authlink">
                {sign && (
                  <span>{t(mode === "login" ? "noAccount" : "exists")}</span>
                )}
                <button
                  type="button"
                  className="link"
                  onClick={() =>
                    setup || mode === "denied"
                      ? run("logout")
                      : M(mode === "login" ? "signup" : "login")
                  }
                >
                  {t(
                    setup || mode === "denied"
                      ? "logout"
                      : mode === "login"
                        ? "signup"
                        : "login",
                  )}
                </button>
              </div>
            </form>
            <footer>
              © {new Date().getFullYear()} OOO METAL PROM TASHKENT{" "}
              <span>
                <ShieldCheck />
                {t("personal")}
              </span>
            </footer>
          </section>
        </main>
      )}
    </div>
  );
}
