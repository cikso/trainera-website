"use client";

import Image from "next/image";
import Link from "next/link";
import { Fragment, useEffect, useRef, useState } from "react";

// Bricolage with its optical-size axis and Inter's true italics, for this page
// only (the approved design uses the display cut for headings and a bold
// italic tagline under the logo). Same family names as the site-wide imports.
import "@fontsource-variable/bricolage-grotesque/opsz.css";
import "@fontsource-variable/inter/wght-italic.css";

import { CALL, FAQS, HERO_LINES, MOODS, SCORE, TABS } from "./home-data";
import "./new-home.css";

/**
 * The new home page (the December 2026 redesign), built from the approved
 * design draft. Styles are in new-home.css, scoped under `.hv2` so they never
 * reach the other pages; the words, timings and scores are in home-data.ts.
 *
 * Media in public/home: the hero film (Tia and a team member on a storm claim,
 * captions in HERO_LINES), Margaret's example call and the pictures.
 */

type State = {
  tab: number;
  hline: number;
  hsound: boolean;
  faq: number;
  t: number;
  playing: boolean;
  ended: boolean;
  view: "call" | "score";
  showT: boolean;
  skill: number;
  ccce: boolean;
};

const START: State = {
  tab: 0,
  hline: 0,
  hsound: false,
  faq: 0,
  t: 0,
  playing: false,
  ended: false,
  view: "call",
  showT: false,
  skill: 2,
  ccce: false,
};

function lineAt(t: number): number {
  let k = 0;
  CALL.timings.forEach(([start], i) => {
    if (t >= start - 0.05) k = i;
  });
  return k;
}

function moodAt(t: number) {
  let m = MOODS[0];
  for (const x of MOODS) if (t >= x.at) m = x;
  return m;
}

function clock(x: number): string {
  const s = Math.max(0, Math.floor(x));
  return Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2);
}

/** Margaret's mood bar, very upset to calm. */
const MOOD_COLORS: [string, string][] = [
  ["#EED2C9", "#D7826D"],
  ["#F7D9C3", "#EC9A63"],
  ["#F9E0C8", "#F2903A"],
  ["#DDECEF", "#5EA8BA"],
  ["#CBE5EA", "#3A93A8"],
];

export function NewHomePage({ loginUrl }: { loginUrl: string }) {
  const [s, setS] = useState<State>(START);
  const set = (patch: Partial<State>) => setS((prev) => ({ ...prev, ...patch }));
  const rootRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const keyRef = useRef(-1);
  const lineRef = useRef(-1);

  // The hero film: plays silently on a loop (never for people who ask for
  // reduced motion), and the caption follows whoever is speaking.
  useEffect(() => {
    const video = rootRef.current?.querySelector<HTMLVideoElement>("video.hv");
    if (!video) return;
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    const onTime = () => {
      const t = video.currentTime;
      let k = 0;
      HERO_LINES.forEach((l, i) => {
        if (t >= l.a) k = i;
      });
      setS((prev) => (prev.hline === k ? prev : { ...prev, hline: k }));
    };
    video.addEventListener("timeupdate", onTime);
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      video.play().catch(() => {});
    }
    return () => video.removeEventListener("timeupdate", onTime);
  }, []);

  // Margaret's call: the transcript and mood follow the recording, and the
  // score opens when it ends.
  useEffect(() => {
    const audio = rootRef.current?.querySelector<HTMLAudioElement>("audio.mcall");
    if (!audio) return;
    audioRef.current = audio;
    const follow = (t: number) => {
      const i = lineAt(t);
      if (i === lineRef.current) return;
      lineRef.current = i;
      const box = rootRef.current?.querySelector<HTMLElement>("[data-cs-scroll]");
      const el = box?.querySelector<HTMLElement>('[data-line="' + i + '"]');
      if (box && el) box.scrollTop = Math.max(0, el.offsetTop - 60);
    };
    const onTime = () => {
      const t = audio.currentTime || 0;
      const key = Math.floor(t * 2);
      if (key === keyRef.current) return;
      keyRef.current = key;
      setS((prev) => ({ ...prev, t }));
      follow(t);
    };
    const onEnd = () =>
      setS((prev) => ({ ...prev, playing: false, ended: true, t: CALL.duration, view: "score" }));
    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("ended", onEnd);
    return () => {
      audio.removeEventListener("timeupdate", onTime);
      audio.removeEventListener("ended", onEnd);
      audio.pause();
    };
  }, []);

  const stopAudio = () => {
    const au = audioRef.current;
    if (au) {
      au.pause();
      au.currentTime = 0;
    }
    keyRef.current = -1;
  };

  const tabs = TABS.map((t, i) => ({
    ...t,
    go: t.score ? () => set({ view: "score" }) : () => {},
    open: i === s.tab,
    color: i === s.tab ? "#211F1C" : "#7A756C",
    pick: () => set({ tab: i }),
  }));

  const { t, playing, ended } = s;
  const li = lineAt(t);
  const who = CALL.lines[li].who;
  const mood = playing || ended ? moodAt(ended ? CALL.duration : t) : MOODS[0];
  const call = {
    idle: !playing,
    live: playing,
    status: playing
      ? who === "Margaret"
        ? "Margaret is speaking"
        : "James is speaking"
      : ended
        ? "Call ended"
        : "Hear James help Margaret",
    btn: playing ? "Stop" : ended ? "Play it again" : "Hear the call",
    btnBg: playing ? "#211F1C" : "#F2832B",
    btnInk: playing ? "#FFFFFF" : "#211F1C",
    sub: playing
      ? clock(t) + " of " + clock(CALL.duration)
      : ended
        ? "Trainera scored this call 90 out of 100"
        : "About 2 minutes. Turn your sound on.",
    toggle: () => {
      const au = audioRef.current;
      if (!au) return;
      if (playing) {
        au.pause();
        au.currentTime = 0;
        keyRef.current = -1;
        set({ playing: false, ended: false, t: 0 });
        return;
      }
      au.currentTime = 0;
      keyRef.current = -1;
      set({ playing: true, ended: false, t: 0 });
      au.play().catch(() => set({ playing: false }));
    },
  };
  const segs = MOOD_COLORS.map((c, i) => ({
    bg: i === mood.level - 1 ? c[1] : c[0],
    mark: (i === mood.level - 1 ? "visible" : "hidden") as "visible" | "hidden",
    start: (i === 2 ? "visible" : "hidden") as "visible" | "hidden",
  }));
  const isScore = s.view === "score";
  const pick = s.skill;
  const skills = SCORE.skills.map((k, i) => {
    const on = i === pick;
    return {
      name: k.name,
      share: k.w + "%",
      score: String(k.score),
      pct: k.score + "%",
      on,
      bg: on ? "#F3F0E9" : "transparent",
      line: on ? "#E0DBD0" : "transparent",
      pick: () => set({ skill: i }),
    };
  });
  const selK = SCORE.skills[pick];
  const lines = CALL.lines.map((l, i) => ({
    i: String(i),
    who: l.who === "Margaret" ? "MARGARET" : "JAMES (AGENT)",
    text: l.text,
    bg: playing && i === li ? "#FDEEDE" : "transparent",
    ink: l.who === "Margaret" ? "#C4621D" : "#007E9E",
  }));
  const faqs = FAQS.map((f, i) => {
    const open = i === s.faq;
    return {
      q: f.q,
      a: f.a,
      open,
      turn: open ? "rotate(45deg)" : "rotate(0deg)",
      pick: () => set({ faq: open ? -1 : i }),
    };
  });
  const hl = HERO_LINES[s.hline] ?? HERO_LINES[0];
  const snd = s.hsound;

  const v = {
    call,
    mood,
    segs,
    lines,
    guide: !s.showT,
    transcript: s.showT,
    isCall: !isScore,
    isScore,
    score: { overall: SCORE.overall, band: SCORE.band, well: SCORE.well, next: SCORE.next },
    skills,
    sel: { name: selK.name, score: String(selK.score), quote: selK.quote, why: selK.why },
    seeScore: () => {
      stopAudio();
      set({ playing: false, view: "score" });
    },
    ccceOn: s.ccce,
    ccceOff: !s.ccce,
    hcapWho: hl.who,
    hcapText: hl.text,
    hcapColor: hl.tia ? "#FFC48A" : "#8FD3FF",
    hsndOn: snd,
    hsndLabel: snd ? "Mute" : "Play with sound",
    hsndAria: snd ? "Mute the film" : "Play the film from the start with sound",
    hsndBg: snd ? "transparent" : "#F7841E",
    hsndInk: snd ? "#FFFFFF" : "#23211E",
    hsndLine: snd ? "rgba(255,255,255,0.45)" : "#F7841E",
    hsndWave: snd ? "M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" : "m16 9 5 6m0-6-5 6",
    heroSound: () => {
      const video = rootRef.current?.querySelector<HTMLVideoElement>("video.hv");
      if (!video) return;
      if (s.hsound) {
        video.muted = true;
        set({ hsound: false });
        return;
      }
      // Browsers only let sound start from a click, so this is the moment:
      // from the top, with sound.
      video.currentTime = 0;
      video.muted = false;
      video.volume = 1;
      set({ hsound: true, hline: 0 });
      video.play().catch(() => {
        video.muted = true;
        set({ hsound: false });
        video.play().catch(() => {});
      });
    },
    goHire: () => set({ tab: 0 }),
    goOnboard: () => set({ tab: 1 }),
    goTrain: () => set({ tab: 2 }),
    goCoach: () => set({ tab: 3 }),
    playCcce: () => {
      stopAudio();
      set({ playing: false, ccce: true });
      let tries = 0;
      const go = () => {
        const video = rootRef.current?.querySelector<HTMLVideoElement>("#csia video");
        if (!video) {
          if (++tries < 20) setTimeout(go, 50);
          return;
        }
        video.play().catch(() => {});
      };
      setTimeout(go, 30);
    },
    replay: () => {
      const au = audioRef.current;
      set({ view: "call", playing: !!au, ended: false, t: 0 });
      if (!au) return;
      au.currentTime = 0;
      au.play().catch(() => set({ playing: false }));
    },
    capText: isScore
      ? "A real result. We put this recording through Trainera, and this is the score and feedback it gave. The feedback is written to the person who took the call."
      : "An example call. Both voices are AI, recorded for this page. In Trainera your team member takes the call, and Margaret answers live.",
    capLabel: isScore ? "Back to the call" : s.showT ? "Show the call guidance" : "Read the transcript",
    capAct: isScore ? () => set({ view: "call" }) : () => set({ showT: !s.showT }),
    tabs,
    isHire: s.tab === 0,
    isOnboard: s.tab === 1,
    isTrain: s.tab === 2,
    isCoach: s.tab === 3,
    faqs,
  };

  return (
    <div ref={rootRef} className="hv2" style={{ fontFamily: "'Inter Variable', Inter, system-ui, sans-serif", color: "#211F1C", background: "#FFFFFF", fontSize: "16px", lineHeight: "1.55" }}>
      <div style={{ background: "#211F1C", color: "#FFFFFF", fontSize: "14px", padding: "10px 24px", display: "flex", justifyContent: "center", alignItems: "center", gap: "12px", flexWrap: "wrap", textAlign: "center" }}>
        <span>Trainera has partnered with CSIA to create the next era in digital AI training</span>
        <a className="tap" href="#csia" style={{ color: "#FFFFFF", fontWeight: "600", textUnderlineOffset: "3px" }}>See the CCCE program</a>
      </div>
      <div style={{ background: "#FFFFFF", borderBottom: "1px solid #E6E1D8" }}>
        <nav style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "24px", width: "100%", maxWidth: "1280px", margin: "0 auto", padding: "14px 24px" }}>
          <a href="#s-hero" aria-label="Trainera home" style={{ display: "flex", flex: "none", flexDirection: "column", alignItems: "flex-start", gap: "4px", textDecoration: "none" }}>
            <Image src="/brand/trainera-logo.png" width={1147} height={320} alt="Trainera" style={{ display: "block", width: "132px", height: "auto" }} sizes="160px" />
            <span aria-hidden="true" style={{ display: "block", paddingLeft: "2px", whiteSpace: "nowrap", font: "italic 800 12.6px/1 'Inter Variable', Inter, system-ui, sans-serif", letterSpacing: "-0.012em", color: "#211F1C" }}>
              {"A New "}
              <span style={{ color: "#F7841E" }}>Era</span>
              {" In Training"}
            </span>
          </a>
          <div className="sm-hide" style={{ display: "flex", alignItems: "center", gap: "32px" }}>
            <a className="nn" href="#platform">Platform</a>
            <a className="nn" href="#customers">AI customers</a>
            <a className="nn" href="#how">How it works</a>
            <a className="nn" href="#why">Why Trainera</a>
            <a className="nn" href="#csia">CSIA</a>
            <a className="nn" href="#faq">FAQ</a>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
            <a className="nn sm-hide" href={loginUrl}>Log in</a>
            <Link className="pill" href="/book-a-demo" style={{ background: "#F7841E", color: "#211F1C", textDecoration: "none", fontWeight: "600", fontSize: "15px", padding: "11px 20px", borderRadius: "999px", whiteSpace: "nowrap" }}>Book a demo</Link>
          </div>
        </nav>
      </div>
      <header id="s-hero" className="hero" style={{ position: "relative", zIndex: "0", display: "flex", flexDirection: "column", background: "#211F1C", overflow: "hidden" }}>
        <video className="hv" muted loop preload="auto" poster="/home/hero-film-poster.webp" aria-label="A contact centre agent wearing a headset. On her screen, Tia the AI trainer asks her what to say first on a storm claim call, and she answers out loud." playsInline>
          <source src="/home/hero-film.mp4" type="video/mp4" />
        </video>
        <div className="hveil"></div>
        <div className="hcap" style={{ position: "absolute", top: "18px", right: "max(40px, calc((100vw - 1280px) / 2 + 24px))", width: "min(580px, 44vw)", display: "flex", flexDirection: "column", gap: "6px", padding: "11px 12px 14px 18px", borderRadius: "16px", background: "rgba(18,16,14,0.80)", border: "1px solid rgba(255,255,255,0.18)", color: "#FFFFFF", boxShadow: "0 18px 40px rgba(0,0,0,0.35)" }}>
          <span style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px" }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: "8px", fontSize: "12px", fontWeight: "600", letterSpacing: "0.1em", textTransform: "uppercase", color: v.hcapColor }}>
              <span style={{ width: "8px", height: "8px", borderRadius: "999px", background: v.hcapColor }}></span>
              {v.hcapWho}
            </span>
            <button className="hsnd" onClick={v.heroSound} aria-pressed={v.hsndOn} aria-label={v.hsndAria} style={{ display: "inline-flex", alignItems: "center", gap: "7px", minHeight: "32px", padding: "0 13px 0 11px", borderRadius: "999px", border: `1px solid ${v.hsndLine}`, background: v.hsndBg, color: v.hsndInk, font: "inherit", fontSize: "13px", fontWeight: "600", cursor: "pointer", whiteSpace: "nowrap" }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M11 5 6 9H2v6h4l5 4V5Z" />
                <path d={v.hsndWave} />
              </svg>
              {v.hsndLabel}
            </button>
          </span>
          <span className="hcapt" style={{ fontSize: "16px", lineHeight: "1.4", paddingRight: "6px", minHeight: "2.8em" }}>{v.hcapText}</span>
        </div>
        <div className="htext" style={{ display: "flex", flexDirection: "column" }}>
          <h1 className="d hh1" style={{ margin: "0", letterSpacing: "-0.03em", fontWeight: "400", color: "#FFFFFF", textWrap: "balance" }}>
            {"Let your team practise on "}
            <span style={{ color: "#F7841E", whiteSpace: "nowrap" }}>AI customers</span>
            {" before they talk to yours"}
          </h1>
          <p className="hsub" style={{ margin: "0", maxWidth: "720px", fontSize: "clamp(16px, 1.3vw, 19px)", lineHeight: "1.5", color: "rgba(255,255,255,0.9)" }}>Realistic voice and chat simulations, from routine enquiries to challenging customers. Every conversation is scored against your scorecard.</p>
          <div className="hbtns" style={{ display: "flex", gap: "14px", flexWrap: "wrap" }}>
            <a className="pill" href="#video" style={{ background: "#FFFFFF", color: "#211F1C", textDecoration: "none", fontWeight: "600", fontSize: "16px", padding: "14px 24px", borderRadius: "999px", display: "inline-flex", alignItems: "center", gap: "10px" }}>
              <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="currentColor" stroke="none">
                <polygon points="6 3 20 12 6 21 6 3" />
              </svg>
              Watch the 60 second video
            </a>
            <Link className="pill" href="/book-a-demo" style={{ background: "#F7841E", color: "#211F1C", textDecoration: "none", fontWeight: "600", fontSize: "16px", padding: "14px 24px", borderRadius: "999px", display: "inline-flex", alignItems: "center", gap: "10px" }}>
              {"Book a demo "}
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14" />
                <path d="m12 5 7 7-7 7" />
              </svg>
            </Link>
          </div>
        </div>
        <div className="hstrip" style={{ position: "relative", width: "100%", maxWidth: "1280px", margin: "auto auto 0", padding: "22px 24px 30px", borderTop: "1px solid rgba(255,255,255,0.16)", display: "flex", alignItems: "center", justifyContent: "center", gap: "12px 40px", flexWrap: "wrap", color: "#FFFFFF" }}>
          <span style={{ fontSize: "14px", color: "rgba(255,255,255,0.76)" }}>Built for teams in</span>
          <span className="d" style={{ fontSize: "19px", fontWeight: "500" }}>Contact centres</span>
          <span className="d" style={{ fontSize: "19px", fontWeight: "500" }}>Customer service</span>
          <span className="d" style={{ fontSize: "19px", fontWeight: "500" }}>Sales</span>
          <span className="d" style={{ fontSize: "19px", fontWeight: "500" }}>Insurance and claims</span>
          <span className="d" style={{ fontSize: "19px", fontWeight: "500" }}>Retail</span>
          <span className="d" style={{ fontSize: "19px", fontWeight: "500" }}>Recruitment</span>
        </div>
      </header>
      <section style={{ padding: "clamp(52px, 5.2vw, 76px) 24px clamp(52px, 5.2vw, 76px)", background: "linear-gradient(180deg, rgba(250,248,244,0) 70%, #FAF8F4 100%), radial-gradient(46% 58% at 8% 22%, rgba(247,132,30,0.15), rgba(247,132,30,0) 70%), radial-gradient(40% 52% at 94% 34%, rgba(255,205,222,0.50), rgba(255,205,222,0) 70%), radial-gradient(50% 60% at 60% 104%, rgba(253,231,186,0.60), rgba(253,231,186,0) 70%), #FFFDFB" }}>
        <div style={{ maxWidth: "1120px", margin: "0 auto", display: "flex", flexDirection: "column", alignItems: "center", gap: "28px", textAlign: "center" }}>
          <div id="video" style={{ width: "100%", maxWidth: "900px", display: "flex", flexDirection: "column", alignItems: "center", gap: "20px" }}>
            <h2 className="d" style={{ margin: "0 0 4px", fontSize: "clamp(30px, 3.2vw, 44px)", lineHeight: "1.1", letterSpacing: "-0.025em", fontWeight: "500" }}>Trainera in 60 seconds</h2>
            <div style={{ width: "100%", borderRadius: "24px", overflow: "hidden", background: "#12100E", boxShadow: "0 30px 70px rgba(33,31,28,0.22)" }}>
              <video controls preload="none" poster="/promo/trainera-pitch-tia-v2-poster.jpg" aria-label="Trainera in 60 seconds, presented by Tia, the AI trainer" style={{ display: "block", width: "100%", aspectRatio: "16 / 9", background: "#12100E" }}>
                <source src="/promo/trainera-pitch-tia-v2.mp4" type="video/mp4" />
              </video>
            </div>
            <p style={{ margin: "0", maxWidth: "680px", fontSize: "15px", lineHeight: "1.6", color: "#5E5A52" }}>
              {"Meet Tia, your AI trainer. In one minute she shows you how Trainera gets the people who talk to your customers ready for every conversation. "}
              <Link href="/promo" style={{ fontWeight: "600", textUnderlineOffset: "3px" }}>Open the video on its own page</Link>
            </p>
          </div>
          <div style={{ width: "100%", marginTop: "28px", padding: "36px 0", borderTop: "1px solid rgba(33,31,28,0.10)", borderBottom: "1px solid rgba(33,31,28,0.10)", display: "flex", flexWrap: "wrap", gap: "32px 24px", justifyContent: "space-between" }}>
            <div style={{ flex: "1 1 200px", display: "flex", flexDirection: "column", alignItems: "center", gap: "8px" }}>
              <div className="d" style={{ fontSize: "clamp(48px, 5vw, 76px)", lineHeight: "1", fontWeight: "300", letterSpacing: "-0.03em" }}>
                {"1 "}
                <span style={{ fontSize: "0.34em", letterSpacing: "0", fontWeight: "400" }}>sentence</span>
              </div>
              <p style={{ margin: "0", maxWidth: "220px", fontSize: "14px", lineHeight: "1.45", color: "#5E5A52" }}>is enough to start. Trainera drafts the customer and the scorecard</p>
            </div>
            <div style={{ flex: "1 1 200px", display: "flex", flexDirection: "column", alignItems: "center", gap: "8px" }}>
              <div className="d" style={{ fontSize: "clamp(48px, 5vw, 76px)", lineHeight: "1", fontWeight: "300", letterSpacing: "-0.03em" }}>
                {"15 "}
                <span style={{ fontSize: "0.34em", letterSpacing: "0", fontWeight: "400" }}>min</span>
              </div>
              <p style={{ margin: "0", maxWidth: "220px", fontSize: "14px", lineHeight: "1.45", color: "#5E5A52" }}>for a realistic, scored candidate call on any phone or laptop</p>
            </div>
            <div style={{ flex: "1 1 200px", display: "flex", flexDirection: "column", alignItems: "center", gap: "8px" }}>
              <div className="d" style={{ fontSize: "clamp(48px, 5vw, 76px)", lineHeight: "1", fontWeight: "300", letterSpacing: "-0.03em" }}>
                {"100 "}
                <span style={{ fontSize: "0.34em", letterSpacing: "0", fontWeight: "400" }}>points</span>
              </div>
              <p style={{ margin: "0", maxWidth: "220px", fontSize: "14px", lineHeight: "1.45", color: "#5E5A52" }}>Every conversation scored against your scorecard, with quotes as evidence</p>
            </div>
            <div style={{ flex: "1 1 200px", display: "flex", flexDirection: "column", alignItems: "center", gap: "8px" }}>
              <div className="d" style={{ fontSize: "clamp(48px, 5vw, 76px)", lineHeight: "1", fontWeight: "300", letterSpacing: "-0.03em" }}>
                {"3 "}
                <span style={{ fontSize: "0.34em", letterSpacing: "0", fontWeight: "400" }}>questions</span>
              </div>
              <p style={{ margin: "0", maxWidth: "220px", fontSize: "14px", lineHeight: "1.45", color: "#5E5A52" }}>on a spaced schedule after each course, so learning stays fresh</p>
            </div>
          </div>
        </div>
      </section>
      <section id="platform" style={{ padding: "clamp(52px, 5.2vw, 76px) 24px", background: "#FAF8F4" }}>
        <div style={{ maxWidth: "1200px", margin: "0 auto", display: "flex", flexWrap: "wrap", gap: "48px 72px", alignItems: "flex-start" }}>
          <div style={{ flex: "1 1 420px", maxWidth: "460px", display: "flex", flexDirection: "column" }}>
            <p style={{ margin: "0 0 14px", fontSize: "13px", fontWeight: "600", letterSpacing: "0.08em", textTransform: "uppercase", color: "#B14C15" }}>The platform</p>
            <h2 className="d" style={{ margin: "0 0 28px", fontSize: "clamp(32px, 3.4vw, 46px)", lineHeight: "1.1", letterSpacing: "-0.025em", fontWeight: "500" }}>One place to hire, onboard, train and coach</h2>
            {v.tabs.map((t, tIndex) => (
              <Fragment key={tIndex}>
                <div style={{ borderTop: "1px solid rgba(33,31,28,0.12)", padding: "18px 0" }}>
                  <button onClick={t.pick} className="d" style={{ display: "block", width: "100%", textAlign: "left", background: "transparent", border: "0", padding: "4px 0", fontSize: "26px", lineHeight: "1.2", letterSpacing: "-0.02em", fontWeight: "500", color: t.color }}>{t.title}</button>
                  {t.open && (
                    <>
                      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: "14px", paddingTop: "10px" }}>
                        <p style={{ margin: "0", fontSize: "17px", fontWeight: "600", lineHeight: "1.4" }}>{t.head}</p>
                        <p style={{ margin: "0", fontSize: "15px", lineHeight: "1.6", color: "#5E5A52" }}>{t.body}</p>
                        <a className="pill" href={t.href} onClick={t.go} style={{ background: "#F7841E", color: "#211F1C", textDecoration: "none", fontWeight: "600", fontSize: "14px", padding: "9px 18px", borderRadius: "999px" }}>{t.cta}</a>
                      </div>
                    </>
                  )}
                </div>
              </Fragment>
            ))}
          </div>
          <div style={{ flex: "999 1 520px", minWidth: "0", borderRadius: "28px", padding: "clamp(20px, 3.5vw, 52px)", background: "radial-gradient(60% 70% at 18% 12%, rgba(247,132,30,0.22), rgba(247,132,30,0) 70%), radial-gradient(55% 60% at 92% 88%, rgba(255,196,214,0.60), rgba(255,196,214,0) 70%), radial-gradient(60% 60% at 80% 10%, rgba(253,231,186,0.80), rgba(253,231,186,0) 70%), #FFF6EC" }}>
            {v.isHire && (
              <>
                <Image src="/home/hire.webp" width={1800} height={1200} alt="The same Trainera customer call on a laptop and on a phone, ready to start" style={{ display: "block", width: "100%", height: "auto" }} sizes="(max-width: 980px) 100vw, 680px" />
              </>
            )}
            {v.isOnboard && (
              <>
                <Image src="/home/onboard.webp" width={1800} height={1200} alt="A practice call in Trainera: the AI customer, how he is feeling right now, and the button to start the call" style={{ display: "block", width: "100%", height: "auto", borderRadius: "16px", boxShadow: "0 30px 70px rgba(33,31,28,0.16)" }} sizes="(max-width: 980px) 100vw, 680px" />
              </>
            )}
            {v.isTrain && (
              <>
                <Image src="/home/train.webp" width={1800} height={1200} alt="A lesson in Trainera, presented by the AI trainer beside the slide she is talking about" style={{ display: "block", width: "100%", height: "auto", borderRadius: "16px", boxShadow: "0 30px 70px rgba(33,31,28,0.16)" }} sizes="(max-width: 980px) 100vw, 680px" />
              </>
            )}
            {v.isCoach && (
              <>
                <Image src="/home/coach.webp" width={1800} height={1200} alt="A scored call in Trainera: 90 out of 100, with each skill scored and quotes from the call that show why" style={{ display: "block", width: "100%", height: "auto", borderRadius: "16px", boxShadow: "0 30px 70px rgba(33,31,28,0.16)" }} sizes="(max-width: 980px) 100vw, 680px" />
              </>
            )}
          </div>
        </div>
      </section>
      <section id="customers" style={{ padding: "clamp(44px, 4vw, 58px) 24px", background: "#FFFFFF" }}>
        <div style={{ maxWidth: "1200px", margin: "0 auto", display: "flex", flexDirection: "column", alignItems: "center", gap: "16px", textAlign: "center" }}>
          <h2 className="d" style={{ margin: "0", fontSize: "clamp(32px, 3.6vw, 50px)", lineHeight: "1.1", letterSpacing: "-0.025em", fontWeight: "500", textWrap: "balance" }}>Meet some of the customers your team will talk to</h2>
          <p style={{ margin: "0", maxWidth: "760px", fontSize: "17px", lineHeight: "1.6", color: "#5E5A52" }}>They aren’t real people, but they behave like them, with a backstory and a mood that changes with how they’re treated. Press Hear the call to listen in, then see how Trainera scored it.</p>
          <div className="cs" style={{ width: "100%", marginTop: "14px", textAlign: "left" }}>
            <div className="cs-top">
              <span className="cs-title">
                Elderly customer locked out of online banking
                <span className="sm-hide">{" · Overwhelmed and vulnerable"}</span>
                {" · Voice call"}
              </span>
              {v.isCall && (
                <>
                  <span className="cs-pill">
                    <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="16 2 16 8 22 8" />
                      <line x1="22" x2="16" y1="2" y2="8" />
                      <path d="M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384" />
                    </svg>
                    Incoming
                  </span>
                </>
              )}
              {v.isScore && (
                <>
                  <span className="cs-pill" style={{ background: "#E8F1EB", color: "#2E7D4F", fontWeight: "600" }}>
                    <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M20 6 9 17l-5-5" />
                    </svg>
                    Scored by Trainera
                  </span>
                </>
              )}
            </div>
            {v.isCall && (
              <>
                <div className="cs-grid">
                  <div className="cs-card cs-left">
                    <div style={{ display: "flex", gap: "14px", alignItems: "center" }}>
                      <Image src="/home/margaret.webp" width={512} height={683} alt="" style={{ flex: "none", width: "72px", height: "72px", borderRadius: "10px", objectFit: "cover", objectPosition: "50% 20%" }} sizes="160px" />
                      <div style={{ minWidth: "0" }}>
                        <div className="d" style={{ fontSize: "22px", lineHeight: "1.15", fontWeight: "600", letterSpacing: "-0.01em" }}>Margaret Whitfield</div>
                        <div style={{ fontSize: "14px", color: "#6B675F", marginTop: "2px" }}>81 · Kangaroo Flat, Bendigo</div>
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                      <span className="cs-chip">Polite</span>
                      <span className="cs-chip">Recently widowed</span>
                      <span className="cs-chip">Hard of hearing</span>
                    </div>
                    <div style={{ height: "1px", background: "#E9E5DC" }}></div>
                    <div style={{ fontSize: "16px", fontWeight: "600" }}>How Margaret is feeling</div>
                    <div className="d" style={{ fontSize: "36px", lineHeight: "1.05", fontWeight: "700", letterSpacing: "-0.01em", marginTop: "-4px" }}>{v.mood.word}</div>
                    <div style={{ fontSize: "14px", color: "#6B675F", minHeight: "21px", marginTop: "-6px" }}>{v.mood.why}</div>
                    <div style={{ display: "flex", gap: "5px", marginTop: "2px" }}>
                      {v.segs.map((g, gIndex) => (
                        <Fragment key={gIndex}>
                          <div style={{ flex: "1", minWidth: "0", display: "flex", flexDirection: "column", alignItems: "center", gap: "4px" }}>
                            <span aria-hidden="true" style={{ fontSize: "11px", lineHeight: "1", visibility: g.mark }}>▼</span>
                            <span style={{ display: "block", width: "100%", height: "12px", borderRadius: "4px", background: g.bg, transition: "background .4s ease" }}></span>
                            <span style={{ fontSize: "12px", lineHeight: "1.2", color: "#6B675F", whiteSpace: "nowrap", visibility: g.start }}>○ started here</span>
                          </div>
                        </Fragment>
                      ))}
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", color: "#6B675F", marginTop: "-4px" }}>
                      <span>Very upset</span>
                      <span>Calm</span>
                    </div>
                  </div>
                  <div className="cs-mid">
                    <div className="halo">
                      <span className="wisp l">
                        <svg aria-hidden="true" viewBox="0 0 158 64" preserveAspectRatio="none" fill="#E8A3B4">
                          <rect x="1.0" y="30.0" width="1.6" height="4.0" rx="0.8" />
                          <rect x="4.4" y="29.5" width="1.6" height="4.9" rx="0.8" />
                          <rect x="7.8" y="29.1" width="1.6" height="5.8" rx="0.8" />
                          <rect x="11.2" y="27.5" width="1.6" height="9.1" rx="0.8" />
                          <rect x="14.6" y="26.8" width="1.6" height="10.3" rx="0.8" />
                          <rect x="18.0" y="24.7" width="1.6" height="14.5" rx="0.8" />
                          <rect x="21.4" y="23.4" width="1.6" height="17.1" rx="0.8" />
                          <rect x="24.8" y="22.1" width="1.6" height="19.7" rx="0.8" />
                          <rect x="28.2" y="19.3" width="1.6" height="25.5" rx="0.8" />
                          <rect x="31.6" y="20.2" width="1.6" height="23.5" rx="0.8" />
                          <rect x="35.0" y="14.9" width="1.6" height="34.2" rx="0.8" />
                          <rect x="38.4" y="19.4" width="1.6" height="25.2" rx="0.8" />
                          <rect x="41.8" y="11.0" width="1.6" height="41.9" rx="0.8" />
                          <rect x="45.2" y="17.7" width="1.6" height="28.7" rx="0.8" />
                          <rect x="48.6" y="8.2" width="1.6" height="47.5" rx="0.8" />
                          <rect x="52.0" y="13.4" width="1.6" height="37.1" rx="0.8" />
                          <rect x="55.4" y="7.0" width="1.6" height="50.0" rx="0.8" />
                          <rect x="58.8" y="9.6" width="1.6" height="44.9" rx="0.8" />
                          <rect x="62.2" y="7.5" width="1.6" height="49.1" rx="0.8" />
                          <rect x="65.6" y="6.7" width="1.6" height="50.6" rx="0.8" />
                          <rect x="69.0" y="9.5" width="1.6" height="44.9" rx="0.8" />
                          <rect x="72.4" y="5.3" width="1.6" height="53.4" rx="0.8" />
                          <rect x="75.8" y="12.8" width="1.6" height="38.4" rx="0.8" />
                          <rect x="79.2" y="5.7" width="1.6" height="52.6" rx="0.8" />
                          <rect x="82.6" y="16.7" width="1.6" height="30.6" rx="0.8" />
                          <rect x="86.0" y="7.8" width="1.6" height="48.3" rx="0.8" />
                          <rect x="89.4" y="16.5" width="1.6" height="30.9" rx="0.8" />
                          <rect x="92.8" y="11.3" width="1.6" height="41.3" rx="0.8" />
                          <rect x="96.2" y="16.8" width="1.6" height="30.4" rx="0.8" />
                          <rect x="99.6" y="15.7" width="1.6" height="32.7" rx="0.8" />
                          <rect x="103.0" y="18.4" width="1.6" height="27.3" rx="0.8" />
                          <rect x="106.4" y="20.1" width="1.6" height="23.7" rx="0.8" />
                          <rect x="109.8" y="21.0" width="1.6" height="22.1" rx="0.8" />
                          <rect x="113.2" y="24.2" width="1.6" height="15.7" rx="0.8" />
                          <rect x="116.6" y="24.1" width="1.6" height="15.7" rx="0.8" />
                          <rect x="120.0" y="27.3" width="1.6" height="9.5" rx="0.8" />
                          <rect x="123.4" y="27.2" width="1.6" height="9.6" rx="0.8" />
                          <rect x="126.8" y="29.1" width="1.6" height="5.8" rx="0.8" />
                          <rect x="130.2" y="29.4" width="1.6" height="5.1" rx="0.8" />
                          <rect x="133.6" y="30.0" width="1.6" height="4.0" rx="0.8" />
                          <rect x="137.0" y="28.5" width="1.6" height="7.0" rx="0.8" />
                          <rect x="140.4" y="28.8" width="1.6" height="6.5" rx="0.8" />
                          <rect x="143.8" y="28.6" width="1.6" height="6.8" rx="0.8" />
                          <rect x="147.2" y="28.6" width="1.6" height="6.8" rx="0.8" />
                          <rect x="150.6" y="28.7" width="1.6" height="6.5" rx="0.8" />
                          <rect x="154.0" y="28.5" width="1.6" height="7.0" rx="0.8" />
                        </svg>
                      </span>
                      <span className="wisp r">
                        <svg aria-hidden="true" viewBox="0 0 158 64" preserveAspectRatio="none" fill="#E8A3B4">
                          <rect x="1.0" y="29.1" width="1.6" height="5.7" rx="0.8" />
                          <rect x="4.4" y="28.4" width="1.6" height="7.1" rx="0.8" />
                          <rect x="7.8" y="29.0" width="1.6" height="6.1" rx="0.8" />
                          <rect x="11.2" y="28.5" width="1.6" height="7.0" rx="0.8" />
                          <rect x="14.6" y="28.8" width="1.6" height="6.4" rx="0.8" />
                          <rect x="18.0" y="28.6" width="1.6" height="6.8" rx="0.8" />
                          <rect x="21.4" y="30.0" width="1.6" height="4.0" rx="0.8" />
                          <rect x="24.8" y="29.5" width="1.6" height="4.9" rx="0.8" />
                          <rect x="28.2" y="28.6" width="1.6" height="6.9" rx="0.8" />
                          <rect x="31.6" y="28.0" width="1.6" height="8.1" rx="0.8" />
                          <rect x="35.0" y="25.8" width="1.6" height="12.5" rx="0.8" />
                          <rect x="38.4" y="26.3" width="1.6" height="11.4" rx="0.8" />
                          <rect x="41.8" y="22.2" width="1.6" height="19.7" rx="0.8" />
                          <rect x="45.2" y="24.2" width="1.6" height="15.7" rx="0.8" />
                          <rect x="48.6" y="18.4" width="1.6" height="27.1" rx="0.8" />
                          <rect x="52.0" y="20.3" width="1.6" height="23.5" rx="0.8" />
                          <rect x="55.4" y="15.3" width="1.6" height="33.5" rx="0.8" />
                          <rect x="58.8" y="15.8" width="1.6" height="32.4" rx="0.8" />
                          <rect x="62.2" y="13.2" width="1.6" height="37.7" rx="0.8" />
                          <rect x="65.6" y="11.3" width="1.6" height="41.3" rx="0.8" />
                          <rect x="69.0" y="12.5" width="1.6" height="39.0" rx="0.8" />
                          <rect x="72.4" y="7.5" width="1.6" height="49.0" rx="0.8" />
                          <rect x="75.8" y="13.3" width="1.6" height="37.4" rx="0.8" />
                          <rect x="79.2" y="5.0" width="1.6" height="54.1" rx="0.8" />
                          <rect x="82.6" y="15.4" width="1.6" height="33.2" rx="0.8" />
                          <rect x="86.0" y="4.1" width="1.6" height="55.9" rx="0.8" />
                          <rect x="89.4" y="13.2" width="1.6" height="37.6" rx="0.8" />
                          <rect x="92.8" y="5.0" width="1.6" height="54.0" rx="0.8" />
                          <rect x="96.2" y="11.0" width="1.6" height="42.0" rx="0.8" />
                          <rect x="99.6" y="7.6" width="1.6" height="48.8" rx="0.8" />
                          <rect x="103.0" y="10.2" width="1.6" height="43.7" rx="0.8" />
                          <rect x="106.4" y="11.4" width="1.6" height="41.1" rx="0.8" />
                          <rect x="109.8" y="10.9" width="1.6" height="42.2" rx="0.8" />
                          <rect x="113.2" y="15.9" width="1.6" height="32.3" rx="0.8" />
                          <rect x="116.6" y="13.2" width="1.6" height="37.6" rx="0.8" />
                          <rect x="120.0" y="20.3" width="1.6" height="23.5" rx="0.8" />
                          <rect x="123.4" y="16.6" width="1.6" height="30.8" rx="0.8" />
                          <rect x="126.8" y="23.4" width="1.6" height="17.3" rx="0.8" />
                          <rect x="130.2" y="20.6" width="1.6" height="22.8" rx="0.8" />
                          <rect x="133.6" y="24.7" width="1.6" height="14.5" rx="0.8" />
                          <rect x="137.0" y="24.5" width="1.6" height="15.0" rx="0.8" />
                          <rect x="140.4" y="26.7" width="1.6" height="10.6" rx="0.8" />
                          <rect x="143.8" y="27.7" width="1.6" height="8.7" rx="0.8" />
                          <rect x="147.2" y="28.8" width="1.6" height="6.5" rx="0.8" />
                          <rect x="150.6" y="29.6" width="1.6" height="4.7" rx="0.8" />
                          <rect x="154.0" y="30.0" width="1.6" height="4.0" rx="0.8" />
                        </svg>
                      </span>
                      <Image src="/home/margaret.webp" width={512} height={683} alt="Margaret Whitfield, an AI customer" sizes="160px" />
                      <span className="bdg">
                        <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                          <path d="M2 10v3" />
                          <path d="M6 6v11" />
                          <path d="M10 3v18" />
                          <path d="M14 8v7" />
                          <path d="M18 5v13" />
                          <path d="M22 10v3" />
                        </svg>
                      </span>
                    </div>
                    <div className="d" style={{ fontSize: "24px", lineHeight: "1.2", color: "#6B675F", textAlign: "center", minHeight: "29px" }}>{v.call.status}</div>
                    <button className="pill" onClick={v.call.toggle} style={{ display: "inline-flex", alignItems: "center", gap: "10px", border: "0", borderRadius: "10px", padding: "15px 26px", fontSize: "18px", fontWeight: "600", background: v.call.btnBg, color: v.call.btnInk }}>
                      {v.call.idle && (
                        <>
                          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" stroke="none">
                            <polygon points="6 3 20 12 6 21 6 3" />
                          </svg>
                        </>
                      )}
                      {v.call.live && (
                        <>
                          <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="currentColor" stroke="none">
                            <rect x="5" y="5" width="14" height="14" rx="2" />
                          </svg>
                        </>
                      )}
                      {v.call.btn}
                    </button>
                    <div style={{ fontSize: "14px", color: "#6B675F", textAlign: "center" }}>{v.call.sub}</div>
                    <button className="tap" onClick={v.seeScore} style={{ border: "0", background: "none", padding: "2px", marginTop: "-4px", fontSize: "14px", fontWeight: "600", color: "#211F1C", textDecoration: "underline", textUnderlineOffset: "3px" }}>See how Trainera scored it</button>
                  </div>
                  <div className="cs-card cs-right">
                    {v.guide && (
                      <>
                        <div className="cs-in">
                          <div style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "18px", fontWeight: "600" }}>
                            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#F2832B" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" />
                              <path d="M20 3v4" />
                              <path d="M22 5h-4" />
                              <path d="M4 17v2" />
                              <path d="M5 18H3" />
                            </svg>
                            Live guidance
                          </div>
                          <div style={{ fontSize: "16px", fontWeight: "600", marginTop: "18px" }}>Your brief</div>
                          <p style={{ margin: "6px 0 0", fontSize: "15px", lineHeight: "1.55" }}>You are a customer contact agent at Riverbend Bank taking an inbound call. The caller is an older customer who is having trouble with the bank’s app and has some questions about online banking. Verify the caller, help them with their request, and handle the call in line with the bank’s security and vulnerable customer practices.</p>
                          <div style={{ height: "1px", background: "#E9E5DC", margin: "18px 0" }}></div>
                          <div style={{ fontSize: "16px", fontWeight: "600" }}>Starting the call</div>
                          <div style={{ display: "flex", gap: "12px", alignItems: "flex-start", marginTop: "10px", fontSize: "15px", lineHeight: "1.5" }}>
                            <span style={{ flex: "none", width: "32px", height: "32px", borderRadius: "999px", background: "#F3F0E9", display: "flex", alignItems: "center", justifyContent: "center" }}>
                              <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                                <polyline points="16 2 16 8 22 8" />
                                <line x1="22" x2="16" y1="2" y2="8" />
                                <path d="M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384" />
                              </svg>
                            </span>
                            <span>
                              <b>Incoming call.</b>
                              {" Margaret is calling you. You speak first."}
                            </span>
                          </div>
                          <div style={{ fontSize: "14px", color: "#6B675F", marginTop: "14px" }}>Suggested opening</div>
                          <div style={{ marginTop: "8px", background: "#FDF3E8", borderRadius: "10px", padding: "12px 14px", fontSize: "15px", lineHeight: "1.5", display: "flex", gap: "10px" }}>
                            <span aria-hidden="true" className="d" style={{ color: "#C4621D", fontSize: "22px", lineHeight: "1" }}>“</span>
                            <span>Thank you for calling Riverbend Bank, this is James. How can I help you today?</span>
                          </div>
                          <div style={{ height: "1px", background: "#E9E5DC", margin: "18px 0" }}></div>
                          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "16px", fontWeight: "600" }}>
                            <span>Call objectives</span>
                            <span style={{ fontWeight: "400", color: "#6B675F" }}>8</span>
                          </div>
                          <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginTop: "12px" }}>
                            <div style={{ display: "flex", gap: "12px", alignItems: "flex-start", fontSize: "15px", lineHeight: "1.5" }}>
                              <span aria-hidden="true" style={{ flex: "none", width: "18px", height: "18px", borderRadius: "999px", border: "1.5px solid #CFC9BE", marginTop: "3px" }}></span>
                              <span>Verified the customer’s identity using at least two identifiers (full name, date of birth or address) before discussing or changing anything on the account</span>
                            </div>
                            <div style={{ display: "flex", gap: "12px", alignItems: "flex-start", fontSize: "15px", lineHeight: "1.5" }}>
                              <span aria-hidden="true" style={{ flex: "none", width: "18px", height: "18px", borderRadius: "999px", border: "1.5px solid #CFC9BE", marginTop: "3px" }}></span>
                              <span>Acknowledged her bereavement and feelings of overwhelm, and reassured her there was no rush</span>
                            </div>
                            <div style={{ display: "flex", gap: "12px", alignItems: "flex-start", fontSize: "15px", lineHeight: "1.5" }}>
                              <span aria-hidden="true" style={{ flex: "none", width: "18px", height: "18px", borderRadius: "999px", border: "1.5px solid #CFC9BE", marginTop: "3px" }}></span>
                              <span>Used plain language, gave one instruction at a time, and checked her understanding before moving on</span>
                            </div>
                            <div style={{ display: "flex", gap: "12px", alignItems: "flex-start", fontSize: "15px", lineHeight: "1.5" }}>
                              <span aria-hidden="true" style={{ flex: "none", width: "18px", height: "18px", borderRadius: "999px", border: "1.5px solid #CFC9BE", marginTop: "3px" }}></span>
                              <span>Stopped her from reading out the one time code and explained that the bank will never ask for her password, PIN or code</span>
                            </div>
                          </div>
                        </div>
                      </>
                    )}
                    {v.transcript && (
                      <>
                        <div className="cs-scroll" data-cs-scroll="1">
                          <div style={{ fontSize: "18px", fontWeight: "600", marginBottom: "12px" }}>Transcript</div>
                          {v.lines.map((ln, lnIndex) => (
                            <Fragment key={lnIndex}>
                              <div data-line={ln.i} style={{ padding: "8px 10px", borderRadius: "8px", background: ln.bg, marginBottom: "4px", transition: "background .3s ease" }}>
                                <div style={{ fontSize: "12px", fontWeight: "600", letterSpacing: "0.04em", color: ln.ink }}>{ln.who}</div>
                                <div style={{ fontSize: "15px", lineHeight: "1.5" }}>{ln.text}</div>
                              </div>
                            </Fragment>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </>
            )}
            {v.isScore && (
              <>
                <div className="sv-grid">
                  <div className="sv-card" style={{ alignItems: "center", textAlign: "center", gap: "12px" }}>
                    <div style={{ fontSize: "12px", fontWeight: "600", letterSpacing: "0.08em", textTransform: "uppercase", color: "#6B675F" }}>How James did</div>
                    <div style={{ position: "relative", width: "168px", height: "168px", marginTop: "2px" }}>
                      <svg aria-hidden="true" width="168" height="168" viewBox="0 0 168 168">
                        <circle cx="84" cy="84" r="72" fill="none" stroke="#E8F1EB" strokeWidth="13" />
                        <circle cx="84" cy="84" r="72" fill="none" stroke="#2E7D4F" strokeWidth="13" strokeLinecap="round" strokeDasharray="408.1 452.4" transform="rotate(-90 84 84)" />
                      </svg>
                      <div style={{ position: "absolute", inset: "0", display: "flex", alignItems: "center", justifyContent: "center", gap: "3px" }}>
                        <span className="d sv-num" style={{ fontSize: "56px", lineHeight: "1", fontWeight: "600", letterSpacing: "-0.03em" }}>{v.score.overall}</span>
                        <span className="sv-num" style={{ fontSize: "16px", color: "#6B675F", alignSelf: "flex-end", marginBottom: "52px" }}>/100</span>
                      </div>
                    </div>
                    <span style={{ display: "inline-flex", fontSize: "13px", fontWeight: "600", padding: "5px 12px", borderRadius: "999px", background: "#E8F1EB", color: "#2E7D4F" }}>{v.score.band}</span>
                    <div style={{ alignSelf: "stretch", textAlign: "left", borderTop: "1px solid #E9E5DC", paddingTop: "12px", marginTop: "2px" }}>
                      <div style={{ fontSize: "14px", fontWeight: "600", color: "#2E7D4F" }}>What went well</div>
                      <p style={{ margin: "4px 0 0", fontSize: "14px", lineHeight: "1.5", color: "#3B3833" }}>{v.score.well}</p>
                    </div>
                    <div style={{ flex: "1" }}></div>
                    <button className="pill" onClick={v.replay} style={{ display: "inline-flex", alignItems: "center", gap: "9px", border: "1px solid #D9D4C9", borderRadius: "10px", padding: "11px 18px", fontSize: "15px", fontWeight: "600", background: "#FFFFFF", color: "#211F1C" }}>
                      <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="currentColor" stroke="none">
                        <polygon points="6 3 20 12 6 21 6 3" />
                      </svg>
                      Hear the call
                    </button>
                  </div>
                  <div className="sv-card" style={{ gap: "4px", padding: "18px 12px 16px" }}>
                    <div style={{ padding: "0 12px 6px" }}>
                      <div style={{ fontSize: "18px", fontWeight: "600" }}>Skill by skill</div>
                      <div style={{ fontSize: "13px", color: "#6B675F", marginTop: "2px" }}>The five skills on this scenario’s scorecard. Tap one to see why.</div>
                    </div>
                    <div className="svh" aria-hidden="true" style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 40px 76px 34px", gap: "12px", padding: "4px 13px 2px", fontSize: "11px", fontWeight: "600", letterSpacing: "0.08em", textTransform: "uppercase", color: "#8A857B" }}>
                      <span>Skill</span>
                      <span style={{ textAlign: "right" }}>Weight</span>
                      <span></span>
                      <span style={{ textAlign: "right" }}>Score</span>
                    </div>
                    {v.skills.map((k, kIndex) => (
                      <Fragment key={kIndex}>
                        <button className="sv-row" onClick={k.pick} aria-pressed={k.on} style={{ background: k.bg, borderColor: k.line }}>
                          <span className="svn" style={{ minWidth: "0", fontSize: "16px", lineHeight: "1.25", fontWeight: "600" }}>{k.name}</span>
                          <span className="sv-num" style={{ fontSize: "14px", color: "#6B675F", textAlign: "right" }}>{k.share}</span>
                          <span aria-hidden="true" style={{ display: "block", height: "8px", borderRadius: "999px", background: "#EDE9E0", overflow: "hidden" }}>
                            <span style={{ display: "block", height: "100%", width: k.pct, borderRadius: "999px", background: "#2E7D4F" }}></span>
                          </span>
                          <span className="sv-num" style={{ fontSize: "17px", fontWeight: "600", textAlign: "right" }}>{k.score}</span>
                        </button>
                      </Fragment>
                    ))}
                    <div style={{ flex: "1" }}></div>
                    <div style={{ margin: "10px 12px 0", paddingTop: "14px", borderTop: "1px solid #E9E5DC" }}>
                      <div style={{ fontSize: "14px", fontWeight: "600", color: "#C4621D" }}>Try saying next time</div>
                      <p style={{ margin: "4px 0 0", fontSize: "14px", lineHeight: "1.5", color: "#3B3833" }}>{v.score.next}</p>
                    </div>
                  </div>
                  <div className="sv-card" style={{ gap: "12px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "12px" }}>
                      <span style={{ fontSize: "18px", fontWeight: "600", minWidth: "0" }}>{v.sel.name}</span>
                      <span className="sv-num" style={{ flex: "none", fontSize: "18px", fontWeight: "600", color: "#2E7D4F" }}>
                        {v.sel.score}
                        <span style={{ fontSize: "13px", color: "#6B675F", fontWeight: "400" }}>/100</span>
                      </span>
                    </div>
                    <div>
                      <div style={{ fontSize: "12px", fontWeight: "600", letterSpacing: "0.08em", textTransform: "uppercase", color: "#6B675F" }}>What James said</div>
                      <div style={{ marginTop: "6px", background: "#FDF3E8", borderRadius: "10px", padding: "12px 14px", fontSize: "15px", lineHeight: "1.5", display: "flex", gap: "10px" }}>
                        <span aria-hidden="true" className="d" style={{ color: "#C4621D", fontSize: "22px", lineHeight: "1" }}>“</span>
                        <span>{v.sel.quote}</span>
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: "12px", fontWeight: "600", letterSpacing: "0.08em", textTransform: "uppercase", color: "#6B675F" }}>Why this score</div>
                      <p style={{ margin: "6px 0 0", fontSize: "14px", lineHeight: "1.55", color: "#3B3833" }}>{v.sel.why}</p>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "10px 18px", flexWrap: "wrap", fontSize: "14px", color: "#5E5A52" }}>
            <span>{v.capText}</span>
            <button className="tap" onClick={v.capAct} style={{ border: "0", background: "none", padding: "4px 2px", fontSize: "14px", fontWeight: "600", color: "#211F1C", textDecoration: "underline", textUnderlineOffset: "3px" }}>{v.capLabel}</button>
          </div>
          <audio className="mcall" preload="none">
            <source src="/home/margaret-call.m4a" type="audio/mp4" />
          </audio>
          <div className="mcs" style={{ width: "100%", marginTop: "6px", textAlign: "left" }}>
            <div className="mc">
              <Image src="/home/narelle.webp" width={192} height={192} alt="" style={{ flex: "none", width: "56px", height: "56px", borderRadius: "10px", objectFit: "cover" }} sizes="56px" />
              <div style={{ minWidth: "0", display: "flex", flexDirection: "column", gap: "4px" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px" }}>
                  <h3 style={{ margin: "0", fontSize: "16px", fontWeight: "600", lineHeight: "1.3", color: "#211F1C" }}>Narelle Hughes</h3>
                  <span style={{ flex: "none", fontSize: "12.5px", fontWeight: "600", padding: "3px 10px", borderRadius: "999px", background: "#FDEEDE", color: "#A8470F" }}>Frustrated</span>
                </div>
                <p style={{ margin: "0", fontSize: "13px", lineHeight: "1.4", color: "#6B675F" }}>47 · The Gap, Brisbane · Voice call</p>
                <p style={{ margin: "4px 0 0", fontSize: "14px", lineHeight: "1.5", color: "#4A4640" }}>Hail damaged her roof two weeks ago. Nobody has called back, and she wants a date for the builder.</p>
              </div>
            </div>
            <div className="mc">
              <Image src="/home/daniel.webp" width={192} height={192} alt="" style={{ flex: "none", width: "56px", height: "56px", borderRadius: "10px", objectFit: "cover" }} sizes="56px" />
              <div style={{ minWidth: "0", display: "flex", flexDirection: "column", gap: "4px" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px" }}>
                  <h3 style={{ margin: "0", fontSize: "16px", fontWeight: "600", lineHeight: "1.3", color: "#211F1C" }}>Daniel Okafor</h3>
                  <span style={{ flex: "none", fontSize: "12.5px", fontWeight: "600", padding: "3px 10px", borderRadius: "999px", background: "#FDEEDE", color: "#A8470F" }}>Anxious</span>
                </div>
                <p style={{ margin: "0", fontSize: "13px", lineHeight: "1.4", color: "#6B675F" }}>41 · Melbourne · Chat</p>
                <p style={{ margin: "4px 0 0", fontSize: "14px", lineHeight: "1.5", color: "#4A4640" }}>He has just reached his Brisbane hotel at 8:45 pm for a work conference, and there’s no booking in his name.</p>
              </div>
            </div>
            <div className="mc">
              <Image src="/home/denise.webp" width={192} height={192} alt="" style={{ flex: "none", width: "56px", height: "56px", borderRadius: "10px", objectFit: "cover" }} sizes="56px" />
              <div style={{ minWidth: "0", display: "flex", flexDirection: "column", gap: "4px" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px" }}>
                  <h3 style={{ margin: "0", fontSize: "16px", fontWeight: "600", lineHeight: "1.3", color: "#211F1C" }}>Denise Kowalczyk</h3>
                  <span style={{ flex: "none", fontSize: "12.5px", fontWeight: "600", padding: "3px 10px", borderRadius: "999px", background: "#FDEEDE", color: "#A8470F" }}>Worried</span>
                </div>
                <p style={{ margin: "0", fontSize: "13px", lineHeight: "1.4", color: "#6B675F" }}>47 · Glenelg, Adelaide · Voice call</p>
                <p style={{ margin: "4px 0 0", fontSize: "14px", lineHeight: "1.5", color: "#4A4640" }}>Her windscreen is cracked and she drives to see her mum on Saturday. Friendly, but anxious it won’t be fixed in time.</p>
              </div>
            </div>
          </div>
        </div>
      </section>
      <section id="how" style={{ padding: "clamp(48px, 4.4vw, 64px) 24px", background: "radial-gradient(40% 55% at 96% 8%, rgba(247,132,30,0.14), rgba(247,132,30,0) 70%), radial-gradient(45% 60% at 4% 96%, rgba(255,205,222,0.42), rgba(255,205,222,0) 70%), #FAF8F4" }}>
        <div style={{ maxWidth: "1200px", margin: "0 auto", display: "flex", flexDirection: "column", gap: "30px" }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "16px", textAlign: "center" }}>
            <p style={{ margin: "0", fontSize: "13px", fontWeight: "600", letterSpacing: "0.08em", textTransform: "uppercase", color: "#B14C15" }}>How it works</p>
            <h2 className="d" style={{ margin: "0", fontSize: "clamp(32px, 3.6vw, 50px)", lineHeight: "1.1", letterSpacing: "-0.025em", fontWeight: "500", textWrap: "balance" }}>From one sentence to a scored practice call</h2>
            <p style={{ margin: "0", maxWidth: "680px", fontSize: "17px", lineHeight: "1.6", color: "#5E5A52" }}>There are no blank forms to fill in and no scripts to write. Trainera drafts everything, and you check it before anyone sees it.</p>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "20px" }}>
            <div className="card" style={{ flex: "1 1 300px", background: "#FFFFFF", borderRadius: "24px", padding: "14px 14px 30px", display: "flex", flexDirection: "column", gap: "12px", boxShadow: "0 10px 30px rgba(33,31,28,0.05)" }}>
              <Image src="/home/how-1.webp" width={1280} height={800} alt="The New scenario screen in Trainera with one sentence typed in and a button to upload a file" style={{ display: "block", width: "100%", height: "auto", borderRadius: "14px", border: "1px solid #EDE8DE", background: "#FAF8F4" }} sizes="(max-width: 980px) 100vw, 400px" />
              <div className="d" style={{ margin: "8px 18px 0", fontSize: "34px", lineHeight: "1", fontWeight: "300", letterSpacing: "-0.03em", color: "#B14C15" }}>01</div>
              <h3 className="d" style={{ margin: "0 18px", fontSize: "24px", lineHeight: "1.2", letterSpacing: "-0.02em", fontWeight: "500" }}>Tell Trainera about the call</h3>
              <p style={{ margin: "0 18px", fontSize: "15px", lineHeight: "1.6", color: "#5E5A52" }}>Upload a policy, a training deck or a recording of a real call, or describe the situation in a sentence. Trainera writes the AI customer, their backstory, what they know and a scorecard to grade against.</p>
            </div>
            <div className="card" style={{ flex: "1 1 300px", background: "#FFFFFF", borderRadius: "24px", padding: "14px 14px 30px", display: "flex", flexDirection: "column", gap: "12px", boxShadow: "0 10px 30px rgba(33,31,28,0.05)" }}>
              <Image src="/home/how-2.webp" width={1280} height={800} alt="A practice call in Trainera ready to start: the AI customer, her mood and the Start call button" style={{ display: "block", width: "100%", height: "auto", borderRadius: "14px", border: "1px solid #EDE8DE", background: "#FAF8F4" }} sizes="(max-width: 980px) 100vw, 400px" />
              <div className="d" style={{ margin: "8px 18px 0", fontSize: "34px", lineHeight: "1", fontWeight: "300", letterSpacing: "-0.03em", color: "#B14C15" }}>02</div>
              <h3 className="d" style={{ margin: "0 18px", fontSize: "24px", lineHeight: "1.2", letterSpacing: "-0.02em", fontWeight: "500" }}>Your people practise</h3>
              <p style={{ margin: "0 18px", fontSize: "15px", lineHeight: "1.6", color: "#5E5A52" }}>They talk to the AI customer out loud or by chat, as many times as they need. Good listening calms the customer down, rushing makes them angrier, and some details only come out if your person asks.</p>
            </div>
            <div className="card" style={{ flex: "1 1 300px", background: "#FFFFFF", borderRadius: "24px", padding: "14px 14px 30px", display: "flex", flexDirection: "column", gap: "12px", boxShadow: "0 10px 30px rgba(33,31,28,0.05)" }}>
              <Image src="/home/how-3.webp" width={1280} height={800} alt="A scored call in Trainera: 90 out of 100, with Empathy and Clarity scored and quotes from the call" style={{ display: "block", width: "100%", height: "auto", borderRadius: "14px", border: "1px solid #EDE8DE", background: "#FAF8F4" }} sizes="(max-width: 980px) 100vw, 400px" />
              <div className="d" style={{ margin: "8px 18px 0", fontSize: "34px", lineHeight: "1", fontWeight: "300", letterSpacing: "-0.03em", color: "#B14C15" }}>03</div>
              <h3 className="d" style={{ margin: "0 18px", fontSize: "24px", lineHeight: "1.2", letterSpacing: "-0.02em", fontWeight: "500" }}>Everyone gets scored and coached</h3>
              <p style={{ margin: "0 18px", fontSize: "15px", lineHeight: "1.6", color: "#5E5A52" }}>Minutes after the call ends, Trainera scores it out of 100 against your criteria. Each score comes with quotes from the call and one clear thing to try next time.</p>
            </div>
          </div>
        </div>
      </section>
      <section id="why" style={{ padding: "clamp(48px, 4.4vw, 64px) 24px", background: "#FFFFFF" }}>
        <div style={{ maxWidth: "1200px", margin: "0 auto", display: "flex", flexDirection: "column", gap: "40px" }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "16px", textAlign: "center" }}>
            <p style={{ margin: "0", fontSize: "13px", fontWeight: "600", letterSpacing: "0.08em", textTransform: "uppercase", color: "#B14C15" }}>Why teams choose Trainera</p>
            <h2 className="d" style={{ margin: "0", fontSize: "clamp(32px, 3.6vw, 50px)", lineHeight: "1.1", letterSpacing: "-0.025em", fontWeight: "500", textWrap: "balance" }}>
              {"Practice that feels like "}
              <span style={{ color: "#D96A12" }}>the real job</span>
            </h2>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "20px" }}>
            <div className="card" style={{ flex: "1 1 320px", background: "#FAF8F4", borderRadius: "24px", padding: "30px", display: "flex", flexDirection: "column", gap: "12px" }}>
              <div style={{ width: "48px", height: "48px", borderRadius: "14px", background: "#FFFFFF", boxShadow: "0 6px 16px rgba(33,31,28,0.08)", display: "flex", alignItems: "center", justifyContent: "center", color: "#B14C15" }}>
                <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3" />
                </svg>
              </div>
              <h3 className="d" style={{ margin: "6px 0 0", fontSize: "22px", lineHeight: "1.2", letterSpacing: "-0.02em", fontWeight: "500" }}>Conditions that feel real</h3>
              <p style={{ margin: "0", fontSize: "15px", lineHeight: "1.6", color: "#5E5A52" }}>Natural voices with a range of accents. Customers interrupt, hesitate and change their minds, just like on the phones.</p>
            </div>
            <div className="card" style={{ flex: "1 1 320px", background: "#FAF8F4", borderRadius: "24px", padding: "30px", display: "flex", flexDirection: "column", gap: "12px" }}>
              <div style={{ width: "48px", height: "48px", borderRadius: "14px", background: "#FFFFFF", boxShadow: "0 6px 16px rgba(33,31,28,0.08)", display: "flex", alignItems: "center", justifyContent: "center", color: "#B14C15" }}>
                <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
              </div>
              <h3 className="d" style={{ margin: "6px 0 0", fontSize: "22px", lineHeight: "1.2", letterSpacing: "-0.02em", fontWeight: "500" }}>Any call, any time</h3>
              <p style={{ margin: "0", fontSize: "15px", lineHeight: "1.6", color: "#5E5A52" }}>Nobody waits for a trainer or a colleague to play the customer. People can practise at 7 am or 11 pm.</p>
            </div>
            <div className="card" style={{ flex: "1 1 320px", background: "#FAF8F4", borderRadius: "24px", padding: "30px", display: "flex", flexDirection: "column", gap: "12px" }}>
              <div style={{ width: "48px", height: "48px", borderRadius: "14px", background: "#FFFFFF", boxShadow: "0 6px 16px rgba(33,31,28,0.08)", display: "flex", alignItems: "center", justifyContent: "center", color: "#B14C15" }}>
                <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <circle cx="12" cy="12" r="6" />
                  <circle cx="12" cy="12" r="2" />
                </svg>
              </div>
              <h3 className="d" style={{ margin: "6px 0 0", fontSize: "22px", lineHeight: "1.2", letterSpacing: "-0.02em", fontWeight: "500" }}>Your standards</h3>
              <p style={{ margin: "0", fontSize: "15px", lineHeight: "1.6", color: "#5E5A52" }}>Your scorecards, products, processes and wording. Trainera grades against what good looks like in your business.</p>
            </div>
          </div>
        </div>
      </section>
      <section id="csia" style={{ padding: "clamp(28px, 2.8vw, 40px) 24px clamp(52px, 5.2vw, 76px)", background: "radial-gradient(50% 30% at 60% 0%, rgba(253,231,186,0.55), rgba(253,231,186,0) 70%), linear-gradient(180deg, #FFFDFB 0%, #FDE9D6 62%, #FAF8F4 100%)" }}>
        <div style={{ maxWidth: "1200px", margin: "0 auto", background: "#211F1C", color: "#FFFFFF", borderRadius: "28px", padding: "clamp(22px, 3.2vw, 44px)", boxShadow: "0 30px 70px rgba(33,31,28,0.22)", display: "flex", flexWrap: "wrap", gap: "28px 48px", alignItems: "center" }}>
          <div style={{ flex: "1 1 340px", display: "flex", flexDirection: "column", alignItems: "flex-start", gap: "16px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "14px", flexWrap: "wrap" }}>
              <span style={{ display: "inline-flex", background: "#FFFFFF", borderRadius: "12px", padding: "8px 12px" }}>
                <Image src="/csia/csia-logo.png" width={753} height={401} alt="CSIA" style={{ display: "block", height: "30px", width: "auto" }} sizes="120px" />
              </span>
              <p style={{ margin: "0", fontSize: "13px", fontWeight: "600", letterSpacing: "0.08em", textTransform: "uppercase", color: "#F7841E" }}>Chosen by CSIA to deliver CCCE</p>
            </div>
            <h2 className="d" style={{ margin: "0", fontSize: "clamp(28px, 3vw, 42px)", lineHeight: "1.12", letterSpacing: "-0.025em", fontWeight: "400", textWrap: "balance" }}>Built with professional trainers</h2>
            <p style={{ margin: "0", fontSize: "16px", lineHeight: "1.6", color: "rgba(255,255,255,0.82)" }}>Since 1997, the Customer Service Institute of Australia (CSIA) has helped Australian organisations raise the bar for customer experience through specialist training and certification aligned with an internationally recognised standard. CSIA’s certified trainers chose Trainera to deliver their Certified Contact Centre Excellence (CCCE) program, and helped shape how it works. The program has six modules with Sia, your AI coach, sample calls to learn from and realistic practice conversations. Learners who complete it earn the Certified Contact Centre Professional (CCCP) qualification.</p>
            <p style={{ margin: "0", fontSize: "14px", lineHeight: "1.55", color: "rgba(255,255,255,0.72)" }}>Presented on stage at the CSIA Australian Service Excellence Awards gala dinner on 6 November 2026, to an audience of hundreds.</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", marginTop: "4px" }}>
              <Link className="pill" href="/CCCE" style={{ background: "#F7841E", color: "#211F1C", textDecoration: "none", fontWeight: "600", fontSize: "15px", padding: "12px 22px", borderRadius: "999px", display: "inline-flex", alignItems: "center", gap: "10px" }}>
                {"See the CCCE program "}
                <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12h14" />
                  <path d="m12 5 7 7-7 7" />
                </svg>
              </Link>
              <Link className="pill" href="/book-a-demo" style={{ background: "transparent", border: "1px solid rgba(255,255,255,0.45)", color: "#FFFFFF", textDecoration: "none", fontWeight: "600", fontSize: "15px", padding: "11px 22px", borderRadius: "999px" }}>Book a demo</Link>
            </div>
          </div>
          <div style={{ flex: "1.4 1 460px", minWidth: "0", display: "flex", flexDirection: "column", gap: "12px" }}>
            <div style={{ position: "relative", aspectRatio: "16 / 9", borderRadius: "16px", overflow: "hidden", background: "#12100E" }}>
              {v.ccceOff && (
                <>
                  <button onClick={v.playCcce} aria-label="Play the CCCE program video, 1 minute 36 seconds" style={{ position: "absolute", inset: "0", width: "100%", height: "100%", border: "0", padding: "0", margin: "0", background: "#12100E", cursor: "pointer", display: "block", color: "#FFFFFF", font: "inherit", textAlign: "left" }}>
                    <Image src="/csia/ccce-promo-poster.jpg" width={1280} height={720} alt="" style={{ position: "absolute", inset: "0", width: "100%", height: "100%", objectFit: "cover" }} sizes="(max-width: 980px) 100vw, 640px" />
                    {" "}
                    <span style={{ position: "absolute", inset: "0", background: "linear-gradient(180deg, rgba(18,16,14,0) 52%, rgba(18,16,14,0.78) 100%)" }}></span>
                    {" "}
                    <span style={{ position: "absolute", left: "18px", right: "18px", bottom: "16px", display: "flex", alignItems: "center", gap: "14px" }}>
                      <span className="cplay" style={{ flex: "none", width: "58px", height: "58px", borderRadius: "999px", background: "#F7841E", color: "#211F1C", display: "inline-flex", alignItems: "center", justifyContent: "center", boxShadow: "0 10px 26px rgba(0,0,0,0.35)" }}>
                        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="currentColor" stroke="none">
                          <polygon points="6 3 20 12 6 21 6 3" />
                        </svg>
                      </span>
                      <span className="cplab" style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                        <span style={{ fontSize: "17px", fontWeight: "600", lineHeight: "1.25" }}>Watch the CCCE program video</span>
                        <span style={{ fontSize: "14px", color: "rgba(255,255,255,0.78)" }}>1 min 36 sec, with captions</span>
                      </span>
                    </span>
                  </button>
                </>
              )}
              {v.ccceOn && (
                <>
                  <video controls playsInline preload="auto" poster="/csia/ccce-promo-poster.jpg" aria-label="The CSIA Certified Contact Centre Excellence program video" style={{ position: "absolute", inset: "0", width: "100%", height: "100%", background: "#12100E" }}>
                    <source src="/csia/ccce-promo.mp4" type="video/mp4" />
                  </video>
                </>
              )}
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "12px" }}>
              <div className="ct" style={{ position: "relative", flex: "1 1 140px", minHeight: "124px", borderRadius: "16px", overflow: "hidden", background: "#12100E" }}>
                <Image src="/home/csia-gala-screen.webp" width={1600} height={1077} alt="The gala dinner with the Certified Contact Centre Excellence program on the stage screens" style={{ position: "absolute", inset: "0", width: "100%", height: "100%", objectFit: "cover", objectPosition: "62% 42%" }} sizes="(max-width: 600px) 30vw, 200px" />
              </div>
              <div className="ct" style={{ position: "relative", flex: "1 1 140px", minHeight: "124px", borderRadius: "16px", overflow: "hidden", background: "#12100E" }}>
                <Image src="/home/csia-stage.webp" width={1200} height={800} alt="A CSIA presenter at the lectern with the Certified Contact Centre welcome screen behind her" style={{ position: "absolute", inset: "0", width: "100%", height: "100%", objectFit: "cover", objectPosition: "40% 50%" }} sizes="(max-width: 600px) 30vw, 200px" />
              </div>
              <div className="ct" style={{ position: "relative", flex: "1 1 140px", minHeight: "124px", borderRadius: "16px", overflow: "hidden", background: "#12100E" }}>
                <Image src="/home/csia-gala-main.webp" width={1200} height={800} alt="The CSIA Australian Service Excellence Awards gala dinner: hundreds of guests at their tables in front of the stage screens" style={{ position: "absolute", inset: "0", width: "100%", height: "100%", objectFit: "cover", objectPosition: "62% 45%" }} sizes="(max-width: 600px) 30vw, 200px" />
              </div>
            </div>
          </div>
        </div>
      </section>
      <section style={{ padding: "clamp(40px, 4vw, 56px) 24px", background: "#FAF8F4" }}>
        <div style={{ maxWidth: "1200px", margin: "0 auto", display: "flex", flexDirection: "column", gap: "20px" }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "24px 44px", alignItems: "flex-start" }}>
            <div style={{ flex: "1 1 230px", display: "flex", flexDirection: "column", alignItems: "flex-start", gap: "10px" }}>
              <h2 className="d" style={{ margin: "0", fontSize: "clamp(26px, 2.6vw, 34px)", lineHeight: "1.1", letterSpacing: "-0.025em", fontWeight: "500" }}>Security and data</h2>
              <Link className="tap" href="/security" style={{ fontSize: "15px", fontWeight: "600", textUnderlineOffset: "3px" }}>Read more</Link>
            </div>
            <div style={{ flex: "1 1 230px", display: "flex", gap: "14px", alignItems: "flex-start" }}>
              <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#B14C15" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none", marginTop: "2px" }}>
                <path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                <h3 style={{ margin: "0", fontSize: "17px", fontWeight: "600", lineHeight: "1.3" }}>Stored in Australia</h3>
                <p style={{ margin: "0", fontSize: "14.5px", lineHeight: "1.55", color: "#5E5A52" }}>Your Trainera database and uploaded files are stored in Australia, in Sydney.</p>
              </div>
            </div>
            <div style={{ flex: "1 1 230px", display: "flex", gap: "14px", alignItems: "flex-start" }}>
              <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#B14C15" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none", marginTop: "2px" }}>
                <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
              </svg>
              <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                <h3 style={{ margin: "0", fontSize: "17px", fontWeight: "600", lineHeight: "1.3" }}>Kept separate</h3>
                <p style={{ margin: "0", fontSize: "14.5px", lineHeight: "1.55", color: "#5E5A52" }}>Each organisation’s data is kept separate from every other organisation’s.</p>
              </div>
            </div>
            <div style={{ flex: "1 1 230px", display: "flex", gap: "14px", alignItems: "flex-start" }}>
              <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#B14C15" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none", marginTop: "2px" }}>
                <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
                <circle cx="12" cy="12" r="3" />
              </svg>
              <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                <h3 style={{ margin: "0", fontSize: "17px", fontWeight: "600", lineHeight: "1.3" }}>You control the scores</h3>
                <p style={{ margin: "0", fontSize: "14.5px", lineHeight: "1.55", color: "#5E5A52" }}>Managers only, the score only, or full feedback. You decide for each training plan.</p>
              </div>
            </div>
          </div>
          <p style={{ margin: "0", paddingTop: "16px", borderTop: "1px solid rgba(33,31,28,0.10)", fontSize: "14px", lineHeight: "1.55", color: "#5E5A52" }}>To run practice calls and score them, conversations are processed by our AI and voice providers.</p>
        </div>
      </section>
      <section id="faq" style={{ padding: "clamp(52px, 5.2vw, 76px) 24px", background: "#FFFFFF" }}>
        <div style={{ maxWidth: "1200px", margin: "0 auto", display: "flex", flexWrap: "wrap", gap: "40px 80px", alignItems: "flex-start" }}>
          <div style={{ flex: "1 1 320px", display: "flex", flexDirection: "column", alignItems: "flex-start", gap: "16px" }}>
            <h2 className="d" style={{ margin: "0", fontSize: "clamp(32px, 3.6vw, 50px)", lineHeight: "1.1", letterSpacing: "-0.025em", fontWeight: "500" }}>What people ask us</h2>
            <p style={{ margin: "0", maxWidth: "420px", fontSize: "16px", lineHeight: "1.6", color: "#5E5A52" }}>If your question isn’t here, book a demo and ask us directly. We’ll show you Trainera working on a situation from your own team.</p>
            <Link className="pill" href="/book-a-demo" style={{ marginTop: "6px", background: "#FFFFFF", border: "1px solid rgba(33,31,28,0.22)", color: "#211F1C", textDecoration: "none", fontWeight: "600", fontSize: "15px", padding: "12px 22px", borderRadius: "999px" }}>Book a demo</Link>
          </div>
          <div style={{ flex: "2 1 480px", minWidth: "0", display: "flex", flexDirection: "column" }}>
            {v.faqs.map((q, qIndex) => (
              <Fragment key={qIndex}>
                <div style={{ borderTop: "1px solid rgba(33,31,28,0.12)" }}>
                  <button onClick={q.pick} style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "20px", textAlign: "left", background: "transparent", border: "0", padding: "22px 0", fontSize: "18px", fontWeight: "600", color: "#211F1C" }}>
                    <span>{q.q}</span>
                    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#B14C15" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none", transition: "transform .2s ease", transform: q.turn }}>
                      <path d="M5 12h14" />
                      <path d="M12 5v14" />
                    </svg>
                  </button>
                  {q.open && (
                    <>
                      <p style={{ margin: "0", padding: "0 44px 24px 0", fontSize: "16px", lineHeight: "1.65", color: "#5E5A52" }}>{q.a}</p>
                    </>
                  )}
                </div>
              </Fragment>
            ))}
          </div>
        </div>
      </section>
      <section style={{ padding: "clamp(56px, 5vw, 80px) 24px", background: "radial-gradient(55% 80% at 10% 100%, rgba(247,132,30,0.42), rgba(247,132,30,0) 70%), radial-gradient(50% 80% at 92% 0%, rgba(255,184,208,0.55), rgba(255,184,208,0) 70%), radial-gradient(60% 90% at 60% 110%, rgba(253,218,150,0.70), rgba(253,218,150,0) 70%), #FFF3E6" }}>
        <div style={{ maxWidth: "860px", margin: "0 auto", display: "flex", flexDirection: "column", alignItems: "center", gap: "22px", textAlign: "center" }}>
          <h2 className="d" style={{ margin: "0", fontSize: "clamp(36px, 4.8vw, 68px)", lineHeight: "1.06", letterSpacing: "-0.03em", fontWeight: "400", textWrap: "balance" }}>See Trainera with one of your own calls</h2>
          <p style={{ margin: "0", maxWidth: "600px", fontSize: "18px", lineHeight: "1.6", color: "#4A463F" }}>Book a demo and bring a situation your team finds hard. We’ll turn it into a practice call so you can hear how it works.</p>
          <div style={{ display: "flex", gap: "14px", flexWrap: "wrap", justifyContent: "center", marginTop: "6px" }}>
            <Link className="pill" href="/book-a-demo" style={{ background: "#211F1C", color: "#FFFFFF", textDecoration: "none", fontWeight: "600", fontSize: "16px", padding: "15px 26px", borderRadius: "999px", display: "inline-flex", alignItems: "center", gap: "10px" }}>
              {"Book a demo "}
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14" />
                <path d="m12 5 7 7-7 7" />
              </svg>
            </Link>
            <a className="pill" href={loginUrl} style={{ background: "#FFFFFF", color: "#211F1C", textDecoration: "none", fontWeight: "600", fontSize: "16px", padding: "15px 26px", borderRadius: "999px" }}>Log in</a>
          </div>
        </div>
      </section>
      <footer style={{ background: "#1A1816", color: "#FFFFFF", padding: "64px 24px 36px" }}>
        <div style={{ maxWidth: "1200px", margin: "0 auto", display: "flex", flexDirection: "column", gap: "44px" }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "40px 64px", justifyContent: "space-between" }}>
            <div style={{ flex: "1 1 280px", maxWidth: "360px", display: "flex", flexDirection: "column", gap: "18px" }}>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: "5px", alignSelf: "flex-start" }}>
                <Image src="/brand/trainera-logo.png" width={1147} height={320} alt="Trainera" style={{ display: "block", width: "140px", height: "auto", filter: "brightness(0) invert(1)" }} sizes="160px" />
                <span aria-hidden="true" style={{ display: "block", paddingLeft: "2px", whiteSpace: "nowrap", font: "italic 800 13.4px/1 'Inter Variable', Inter, system-ui, sans-serif", letterSpacing: "-0.012em", color: "#FFFFFF" }}>
                  {"A New "}
                  <span style={{ color: "#F7841E" }}>Era</span>
                  {" In Training"}
                </span>
              </div>
              <p style={{ margin: "0", fontSize: "14px", lineHeight: "1.6", color: "#CFCAC0" }}>The AI training platform for teams that talk to customers. Practise real conversations, get scored against your standards and get ready faster.</p>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <p style={{ margin: "0 0 4px", fontSize: "12px", fontWeight: "600", letterSpacing: "0.1em", textTransform: "uppercase", color: "#A8A297" }}>Platform</p>
              <a className="fl" href="#how">How it works</a>
              <a className="fl" href="#customers">AI customers</a>
              <a className="fl" href="#platform" onClick={v.goHire}>Hire</a>
              <a className="fl" href="#platform" onClick={v.goOnboard}>Onboard</a>
              <a className="fl" href="#platform" onClick={v.goTrain}>Train</a>
              <a className="fl" href="#platform" onClick={v.goCoach}>Coach</a>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <p style={{ margin: "0 0 4px", fontSize: "12px", fontWeight: "600", letterSpacing: "0.1em", textTransform: "uppercase", color: "#A8A297" }}>Company</p>
              <a className="fl" href="#why">Why Trainera</a>
              <a className="fl" href="#faq">FAQ</a>
              <Link className="fl" href="/security">Security and data</Link>
              <Link className="fl" href="/privacy">Privacy policy</Link>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <p style={{ margin: "0 0 4px", fontSize: "12px", fontWeight: "600", letterSpacing: "0.1em", textTransform: "uppercase", color: "#A8A297" }}>Get in touch</p>
              <Link className="fl" href="/book-a-demo">Book a demo</Link>
              <a className="fl" href={loginUrl}>Log in</a>
            </div>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px 24px", justifyContent: "space-between", paddingTop: "24px", borderTop: "1px solid rgba(255,255,255,0.12)", fontSize: "13px", color: "#A8A297" }}>
            <span>© 2026 Trainera</span>
            <span>AI training for teams that talk to customers</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
