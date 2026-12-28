"use client";

import { FormEvent, useEffect, useState } from "react";

type View = "overview" | "search" | "matching" | "draft" | "settings";
type Job = {
  title: string;
  company: string;
  description: string;
  location: string;
  url: string;
  requirements: string[];
};
type Candidate = {
  skills: string[];
  experience_summary: string;
  projects: string[];
  preferences: Record<string, string>;
};
type MatchResult = {
  score: number;
  classification: string;
  components: Record<string, number>;
  gaps: string[];
  meets_configured_threshold: boolean;
  note: string;
};
type DraftResult = {
  draft_id: string;
  subject: string;
  body: string;
  recipient: string | null;
  status: string;
  requires_human_approval: boolean;
  warning: string;
};
type Listing = {
  source: string;
  source_id: string;
  title: string;
  company: string;
  location: string | null;
  url: string | null;
  description: string;
  tags?: string[];
};
type JobSearchResult = { count: number; jobs: Listing[]; sources: string[] };
type ConfigStatus = {
  discovery_enabled: boolean;
  telegram_enabled: boolean;
  gmail_enabled: boolean;
  email_sending_enabled: boolean;
  gmail_monitoring_enabled: boolean;
  approval_required: boolean;
};
type Configuration = {
  telegram_enabled: boolean; telegram_bot_configured: boolean; telegram_allowed_user_ids: string; telegram_polling_enabled: boolean; approval_expiry_hours: number;
  gmail_enabled: boolean; gmail_client_id: string; gmail_client_secret_configured: boolean; gmail_redirect_uri: string; gmail_sender_email: string; gmail_monitoring_enabled: boolean;
  email_sending_enabled: boolean; email_daily_limit: number; email_min_interval_seconds: number; email_reply_to: string; email_display_name: string;
  discovery_enabled: boolean; discovery_interval_hours: number; job_sources: string;
};

const initialJob: Job = {
  title: "",
  company: "",
  description: "",
  location: "",
  url: "",
  requirements: [],
};
const initialCandidate: Candidate = {
  skills: [],
  experience_summary: "",
  projects: [],
  preferences: {},
};

const componentLabels: Record<string, string> = {
  technical_skills: "Technical skills",
  experience: "Experience",
  ai_specialization: "AI specialization",
  responsibilities: "Responsibilities",
  preferences: "Preferences",
};

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/backend${path}`, {
    ...init,
    headers: {
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const detail =
      typeof payload?.detail === "string"
        ? payload.detail
        : `The API returned ${response.status} ${response.statusText}.`;
    throw new Error(detail);
  }
  return payload as T;
}

function splitList(value: string) {
  return value
    .split(/[,\n]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function AppIcon({ name }: { name: string }) {
  const paths: Record<string, string> = {
    overview: "M3 3h7v7H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 14h7v7H3z",
    matching: "m20 20-4.5-4.5M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Z",
    draft: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
    settings: "M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-2.1 2.1-.06-.06a1.7 1.7 0 0 0-1.88-.34 1.7 1.7 0 0 0-1.03 1.56v.1h-3v-.1a1.7 1.7 0 0 0-1.03-1.56 1.7 1.7 0 0 0-1.88.34l-.06.06-2.1-2.1.06-.06A1.7 1.7 0 0 0 7.06 15 1.7 1.7 0 0 0 5.5 14H5.4v-3h.1a1.7 1.7 0 0 0 1.56-1.03 1.7 1.7 0 0 0-.34-1.88l-.06-.06 2.1-2.1.06.06a1.7 1.7 0 0 0 1.88.34 1.7 1.7 0 0 0 1.03-1.56v-.1h3v.1a1.7 1.7 0 0 0 1.03 1.56 1.7 1.7 0 0 0 1.88-.34l.06-.06 2.1 2.1-.06.06a1.7 1.7 0 0 0-.34 1.88A1.7 1.7 0 0 0 20.5 11h.1v3h-.1A1.7 1.7 0 0 0 19.4 15Z",
    arrow: "M5 12h14m-7-7 7 7-7 7",
    check: "m5 12 4 4L19 6",
    spark: "m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z",
  };
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
      <path d={paths[name] ?? paths.overview} />
    </svg>
  );
}

function StatusPill({ online }: { online: boolean | null }) {
  const label = online === null ? "Checking API" : online ? "API connected" : "API offline";
  return (
    <span className={`status-pill ${online ? "is-online" : online === false ? "is-offline" : ""}`}>
      <span className="status-dot" />
      {label}
    </span>
  );
}

function ToggleStatus({ label, enabled }: { label: string; enabled: boolean }) {
  return (
    <div className="toggle-row">
      <span className={`toggle-icon ${enabled ? "enabled" : ""}`}>
        <AppIcon name={enabled ? "check" : "overview"} />
      </span>
      <span className="toggle-label">{label}</span>
      <span className={`toggle-state ${enabled ? "enabled" : ""}`}>
        {enabled ? "Enabled" : "Off"}
      </span>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  multiline = false,
  hint,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  multiline?: boolean;
  hint?: string;
  type?: "text" | "password" | "number";
}) {
  return (
    <label className={`field ${multiline ? "field-wide" : ""}`}>
      <span className="field-label">{label}</span>
      {multiline ? (
        <textarea
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          rows={4}
        />
      ) : (
        <input
          value={value}
          type={type}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
        />
      )}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

export default function Home() {
  const [view, setView] = useState<View>("overview");
  const [health, setHealth] = useState<boolean | null>(null);
  const [config, setConfig] = useState<ConfigStatus | null>(null);
  const [configuration, setConfiguration] = useState<Configuration | null>(null);
  const [settingsForm, setSettingsForm] = useState<Record<string, string | boolean | number>>({});
  const [settingsMessage, setSettingsMessage] = useState("");
  const [statusError, setStatusError] = useState("");
  const [job, setJob] = useState<Job>(initialJob);
  const [candidate, setCandidate] = useState<Candidate>(initialCandidate);
  const [requirementsText, setRequirementsText] = useState("");
  const [skillsText, setSkillsText] = useState("");
  const [projectsText, setProjectsText] = useState("");
  const [match, setMatch] = useState<MatchResult | null>(null);
  const [draft, setDraft] = useState<DraftResult | null>(null);
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      request<{ status: string }>("/health"),
      request<ConfigStatus>("/api/config/status"),
      request<Configuration>("/api/config"),
    ]).then(([healthResult, configResult, detailsResult]) => {
      if (!active) return;
      if (healthResult.status === "fulfilled") {
        setHealth(healthResult.value.status === "ok");
      } else {
        setHealth(false);
      }
      if (configResult.status === "fulfilled") {
        setConfig(configResult.value);
      }
      if (detailsResult.status === "fulfilled") {
        setConfiguration(detailsResult.value);
        setSettingsForm(detailsResult.value);
      }
      if (healthResult.status === "rejected" || configResult.status === "rejected" || detailsResult.status === "rejected") {
        setStatusError("Could not load all service status. Check that the API is running.");
      }
    });
    return () => {
      active = false;
    };
  }, []);

  function updateSetting(key: string, value: string | boolean) {
    setSettingsForm((current) => ({ ...current, [key]: value }));
  }

  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSettingsMessage("");
    setBusy(true);
    const payload = { ...settingsForm } as Record<string, string | boolean | number>;
    ["approval_expiry_hours", "email_daily_limit", "email_min_interval_seconds", "discovery_interval_hours"].forEach((key) => {
      payload[key] = Number(payload[key]);
    });
    delete payload.telegram_bot_configured;
    delete payload.gmail_client_secret_configured;
    try {
      const updated = await request<Configuration>("/api/config", { method: "PATCH", body: JSON.stringify(payload) });
      setConfiguration(updated);
      setSettingsForm(updated);
      setConfig(await request<ConfigStatus>("/api/config/status"));
      setSettingsMessage("Saved locally. Changes are active now and stored in .env.");
    } catch (error) {
      setSettingsMessage(error instanceof Error ? error.message : "Could not save configuration.");
    } finally {
      setBusy(false);
    }
  }

  function updateJob<Key extends keyof Job>(key: Key, value: Job[Key]) {
    setJob((current) => ({ ...current, [key]: value }));
  }

  function updateCandidate<Key extends keyof Candidate>(key: Key, value: Candidate[Key]) {
    setCandidate((current) => ({ ...current, [key]: value }));
  }

  async function submit(event: FormEvent<HTMLFormElement>, action: "matching" | "draft") {
    event.preventDefault();
    setFormError("");
    setMatch(null);
    setDraft(null);
    setBusy(true);
    const payload = {
      job: { ...job, requirements: splitList(requirementsText) },
      candidate: {
        ...candidate,
        skills: splitList(skillsText),
        projects: splitList(projectsText),
      },
    };
    try {
      if (action === "matching") {
        setMatch(await request<MatchResult>("/api/matching/preview", {
          method: "POST",
          body: JSON.stringify(payload),
        }));
      } else {
        setDraft(await request<DraftResult>("/api/applications/draft", {
          method: "POST",
          body: JSON.stringify(payload),
        }));
      }
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "The request failed unexpectedly.");
    } finally {
      setBusy(false);
    }
  }

  const pageTitle =
    view === "overview" ? "Your career workspace" : view === "search" ? "Find jobs" : view === "matching" ? "Match preview" : view === "draft" ? "Application draft" : "Settings";

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" onClick={() => setView("overview")} aria-label="Gaia home">
          <span className="brand-mark"><span /></span>
          <span className="brand-name">gaia<span>.</span></span>
        </a>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="sidebar-nav" aria-label="Main navigation">
          {([
            ["overview", "Overview"],
            ["search", "Find jobs"],
            ["matching", "Match preview"],
            ["draft", "Application draft"],
            ["settings", "Settings"],
          ] as const).map(([id, label]) => (
            <button
              className={`nav-item ${view === id ? "active" : ""}`}
              key={id}
              onClick={() => {
                setView(id);
                setFormError("");
              }}
            >
              <AppIcon name={id} />
              <span>{label}</span>
              {view === id && <span className="nav-active-mark" />}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="safety-card">
            <div className="safety-icon"><AppIcon name="check" /></div>
            <div className="safety-title">You stay in control</div>
            <p>Every application is a draft. Nothing is sent without your approval.</p>
            <button onClick={() => setView("draft")} className="safety-link">
              Review safeguards <span>↗</span>
            </button>
          </div>
          <div className="profile-chip">
            <div className="avatar">B</div>
            <div className="profile-copy"><strong>Career assistant</strong><span>Personal workspace</span></div>
            <span className="profile-menu">···</span>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb"><span>Workspace</span><span className="crumb-slash">/</span><strong>{pageTitle}</strong></div>
          <div className="topbar-actions"><StatusPill online={health} /><span className="topbar-date">Private workspace</span></div>
        </header>

        <div className="content">
          {view === "overview" ? (
            <>
              <section className="welcome-row">
                <div>
                  <div className="eyebrow"><span className="eyebrow-line" /> YOUR NEXT CHAPTER, WELL CONSIDERED</div>
                  <h1>A little more <em>you</em> in every application.</h1>
                  <p className="welcome-copy">Find the roles that fit, understand your strengths, and prepare thoughtful applications — all with you in the loop.</p>
                </div>
                <div className="hero-art" aria-hidden="true">
                  <div className="orbit orbit-one" /><div className="orbit orbit-two" />
                  <div className="hero-sun" /><div className="hero-leaf leaf-one" /><div className="hero-leaf leaf-two" />
                  <span className="hero-sparkle sparkle-one">✳</span><span className="hero-sparkle sparkle-two">✳</span>
                </div>
              </section>

              {statusError && <div className="notice notice-error" role="status">{statusError}</div>}

              <div className="section-heading status-heading">
                <div><h2>System status</h2><p>A transparent view of what’s connected and what’s not.</p></div>
                <span className="live-label"><span /> LIVE STATUS</span>
              </div>
              <section className="status-grid" aria-label="System configuration">
                {config ? (
                  <>
                    <StatusCard title="Job discovery" detail="Opportunity sources" enabled={config.discovery_enabled} index="01" />
                    <StatusCard title="Telegram approval" detail="Human review channel" enabled={config.telegram_enabled} index="02" />
                    <StatusCard title="Gmail connection" detail="Application mailbox" enabled={config.gmail_enabled} index="03" />
                    <StatusCard title="Gmail monitoring" detail="Inbox reply monitoring" enabled={config.gmail_monitoring_enabled} index="04" />
                    <StatusCard title="Email sending" detail="Disabled by default" enabled={config.email_sending_enabled} index="05" />
                    <StatusCard title="Human approval" detail="Required before sending" enabled={config.approval_required} index="06" />
                  </>
                ) : (
                  <div className="status-loading">{health === false ? "Start the API to load configuration status." : "Loading configuration…"}</div>
                )}
              </section>

              <div className="section-heading next-heading">
                <div><h2>Make your next move</h2><p>Start with a role you’re curious about.</p></div>
              </div>
              <section className="action-grid">
                <button className="action-card" onClick={() => setView("matching")}>
                  <span className="action-number">01 / MATCH</span>
                  <span className="action-title">See how a role fits</span>
                  <span className="action-description">Compare a job with your skills and experience.</span>
                  <span className="action-arrow"><AppIcon name="arrow" /></span>
                </button>
                <button className="action-card action-card-accent" onClick={() => setView("draft")}>
                  <span className="action-number">02 / PREPARE</span>
                  <span className="action-title">Prepare an application</span>
                  <span className="action-description">Create a draft you can review and personalize.</span>
                  <span className="action-arrow"><AppIcon name="arrow" /></span>
                </button>
              </section>

              <section className="safeguards-strip">
                <div className="safeguard-heading"><span className="mini-shield"><AppIcon name="check" /></span><strong>Thoughtful by design</strong></div>
                <div className="safeguard-item"><span className="mini-check">✓</span> Drafts only — no automatic sending</div>
                <div className="safeguard-item"><span className="mini-check">✓</span> Approval required before action</div>
                <div className="safeguard-item"><span className="mini-check">✓</span> You review every claim</div>
              </section>
            </>
          ) : view === "settings" ? (
            <SettingsPage
              configuration={configuration}
              form={settingsForm}
              busy={busy}
              message={settingsMessage}
              onChange={updateSetting}
              onSubmit={saveSettings}
            />
          ) : view === "search" ? (
            <JobSearchPage onUseJob={(listing) => {
              setJob({
                title: listing.title ?? "",
                company: listing.company ?? "",
                description: listing.description ?? "",
                location: listing.location ?? "",
                url: listing.url ?? "",
                requirements: listing.tags ?? [],
              });
              setRequirementsText((listing.tags ?? []).join(", "));
              setView("matching");
            }} />
          ) : (
            <section className="tool-view">
              <div className="tool-heading">
                <div>
                  <div className="eyebrow"><span className="eyebrow-line" /> {view === "matching" ? "ROLE ASSESSMENT" : "HUMAN-REVIEWABLE ONLY"}</div>
                  <h1>{view === "matching" ? "Find the right fit." : "Start with a thoughtful draft."}</h1>
                  <p>{view === "matching" ? "Add a role and your background to get a transparent, criteria-based preview." : "Share a role and your experience to prepare a draft. Review and personalize it before using."}</p>
                </div>
                <button className="back-button" onClick={() => setView("overview")}>← <span>Back to overview</span></button>
              </div>

              {formError && <div className="notice notice-error" role="alert"><strong>Request failed.</strong> {formError}</div>}

              <div className={`workspace-grid ${view === "draft" ? "draft-workspace" : ""}`}>
                <form className="form-card" onSubmit={(event) => submit(event, view)}>
                  <div className="form-card-heading"><span className="step-badge">01</span><div><h2>The opportunity</h2><p>Tell us about the role you have in mind.</p></div></div>
                  <div className="field-grid">
                    <Field label="Job title" value={job.title} onChange={(value) => updateJob("title", value)} placeholder="e.g. Machine Learning Engineer" />
                    <Field label="Company" value={job.company} onChange={(value) => updateJob("company", value)} placeholder="e.g. Acme Labs" />
                    <Field label="Location" value={job.location} onChange={(value) => updateJob("location", value)} placeholder="Remote, city, or region" />
                    <Field label="Job listing URL" value={job.url} onChange={(value) => updateJob("url", value)} placeholder="https://" />
                    <Field label="Key requirements" value={requirementsText} onChange={setRequirementsText} placeholder="Python, LLMs, product thinking" hint="Separate skills with commas or new lines." />
                    <Field label="Job description" value={job.description} onChange={(value) => updateJob("description", value)} placeholder="Paste the role summary or responsibilities…" multiline />
                  </div>

                  <div className="form-divider" />
                  <div className="form-card-heading candidate-heading"><span className="step-badge sage">02</span><div><h2>Your background</h2><p>Use verified details you’re comfortable sharing.</p></div></div>
                  <div className="field-grid">
                    <Field label="Your skills" value={skillsText} onChange={setSkillsText} placeholder="Python, RAG, product design" hint="Separate skills with commas or new lines." />
                    <Field label="Projects" value={projectsText} onChange={setProjectsText} placeholder="Selected projects (optional)" hint="Separate projects with commas or new lines." />
                    <Field label="Experience summary" value={candidate.experience_summary} onChange={(value) => updateCandidate("experience_summary", value)} placeholder="A short summary of relevant experience…" multiline />
                  </div>
                  <div className="form-footer">
                    <span><span className="required-dot">*</span> Job title and company are required.</span>
                    <button className="primary-button" type="submit" disabled={busy || !job.title.trim() || !job.company.trim()}>
                      {busy ? "Working…" : view === "matching" ? "Preview match" : "Generate draft"}
                      {!busy && <AppIcon name="arrow" />}
                    </button>
                  </div>
                </form>

                <aside className="result-column">
                  {view === "matching" ? (
                    match ? <MatchPanel result={match} /> : <div className="empty-result">
                      <div className="result-icon"><AppIcon name="spark" /></div><h3>Your match, made clearer.</h3>
                      <p>Submit a role to see a score breakdown, matching strengths, and skills to explore.</p>
                      <div className="empty-result-note"><span>i</span> This is a starter heuristic, not a hiring prediction.</div>
                    </div>
                  ) : (
                    draft ? <DraftPanel draft={draft} /> : <div className="empty-result draft-empty">
                      <div className="result-icon"><AppIcon name="draft" /></div><h3>A starting point, not a send button.</h3>
                      <p>Your generated application stays here as a draft for you to review.</p>
                      <div className="approval-note"><AppIcon name="check" /><span><strong>Your approval comes first.</strong><br />This interface cannot send applications.</span></div>
                    </div>
                  )}
                  {config && <div className="connection-card"><div className="connection-title"><span className="connection-dot" /> SAFEGUARDS</div><ToggleStatus label="Human approval required" enabled={config.approval_required} /><ToggleStatus label="Email sending" enabled={config.email_sending_enabled} /></div>}
                </aside>
              </div>
            </section>
          )}
          <footer className="page-footer"><span>Gaia Career Agent</span><span>Built for a more intentional job search</span></footer>
        </div>
      </main>
    </div>
  );
}

function JobSearchPage({ onUseJob }: { onUseJob: (listing: Listing) => void }) {
  const [query, setQuery] = useState("");
  const [location, setLocation] = useState("");
  const [result, setResult] = useState<JobSearchResult | null>(null);
  const [error, setError] = useState("");
  const [searching, setSearching] = useState(false);

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSearching(true);
    setError("");
    try {
      setResult(await request<JobSearchResult>("/api/jobs/search", {
        method: "POST",
        body: JSON.stringify({ query, location, limit: 25 }),
      }));
    } catch (searchError) {
      setError(searchError instanceof Error ? searchError.message : "Job search could not be completed.");
    } finally {
      setSearching(false);
    }
  }

  return <section className="tool-view">
    <div className="tool-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> PUBLIC JOB SOURCES</div><h1>Find roles worth your time.</h1><p>Search supported public job feeds, then open a listing or use it for a match preview.</p></div></div>
    <form className="form-card" onSubmit={search}>
      <div className="form-card-heading"><span className="step-badge">01</span><div><h2>Search jobs</h2><p>Searches run when you press the button. Results are never applied to automatically.</p></div></div>
      <div className="field-grid"><Field label="Keywords" value={query} onChange={setQuery} placeholder="e.g. Python, AI engineer, product designer" /><Field label="Location" value={location} onChange={setLocation} placeholder="e.g. Remote, Singapore" /></div>
      <div className="form-footer"><span>Remote OK is enabled by default. Add company boards for Greenhouse or Lever in your environment.</span><button className="primary-button" type="submit" disabled={searching}>{searching ? "Searching…" : "Search jobs"}<AppIcon name="arrow" /></button></div>
    </form>
    {error && <div className="notice notice-error" role="alert">{error}</div>}
    {result && <section className="result-card" style={{ marginTop: 24 }}><div className="result-card-top"><div><span className="result-overline">SEARCH RESULTS</span><h2>{result.count} matching role{result.count === 1 ? "" : "s"}</h2></div></div>{result.jobs.length ? <div className="component-list">{result.jobs.map((listing) => <div className="component-row" key={`${listing.source}-${listing.source_id}`}><div className="component-label"><span><strong>{listing.title}</strong><br />{listing.company}{listing.location ? ` · ${listing.location}` : ""}<br /><small>{listing.source}</small></span><div>{listing.url && <a href={listing.url} target="_blank" rel="noreferrer">Open listing</a>}<br /><button className="back-button" type="button" onClick={() => onUseJob(listing)}>Use for match</button></div></div></div>)}</div> : <p className="no-gaps">No listings matched. Try fewer keywords or a broader location.</p>}</section>}
  </section>;
}

function SettingsPage({ configuration, form, busy, message, onChange, onSubmit }: { configuration: Configuration | null; form: Record<string, string | boolean | number>; busy: boolean; message: string; onChange: (key: string, value: string | boolean) => void; onSubmit: (event: FormEvent<HTMLFormElement>) => void }) {
  const value = (key: string) => String(form[key] ?? "");
  const enabled = (key: string) => Boolean(form[key]);
  return <section className="settings-view">
    <div className="tool-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> CONNECTIONS &amp; PREFERENCES</div><h1>Set up your workspace.</h1><p>Connect the services you want to use. Tokens and client secrets are write-only and never appear here after saving.</p></div></div>
    {!configuration ? <div className="status-loading">Loading configuration…</div> : <form className="settings-grid" onSubmit={onSubmit}>
      <div className="settings-main">
        <SettingsCard title="Telegram approvals" description="Receive approval requests in your private Telegram chat." active={enabled("telegram_enabled")} onToggle={() => onChange("telegram_enabled", !enabled("telegram_enabled"))}><div className="field-grid"><Field label="Bot token" type="password" value={value("telegram_bot_token")} onChange={(v) => onChange("telegram_bot_token", v)} placeholder={configuration.telegram_bot_configured ? "Configured — enter a replacement only" : "Paste token from BotFather"} hint="Stored locally; leave blank to keep the current token." /><Field label="Allowed Telegram user IDs" value={value("telegram_allowed_user_ids")} onChange={(v) => onChange("telegram_allowed_user_ids", v)} placeholder="123456789" hint="Comma-separated numeric IDs." /><ToggleInput label="Use long polling" checked={enabled("telegram_polling_enabled")} onChange={(v) => onChange("telegram_polling_enabled", v)} /><Field label="Approval expiry (hours)" type="number" value={value("approval_expiry_hours")} onChange={(v) => onChange("approval_expiry_hours", v)} /></div></SettingsCard>
        <SettingsCard title="Gmail connection" description="OAuth credentials for drafts, delivery, and optional reply monitoring." active={enabled("gmail_enabled")} onToggle={() => onChange("gmail_enabled", !enabled("gmail_enabled"))}><div className="field-grid"><Field label="OAuth client ID" value={value("gmail_client_id")} onChange={(v) => onChange("gmail_client_id", v)} placeholder="apps.googleusercontent.com" /><Field label="OAuth client secret" type="password" value={value("gmail_client_secret")} onChange={(v) => onChange("gmail_client_secret", v)} placeholder={configuration.gmail_client_secret_configured ? "Configured — enter a replacement only" : "Paste client secret"} hint="Stored locally; leave blank to keep the current secret." /><Field label="Redirect URI" value={value("gmail_redirect_uri")} onChange={(v) => onChange("gmail_redirect_uri", v)} /><Field label="Sender email" value={value("gmail_sender_email")} onChange={(v) => onChange("gmail_sender_email", v)} placeholder="you@example.com" /><ToggleInput label="Monitor replies (Gmail read access)" checked={enabled("gmail_monitoring_enabled")} onChange={(v) => onChange("gmail_monitoring_enabled", v)} /></div></SettingsCard>
        <SettingsCard title="Job discovery" description="Choose how Gaia looks for opportunities." active={enabled("discovery_enabled")} onToggle={() => onChange("discovery_enabled", !enabled("discovery_enabled"))}><div className="field-grid"><Field label="Sources" value={value("job_sources")} onChange={(v) => onChange("job_sources", v)} placeholder="greenhouse,lever,remoteok" hint="Separate sources with commas." /><Field label="Run every (hours)" type="number" value={value("discovery_interval_hours")} onChange={(v) => onChange("discovery_interval_hours", v)} /></div></SettingsCard>
      </div>
      <aside className="settings-aside"><SettingsCard title="Sending safeguards" description="Keep automation within limits you control." active={enabled("email_sending_enabled")} onToggle={() => onChange("email_sending_enabled", !enabled("email_sending_enabled"))}><div className="settings-stack"><Field label="Display name" value={value("email_display_name")} onChange={(v) => onChange("email_display_name", v)} /><Field label="Reply-to email" value={value("email_reply_to")} onChange={(v) => onChange("email_reply_to", v)} placeholder="Optional" /><Field label="Daily send limit" type="number" value={value("email_daily_limit")} onChange={(v) => onChange("email_daily_limit", v)} /><Field label="Minimum interval (seconds)" type="number" value={value("email_min_interval_seconds")} onChange={(v) => onChange("email_min_interval_seconds", v)} /></div></SettingsCard><div className="settings-note"><span className="mini-shield"><AppIcon name="check" /></span><div><strong>Always review before sending</strong><p>Enabling delivery does not remove Telegram approval requirements.</p></div></div>{message && <div className={`settings-message ${message.startsWith("Saved") ? "success" : "error"}`} role="status">{message}</div>}<button className="primary-button settings-save" type="submit" disabled={busy}>{busy ? "Saving…" : "Save configuration"}<AppIcon name="arrow" /></button></aside>
    </form>}
  </section>;
}

function SettingsCard({ title, description, active, onToggle, children }: { title: string; description: string; active: boolean; onToggle: () => void; children: React.ReactNode }) {
  return <section className="settings-card"><div className="settings-card-head"><div><h2>{title}</h2><p>{description}</p></div><button type="button" className={`switch ${active ? "on" : ""}`} role="switch" aria-checked={active} onClick={onToggle}><span /></button></div>{children}</section>;
}

function ToggleInput({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return <label className="settings-toggle"><span>{label}</span><input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} /><i /></label>;
}

function StatusCard({ title, detail, enabled, index }: { title: string; detail: string; enabled: boolean; index: string }) {
  return (
    <article className="status-card">
      <div className="status-card-top"><span className="status-index">{index}</span><span className={`status-indicator ${enabled ? "on" : ""}`}><span />{enabled ? "Active" : "Inactive"}</span></div>
      <h3>{title}</h3><p>{detail}</p>
      <div className={`status-rule ${enabled ? "on" : ""}`} />
    </article>
  );
}

function MatchPanel({ result }: { result: MatchResult }) {
  const score = Math.max(0, Math.min(100, result.score));
  return (
    <div className="result-card">
      <div className="result-card-top"><div><span className="result-overline">MATCH PREVIEW</span><h2>Your fit snapshot</h2></div><span className="sparkle-badge"><AppIcon name="spark" /></span></div>
      <div className="score-block"><div className="score-ring" style={{ "--score": `${score * 3.6}deg` } as React.CSSProperties}><div><strong>{score.toFixed(0)}</strong><span>/ 100</span></div></div><div className="score-copy"><span className={`classification classification-${result.classification.toLowerCase()}`}>{result.classification}</span><p>{result.meets_configured_threshold ? "Above your configured match threshold." : "Below your configured match threshold."}</p></div></div>
      <div className="component-list">
        {Object.entries(result.components).map(([key, value]) => (
          <div className="component-row" key={key}><div className="component-label"><span>{componentLabels[key] ?? key.replaceAll("_", " ")}</span><strong>{value}%</strong></div><div className="progress-track"><span style={{ width: `${Math.max(0, Math.min(100, value))}%` }} /></div></div>
        ))}
      </div>
      <div className="gaps-block"><h3>Skills to explore <span>{result.gaps.length}</span></h3>{result.gaps.length ? <div className="gap-tags">{result.gaps.map((gap) => <span key={gap}>{gap}</span>)}</div> : <p className="no-gaps">No requirement gaps found in this preview.</p>}</div>
      <p className="result-footnote">{result.note}</p>
    </div>
  );
}

function DraftPanel({ draft }: { draft: DraftResult }) {
  return (
    <div className="result-card draft-result">
      <div className="result-card-top"><div><span className="result-overline">APPLICATION DRAFT</span><h2>Ready for your review</h2></div><span className="draft-status">{draft.status.replaceAll("_", " ")}</span></div>
      <div className="draft-meta"><div><span>To</span><strong>{draft.recipient ?? "Recipient not provided"}</strong></div><div><span>Subject</span><strong>{draft.subject}</strong></div><div><span>Draft ID</span><strong className="draft-id">{draft.draft_id}</strong></div></div>
      <div className="draft-body"><span className="draft-body-label">MESSAGE PREVIEW</span><p>{draft.body}</p></div>
      <div className="draft-warning"><span>!</span><p><strong>{draft.requires_human_approval ? "Approval required before use." : "Review before use."}</strong><br />{draft.warning}</p></div>
      <div className="no-send-note"><AppIcon name="check" /><span>This draft has not been sent. Gaia does not send applications from this screen.</span></div>
    </div>
  );
}
