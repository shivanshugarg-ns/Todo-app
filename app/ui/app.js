const TOKEN_KEY = "todo_jwt";

function getToken() {
  try {
    return window.localStorage.getItem(TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

function setToken(token) {
  try {
    window.localStorage.setItem(TOKEN_KEY, token);
  } catch {
    // ignore
  }
}

function clearToken() {
  try {
    window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore
  }
}

function ensureLoggedIn() {
  if (getToken()) return true;
  toast("Login required", "Please login first", "bad");
  return false;
}

function setTodoControlsEnabled(enabled) {
  const title = document.getElementById("title");
  const description = document.getElementById("description");
  const completed = document.getElementById("completed");
  const addBtn = document.querySelector("#create-form button[type='submit']");
  const clearCompletedBtn = document.getElementById("clear-completed");

  if (title) title.disabled = !enabled;
  if (description) description.disabled = !enabled;
  if (completed) completed.disabled = !enabled;
  if (addBtn) addBtn.disabled = !enabled;
  if (clearCompletedBtn) clearCompletedBtn.disabled = !enabled;
}

function setViewAuthed(authed) {
  const authView = document.getElementById("auth-view");
  const appView = document.getElementById("app-view");

  if (authView) authView.hidden = Boolean(authed);
  if (appView) appView.hidden = !Boolean(authed);
}

function setAuthPage(page) {
  const signin = document.getElementById("auth-signin");
  const register = document.getElementById("auth-register");
  const tabSignin = document.getElementById("auth-tab-signin");
  const tabRegister = document.getElementById("auth-tab-register");

  const isSignin = page !== "register";
  if (signin) signin.hidden = !isSignin;
  if (register) register.hidden = isSignin;

  if (tabSignin) tabSignin.classList.toggle("active", isSignin);
  if (tabRegister) tabRegister.classList.toggle("active", !isSignin);
}

async function apiFetch(path, options = {}) {
  const hasExternalSignal = Boolean(options.signal);
  const controller = hasExternalSignal ? null : new AbortController();
  const timeoutMs = 15000;
  const timer = hasExternalSignal
    ? null
    : setTimeout(() => {
        controller.abort();
      }, timeoutMs);

  try {
    const token = getToken();
    const baseHeaders = {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    };
    if (token && !baseHeaders.Authorization) {
      baseHeaders.Authorization = `Bearer ${token}`;
    }

    const res = await fetch(path, {
      headers: {
        ...baseHeaders,
      },
      ...options,
      signal: options.signal || controller.signal,
    });

    const contentType = res.headers.get("content-type") || "";
    const isJson = contentType.includes("application/json");
    const data = isJson ? await res.json().catch(() => null) : await res.text();

    if (!res.ok) {
      const detail = data && data.detail ? data.detail : JSON.stringify(data);
      throw new Error(detail || `Request failed: ${res.status}`);
    }

    return data;
  } catch (e) {
    if (e && e.name === "AbortError") {
      throw new Error("Request timed out. Is the API server running?");
    }
    throw e;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

const state = {
  filter: "all", // all | pending | done
  sort: "updated_desc",
  query: "",
};

let todosCache = [];
let isLoading = false;

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") node.className = v;
    else if (k === "value") node.value = v;
    else if (k === "checked") node.checked = Boolean(v);
    else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v);
  }
  for (const c of children) {
    if (c === null || c === undefined || c === false) continue;
    node.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
  }
  return node;
}

function formatTime(ts) {
  try {
    return new Date(ts * 1000).toLocaleString();
  } catch {
    return String(ts);
  }
}

function setLoading(next) {
  isLoading = Boolean(next);
  const loadingEl = document.getElementById("loading");
  if (loadingEl) loadingEl.hidden = !isLoading;
}

function setEmptyVisible(isEmpty) {
  const emptyEl = document.getElementById("empty");
  if (emptyEl) emptyEl.hidden = !isEmpty;
}

function toast(title, message, variant = "good") {
  const root = document.getElementById("toasts");
  if (!root) return;

  const node = el("div", { class: `toast ${variant}` }, [
    el("div", {}, [
      el("div", { class: "t-title" }, [title]),
      el("div", { class: "t-msg" }, [message]),
    ]),
  ]);

  root.appendChild(node);
  setTimeout(() => {
    node.remove();
  }, 2500);
}

function setActiveFilterChip(filter) {
  const chips = document.querySelectorAll(".chip");
  chips.forEach((c) => c.classList.remove("active"));
  const next = document.querySelector(`.chip[data-filter='${filter}']`);
  if (next) next.classList.add("active");
}

function updateStats(todos) {
  const total = todos.length;
  const done = todos.filter((t) => t.completed).length;
  const pending = total - done;

  const tEl = document.getElementById("stat-total");
  const pEl = document.getElementById("stat-pending");
  const dEl = document.getElementById("stat-done");
  if (tEl) tEl.textContent = String(total);
  if (pEl) pEl.textContent = String(pending);
  if (dEl) dEl.textContent = String(done);
}

function applyQueryFilterSort(todos) {
  const q = (state.query || "").trim().toLowerCase();

  let filtered = todos;
  if (state.filter === "pending") filtered = filtered.filter((t) => !t.completed);
  if (state.filter === "done") filtered = filtered.filter((t) => t.completed);

  if (q) {
    filtered = filtered.filter((t) => {
      const title = (t.title || "").toLowerCase();
      const desc = (t.description || "").toLowerCase();
      return title.includes(q) || desc.includes(q);
    });
  }

  const sortKey = state.sort;
  const copy = [...filtered];
  copy.sort((a, b) => {
    if (sortKey === "updated_desc") return (b.updated_at || 0) - (a.updated_at || 0);
    if (sortKey === "updated_asc") return (a.updated_at || 0) - (b.updated_at || 0);
    if (sortKey === "created_desc") return (b.created_at || 0) - (a.created_at || 0);
    if (sortKey === "created_asc") return (a.created_at || 0) - (b.created_at || 0);
    if (sortKey === "title_asc") return String(a.title || "").localeCompare(String(b.title || ""));
    return 0;
  });

  return copy;
}

function openEditDialog(todo) {
  const dialog = document.getElementById("edit-dialog");
  const idEl = document.getElementById("edit-id");
  const titleEl = document.getElementById("edit-title");
  const descEl = document.getElementById("edit-description");
  const compEl = document.getElementById("edit-completed");
  const errEl = document.getElementById("edit-error");

  if (!dialog || !idEl || !titleEl || !descEl || !compEl || !errEl) return;

  errEl.textContent = "";
  idEl.value = todo.id;
  titleEl.value = todo.title || "";
  descEl.value = todo.description || "";
  compEl.checked = Boolean(todo.completed);

  if (typeof dialog.showModal === "function") dialog.showModal();
  else dialog.setAttribute("open", "true");
}

function closeEditDialog() {
  const dialog = document.getElementById("edit-dialog");
  if (!dialog) return;
  if (typeof dialog.close === "function") dialog.close();
  else dialog.removeAttribute("open");
}

function renderTodos() {
  const container = document.getElementById("todos");
  if (!container) return;
  container.innerHTML = "";

  updateStats(todosCache);

  const view = applyQueryFilterSort(todosCache);
  setEmptyVisible(view.length === 0 && !isLoading);

  for (const t of view) {
    const badge = el(
      "span",
      { class: `badge ${t.completed ? "done" : ""}` },
      [t.completed ? "Completed" : "Pending"]
    );

    const editBtn = el(
      "button",
      {
        class: "secondary",
        onclick: async () => {
          openEditDialog(t);
        },
      },
      ["Edit"]
    );

    const toggleBtn = el(
      "button",
      {
        class: "ghost",
        onclick: async () => {
          if (!ensureLoggedIn()) return;
          try {
            await apiFetch(`/todos/${t.id}`, {
              method: "PUT",
              body: JSON.stringify({ completed: !t.completed }),
            });
            toast("Updated", t.completed ? "Marked as pending" : "Marked as completed", "good");
            await refreshTodos(false);
          } catch (e) {
            toast("Error", e.message, "bad");
          }
        },
      },
      [t.completed ? "Mark Pending" : "Mark Done"]
    );

    const deleteBtn = el(
      "button",
      {
        class: "danger",
        onclick: async () => {
          if (!ensureLoggedIn()) return;
          const ok = window.confirm("Delete this todo?");
          if (!ok) return;
          try {
            await apiFetch(`/todos/${t.id}`, { method: "DELETE" });
            toast("Deleted", "Todo removed", "good");
            await refreshTodos(false);
          } catch (e) {
            toast("Error", e.message, "bad");
          }
        },
      },
      ["Delete"]
    );

    const item = el("div", { class: `todo ${t.completed ? "done" : ""}` }, [
      el("div", { class: "top" }, [
        el("div", {}, [
          el("div", { class: "title" }, [t.title || "(untitled)"]),
          t.description
            ? el("div", { class: "desc" }, [t.description])
            : el("div", { class: "desc" }, ["(no description)"]),
          el("div", { class: "meta" }, [
            `ID: ${t.id}`,
            " · ",
            `Created: ${formatTime(t.created_at)}`,
            " · ",
            `Updated: ${formatTime(t.updated_at)}`,
          ]),
        ]),
        badge,
      ]),
      el("div", { class: "btns" }, [editBtn, toggleBtn, deleteBtn]),
    ]);

    container.appendChild(item);
  }
}

async function refreshTodos(showToast = true) {
  setLoading(true);
  try {
    if (!getToken()) {
      todosCache = [];
      renderTodos();
      if (showToast) toast("Login required", "Please login to view your todos", "bad");
      return;
    }
    const todos = await apiFetch("/todos/");
    todosCache = Array.isArray(todos) ? todos : [];
    renderTodos();
    if (showToast) toast("Synced", "Todos refreshed", "good");
  } catch (e) {
    todosCache = [];
    renderTodos();
    toast("Error", e.message, "bad");
  } finally {
    setLoading(false);
    renderTodos();
  }
}

function setAuthStatus(text, loggedIn) {
  const statusEl = document.getElementById("auth-status");
  const logoutBtn = document.getElementById("logout");
  if (statusEl) statusEl.textContent = text;
  if (logoutBtn) logoutBtn.hidden = !loggedIn;
  setTodoControlsEnabled(Boolean(loggedIn));
  setViewAuthed(Boolean(loggedIn));
}

async function refreshMe() {
  if (!getToken()) {
    setAuthStatus("Not logged in", false);
    return;
  }

  try {
    const me = await apiFetch("/auth/me");
    setAuthStatus(`Logged in as ${me.username}${me.is_admin ? " (admin)" : ""}`, true);
  } catch (e) {
    clearToken();
    setAuthStatus("Not logged in", false);
    todosCache = [];
    renderTodos();
  }
}

function wireAuth() {
  const loginForm = document.getElementById("login-form");
  const loginUser = document.getElementById("login-username");
  const loginPass = document.getElementById("login-password");
  const loginErr = document.getElementById("login-error");

  const logoutBtn = document.getElementById("logout");

  const registerForm = document.getElementById("register-form");
  const regUser = document.getElementById("reg-username");
  const regEmail = document.getElementById("reg-email");
  const regPass = document.getElementById("reg-password");
  const regErr = document.getElementById("register-error");

  const verifyBlock = document.getElementById("verify-block");
  const verifyToken = document.getElementById("verify-token");
  const verifyBtn = document.getElementById("verify-btn");

  const tabSignin = document.getElementById("auth-tab-signin");
  const tabRegister = document.getElementById("auth-tab-register");
  const linkRegister = document.getElementById("auth-link-register");
  const linkSignin = document.getElementById("auth-link-signin");

  if (tabSignin) tabSignin.addEventListener("click", () => setAuthPage("signin"));
  if (tabRegister) tabRegister.addEventListener("click", () => setAuthPage("register"));
  if (linkRegister) linkRegister.addEventListener("click", () => setAuthPage("register"));
  if (linkSignin) linkSignin.addEventListener("click", () => setAuthPage("signin"));

  if (logoutBtn) {
    logoutBtn.addEventListener("click", async () => {
      clearToken();
      setAuthStatus("Not logged in", false);
      setAuthPage("signin");
      todosCache = [];
      renderTodos();
      toast("Logged out", "Session cleared", "good");
    });
  }

  if (loginForm) {
    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (loginErr) loginErr.textContent = "";

      try {
        const data = await apiFetch("/auth/login", {
          method: "POST",
          body: JSON.stringify({
            username_or_email: (loginUser?.value || "").trim(),
            password: loginPass?.value || "",
          }),
        });

        setToken(data.access_token);
        await refreshMe();
        toast("Welcome", "Logged in", "good");
        await refreshTodos(false);
      } catch (err) {
        if (loginErr) loginErr.textContent = err.message;
        toast("Login failed", err.message, "bad");
      }
    });
  }

  if (registerForm) {
    registerForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (regErr) regErr.textContent = "";

      try {
        const data = await apiFetch("/auth/register", {
          method: "POST",
          body: JSON.stringify({
            username: (regUser?.value || "").trim(),
            email: (regEmail?.value || "").trim(),
            password: regPass?.value || "",
          }),
        });

        if (verifyToken) verifyToken.value = data.verification_token;
        toast("Registered", "Copy the token below and click Verify Email (mock verification — no real email is sent)", "good");
      } catch (err) {
        if (regErr) regErr.textContent = err.message;
        toast("Register failed", err.message, "bad");
      }
    });
  }

  if (verifyBtn) {
    verifyBtn.addEventListener("click", async () => {
      const token = (verifyToken?.value || "").trim();
      if (!token) {
        toast("Missing", "Paste a verification token", "bad");
        return;
      }

      try {
        await apiFetch(`/auth/verify?token=${encodeURIComponent(token)}`);
        toast("Verified", "Email verified. You can login now.", "good");
        setAuthPage("signin");
        if (loginUser) loginUser.focus();
      } catch (err) {
        toast("Verify failed", err.message, "bad");
      }
    });
  }
}

function wireForm() {
  const form = document.getElementById("create-form");
  const title = document.getElementById("title");
  const description = document.getElementById("description");
  const completed = document.getElementById("completed");
  const err = document.getElementById("form-error");
  const clearBtn = document.getElementById("clear-form");
  const clearCompletedBtn = document.getElementById("clear-completed");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    err.textContent = "";

    if (!ensureLoggedIn()) return;

    try {
      await apiFetch("/todos/", {
        method: "POST",
        body: JSON.stringify({
          title: title.value.trim(),
          description: description.value.trim() || null,
          completed: completed.checked,
        }),
      });

      title.value = "";
      description.value = "";
      completed.checked = false;

      toast("Created", "Todo added", "good");
      await refreshTodos(false);
    } catch (e) {
      err.textContent = e.message;
      toast("Validation", e.message, "bad");
    }
  });

  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      err.textContent = "";
      title.value = "";
      description.value = "";
      completed.checked = false;
    });
  }

  if (clearCompletedBtn) {
    clearCompletedBtn.addEventListener("click", async () => {
      if (!ensureLoggedIn()) return;
      const completedTodos = todosCache.filter((t) => t.completed);
      if (completedTodos.length === 0) {
        toast("Nothing to clear", "No completed todos", "good");
        return;
      }

      const ok = window.confirm(`Delete ${completedTodos.length} completed todo(s)?`);
      if (!ok) return;

      try {
        for (const t of completedTodos) {
          await apiFetch(`/todos/${t.id}`, { method: "DELETE" });
        }
        toast("Cleared", `Deleted ${completedTodos.length} completed todo(s)`, "good");
        await refreshTodos(false);
      } catch (e) {
        toast("Error", e.message, "bad");
      }
    });
  }

  document.getElementById("refresh").addEventListener("click", async () => {
    err.textContent = "";
    if (!getToken()) {
      toast("Login required", "Please login to refresh your todos", "bad");
      return;
    }
    await refreshTodos(true);
  });
}

function wireControls() {
  const search = document.getElementById("search");
  const sort = document.getElementById("sort");
  const chips = document.querySelectorAll(".chip");

  if (search) {
    search.addEventListener("input", () => {
      state.query = search.value;
      renderTodos();
    });
  }

  if (sort) {
    sort.addEventListener("change", () => {
      state.sort = sort.value;
      renderTodos();
    });
  }

  chips.forEach((btn) => {
    btn.addEventListener("click", () => {
      const filter = btn.getAttribute("data-filter") || "all";
      state.filter = filter;
      setActiveFilterChip(filter);
      renderTodos();
    });
  });
}

function wireEditDialog() {
  const dialog = document.getElementById("edit-dialog");
  const form = document.getElementById("edit-form");
  const closeBtn = document.getElementById("edit-close");
  const cancelBtn = document.getElementById("edit-cancel");

  const idEl = document.getElementById("edit-id");
  const titleEl = document.getElementById("edit-title");
  const descEl = document.getElementById("edit-description");
  const compEl = document.getElementById("edit-completed");
  const errEl = document.getElementById("edit-error");

  if (!dialog || !form || !idEl || !titleEl || !descEl || !compEl || !errEl) return;

  if (closeBtn) closeBtn.addEventListener("click", closeEditDialog);
  if (cancelBtn) cancelBtn.addEventListener("click", closeEditDialog);

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    errEl.textContent = "";

    if (!ensureLoggedIn()) return;

    try {
      await apiFetch(`/todos/${idEl.value}`, {
        method: "PUT",
        body: JSON.stringify({
          title: titleEl.value.trim(),
          description: descEl.value.trim() || null,
          completed: compEl.checked,
        }),
      });

      toast("Saved", "Todo updated", "good");
      closeEditDialog();
      await refreshTodos(false);
    } catch (e) {
      errEl.textContent = e.message;
      toast("Validation", e.message, "bad");
    }
  });
}

(async function init() {
  wireAuth();
  wireForm();
  wireControls();
  wireEditDialog();
  setActiveFilterChip(state.filter);
  setAuthPage("signin");
  await refreshMe();
  if (getToken()) {
    await refreshTodos(false);
  } else {
    setLoading(false);
    renderTodos();
  }
})();
