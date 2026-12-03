import { useEffect, useState, type FormEvent } from "react";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from "firebase/auth";
import { auth } from "./firebase-auth";
import { firebaseConfigured } from "./firebase-config";
import {
  createPortfolioItem,
  deletePortfolioItem,
  portfolioItemTypes,
  subscribeToAdminPortfolioItems,
  updatePortfolioItem,
  type PortfolioItem,
  type PortfolioItemInput,
  type PortfolioItemType,
} from "./portfolio";

type FormValues = {
  type: PortfolioItemType;
  title: string;
  summary: string;
  date: string;
  organization: string;
  link: string;
  technologies: string;
  sortOrder: string;
  published: boolean;
};

const emptyForm: FormValues = {
  type: "project",
  title: "",
  summary: "",
  date: "",
  organization: "",
  link: "",
  technologies: "",
  sortOrder: "0",
  published: false,
};

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return "Something went wrong. Please try again.";
}

function toInput(item: PortfolioItem): FormValues {
  return {
    type: item.type,
    title: item.title,
    summary: item.summary,
    date: item.date ?? "",
    organization: item.organization ?? "",
    link: item.link ?? "",
    technologies: item.technologies?.join(", ") ?? "",
    sortOrder: String(item.sortOrder),
    published: item.published,
  };
}

function AdminApp() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [items, setItems] = useState<PortfolioItem[]>([]);
  const [itemsLoading, setItemsLoading] = useState(false);
  const [itemsError, setItemsError] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [form, setForm] = useState<FormValues>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    document.title = "Private dashboard — Kritika Shrestha";
    let robots = document.querySelector<HTMLMetaElement>(
      'meta[name="robots"]',
    );
    if (!robots) {
      robots = document.createElement("meta");
      robots.name = "robots";
      document.head.append(robots);
    }
    robots.content = "noindex, nofollow";

    return () => {
      robots?.remove();
      document.title =
        "Kritika Shrestha — IT Student & Aspiring Professional";
    };
  }, []);

  useEffect(() => {
    if (!auth) {
      setAuthReady(true);
      return;
    }

    return onAuthStateChanged(
      auth,
      (currentUser) => {
        setUser(currentUser);
        setAuthReady(true);
        setAuthError(null);
      },
      (error) => {
        setAuthError(error.message);
        setAuthReady(true);
      },
    );
  }, []);

  useEffect(() => {
    if (!user) {
      setItems([]);
      setItemsLoading(false);
      return;
    }

    setItemsLoading(true);
    setItemsError(null);

    try {
      return subscribeToAdminPortfolioItems(
        (currentItems) => {
          setItems(currentItems);
          setItemsLoading(false);
          setItemsError(null);
        },
        (error) => {
          setItemsError(error.message);
          setItemsLoading(false);
        },
      );
    } catch (error) {
      setItemsError(getErrorMessage(error));
      setItemsLoading(false);
      return;
    }
  }, [user]);

  async function handleSignIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAuthError(null);

    if (!auth) {
      setAuthError("Firebase is not configured for this website.");
      return;
    }

    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      setPassword("");
    } catch (error) {
      setAuthError(
        error instanceof Error
          ? error.message
          : "Sign-in failed. Check your email and password.",
      );
    }
  }

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
    setActionError(null);
    setMessage(null);
  }

  function validateForm(): PortfolioItemInput | null {
    const title = form.title.trim();
    const summary = form.summary.trim();
    const sortOrder = Number(form.sortOrder);
    const link = form.link.trim();

    if (!title) {
      setActionError("Please enter a title.");
      return null;
    }
    if (!summary) {
      setActionError("Please enter a short description.");
      return null;
    }
    if (!Number.isInteger(sortOrder) || sortOrder < 0) {
      setActionError("Display order must be a whole number greater than or equal to zero.");
      return null;
    }
    if (link) {
      try {
        if (new URL(link).protocol !== "https:") {
          setActionError("Links must start with https://.");
          return null;
        }
      } catch {
        setActionError("Enter a valid HTTPS link or leave the field empty.");
        return null;
      }
    }

    return {
      type: form.type,
      title,
      summary,
      published: form.published,
      sortOrder,
      ...(form.date.trim() ? { date: form.date.trim() } : {}),
      ...(form.organization.trim()
        ? { organization: form.organization.trim() }
        : {}),
      ...(link ? { link } : {}),
      ...(form.technologies.trim()
        ? {
            technologies: [
              ...new Set(
                form.technologies
                  .split(",")
                  .map((technology) => technology.trim())
                  .filter(Boolean),
              ),
            ],
          }
        : {}),
    };
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setActionError(null);
    setMessage(null);

    const input = validateForm();
    if (!input) return;

    setSaving(true);
    try {
      if (editingId) {
        await updatePortfolioItem(editingId, input);
        setMessage("Entry updated.");
      } else {
        await createPortfolioItem(input);
        setMessage("Entry added.");
      }
      setForm(emptyForm);
      setEditingId(null);
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  function beginEdit(item: PortfolioItem) {
    setEditingId(item.id);
    setForm(toInput(item));
    setActionError(null);
    setMessage(null);
    document.getElementById("entry-form-title")?.focus();
  }

  async function handleDelete(item: PortfolioItem) {
    if (!window.confirm(`Delete "${item.title}"? This cannot be undone.`)) {
      return;
    }

    setDeletingId(item.id);
    setActionError(null);
    setMessage(null);
    try {
      await deletePortfolioItem(item.id);
      if (editingId === item.id) resetForm();
      setMessage("Entry deleted.");
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setDeletingId(null);
    }
  }

  async function handleSignOut() {
    if (!auth) return;
    setAuthError(null);
    try {
      await signOut(auth);
      resetForm();
    } catch (error) {
      setAuthError(getErrorMessage(error));
    }
  }

  return (
    <div className="admin-shell">
      <a className="skip-link" href="#admin-main">
        Skip to dashboard
      </a>
      <header className="admin-topbar">
        <a className="wordmark" href="/">
          <span className="wordmark-mark" aria-hidden="true">
            K
          </span>
          <span>Kritika Shrestha</span>
        </a>
        <a className="admin-public-link" href="/">
          View public portfolio <span aria-hidden="true">↗</span>
        </a>
      </header>

      <main className="admin-main section-wrap" id="admin-main">
        <div className="admin-heading">
          <p className="eyebrow">Private area · Admin</p>
          <h1>
            Your work,
            <br />
            <span>your story.</span>
          </h1>
          <p>
            Manage the text and details that appear on your public portfolio.
            Entries stay private until you publish them.
          </p>
        </div>

        {!firebaseConfigured ? (
          <section className="admin-panel">
            <h2>Firebase setup needed</h2>
            <p>
              Add your Firebase web app settings to the local{" "}
              <code>.env.local</code> file, then restart the development
              server.
            </p>
          </section>
        ) : !authReady ? (
          <p className="portfolio-message" role="status">
            Checking your sign-in…
          </p>
        ) : !user ? (
          <section className="admin-panel admin-login">
            <p className="card-kicker">Administrator sign-in</p>
            <h2>Welcome back</h2>
            <p className="admin-help">
              Sign in with the email and password you created in Firebase.
              Public visitors cannot create accounts here.
            </p>
            <form className="admin-form" onSubmit={handleSignIn}>
              <label>
                Email
                <input
                  autoComplete="username"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </label>
              <label>
                Password
                <input
                  autoComplete="current-password"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
              </label>
              {authError && (
                <p className="admin-alert" role="alert">
                  Sign-in failed: {authError}
                </p>
              )}
              <button className="button button-primary admin-submit" type="submit">
                Sign in <span aria-hidden="true">→</span>
              </button>
            </form>
          </section>
        ) : (
          <>
            <section className="admin-toolbar">
              <div>
                <p className="card-kicker">Signed in as</p>
                <p className="admin-email">{user.email ?? "Administrator"}</p>
              </div>
              <button
                className="button button-secondary"
                onClick={handleSignOut}
                type="button"
              >
                Sign out
              </button>
            </section>

            <div className="admin-layout">
              <section className="admin-panel">
                <p className="card-kicker">
                  {editingId ? "Update an entry" : "Add something new"}
                </p>
                <h2
                  id="entry-form-title"
                  tabIndex={-1}
                  className="admin-panel-title"
                >
                  {editingId ? "Edit entry" : "New portfolio entry"}
                </h2>
                <p className="admin-help">
                  Save as a draft while you’re writing, or publish it to show
                  it on your public page. File uploads are not enabled.
                </p>

                <form className="admin-form" onSubmit={handleSave}>
                  <label>
                    Entry type
                    <select
                      value={form.type}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          type: event.target.value as PortfolioItemType,
                        }))
                      }
                    >
                      {portfolioItemTypes.map((type) => (
                        <option key={type} value={type}>
                          {type
                            .replaceAll("-", " ")
                            .replace(/^\w/, (letter) => letter.toUpperCase())}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Title
                    <input
                      maxLength={160}
                      value={form.title}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          title: event.target.value,
                        }))
                      }
                      required
                    />
                  </label>
                  <label>
                    Description
                    <textarea
                      maxLength={5000}
                      rows={4}
                      value={form.summary}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          summary: event.target.value,
                        }))
                      }
                      required
                    />
                  </label>
                  <div className="admin-form-row">
                    <label>
                      Date or year <span className="optional-label">Optional</span>
                      <input
                        maxLength={80}
                        value={form.date}
                        onChange={(event) =>
                          setForm((current) => ({
                            ...current,
                            date: event.target.value,
                          }))
                        }
                      />
                    </label>
                    <label>
                      Organization <span className="optional-label">Optional</span>
                      <input
                        maxLength={160}
                        value={form.organization}
                        onChange={(event) =>
                          setForm((current) => ({
                            ...current,
                            organization: event.target.value,
                          }))
                        }
                      />
                    </label>
                  </div>
                  <label>
                    Link <span className="optional-label">Optional · HTTPS only</span>
                    <input
                      autoComplete="url"
                      inputMode="url"
                      placeholder="https://"
                      value={form.link}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          link: event.target.value,
                        }))
                      }
                    />
                  </label>
                  <label>
                    Technologies <span className="optional-label">Optional · comma separated</span>
                    <input
                      placeholder="Flutter, Firebase"
                      value={form.technologies}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          technologies: event.target.value,
                        }))
                      }
                    />
                  </label>
                  <label>
                    Display order
                    <input
                      inputMode="numeric"
                      min="0"
                      step="1"
                      type="number"
                      value={form.sortOrder}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          sortOrder: event.target.value,
                        }))
                      }
                    />
                  </label>
                  <label className="admin-publish-toggle">
                    <input
                      checked={form.published}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          published: event.target.checked,
                        }))
                      }
                      type="checkbox"
                    />
                    <span>
                      <strong>Publish this entry</strong>
                      <small>
                        Published entries appear on the public portfolio.
                      </small>
                    </span>
                  </label>

                  {(actionError || itemsError) && (
                    <p className="admin-alert" role="alert">
                      {actionError ?? `Could not load entries: ${itemsError}`}
                    </p>
                  )}
                  {message && (
                    <p className="admin-success" role="status">
                      {message}
                    </p>
                  )}
                  <div className="admin-form-actions">
                    <button
                      className="button button-primary admin-submit"
                      disabled={saving}
                      type="submit"
                    >
                      {saving
                        ? "Saving…"
                        : editingId
                          ? "Save changes"
                          : "Add entry"}
                    </button>
                    {editingId && (
                      <button
                        className="button button-secondary"
                        onClick={resetForm}
                        type="button"
                      >
                        Cancel edit
                      </button>
                    )}
                  </div>
                </form>
              </section>

              <section className="admin-entry-list" aria-labelledby="entries-title">
                <div className="admin-list-heading">
                  <div>
                    <p className="card-kicker">Your content</p>
                    <h2 id="entries-title">Portfolio entries</h2>
                  </div>
                  <span className="entry-count">{items.length}</span>
                </div>
                {itemsLoading ? (
                  <p className="portfolio-message" role="status">
                    Loading entries…
                  </p>
                ) : itemsError ? (
                  <p className="portfolio-message portfolio-error" role="alert">
                    Entries could not be loaded: {itemsError}
                  </p>
                ) : items.length === 0 ? (
                  <p className="portfolio-message">
                    No entries yet. Add a project, certificate, skill, or
                    another part of your story.
                  </p>
                ) : (
                  <div className="admin-entry-cards">
                    {items.map((item) => (
                      <article className="admin-entry-card" key={item.id}>
                        <div className="admin-entry-heading">
                          <span className="admin-entry-type">{item.type}</span>
                          <span
                            className={`entry-status${item.published ? " is-published" : ""}`}
                          >
                            {item.published ? "Published" : "Draft"}
                          </span>
                        </div>
                        <h3>{item.title}</h3>
                        <p>{item.summary}</p>
                        {(item.organization || item.date) && (
                          <span className="admin-entry-meta">
                            {[item.organization, item.date]
                              .filter(Boolean)
                              .join(" · ")}
                          </span>
                        )}
                        <div className="admin-entry-actions">
                          <button
                            className="text-button"
                            onClick={() => beginEdit(item)}
                            type="button"
                          >
                            Edit
                          </button>
                          <button
                            className="text-button text-button-danger"
                            disabled={deletingId === item.id}
                            onClick={() => void handleDelete(item)}
                            type="button"
                          >
                            {deletingId === item.id ? "Deleting…" : "Delete"}
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </>
        )}
      </main>
      <footer className="admin-footer section-wrap">
        <a href="/">← Back to public portfolio</a>
        <span>Private dashboard · Kritika Shrestha</span>
      </footer>
    </div>
  );
}

export default AdminApp;
