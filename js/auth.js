/* ==========================================================================
   LearnSphere — Session Authentication & Reload Guard (Pure Vanilla JS)
   - Enforces login before accessing any protected page.
   - Detects browser page refresh (F5 / Ctrl+R / Reload) and clears the active
     session so credentials never remain logged in across a page refresh.
   - Uses sessionStorage + window.name for active session (non-persistent
     across tabs/reloads) and localStorage only for registered user accounts.
   ========================================================================== */

(function () {
  "use strict";

  const AUTH_SESSION_KEY = "learnsphere_auth_session";
  const WINDOW_NAME_PREFIX = "LEARNSPHERE_SESSION:";
  const USERS_KEY = "learnsphere_registered_users";

  const DEFAULT_USERS = [
    {
      name: "Demo Student",
      email: "student@learnsphere.edu",
      password: "Learn@123",
      track: "Web Development"
    }
  ];

  function isPageReload() {
    if (window.performance && typeof performance.getEntriesByType === "function") {
      const entries = performance.getEntriesByType("navigation");
      if (entries && entries.length > 0 && entries[0].type === "reload") {
        return true;
      }
    }
    if (window.performance && performance.navigation) {
      if (performance.navigation.type === 1) {
        return true;
      }
    }
    return false;
  }

  function clearSession() {
    try {
      sessionStorage.removeItem(AUTH_SESSION_KEY);
    } catch (err) {
      // Ignore storage errors
    }
    if (typeof window.name === "string" && window.name.indexOf(WINDOW_NAME_PREFIX) === 0) {
      window.name = "";
    }
  }

  function saveSession(userObj) {
    const payload = JSON.stringify({
      name: userObj.name,
      email: userObj.email,
      track: userObj.track || "Web Development",
      loggedInAt: new Date().toLocaleTimeString()
    });

    try {
      sessionStorage.setItem(AUTH_SESSION_KEY, payload);
    } catch (err) {
      // Fallback to window.name below
    }
    window.name = WINDOW_NAME_PREFIX + payload;
  }

  function getSession() {
    try {
      const raw = sessionStorage.getItem(AUTH_SESSION_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.email) return parsed;
      }
    } catch (err) {
      // Ignore parse errors
    }

    if (typeof window.name === "string" && window.name.indexOf(WINDOW_NAME_PREFIX) === 0) {
      try {
        const parsedName = JSON.parse(window.name.slice(WINDOW_NAME_PREFIX.length));
        if (parsedName && parsedName.email) return parsedName;
      } catch (err) {
        return null;
      }
    }

    return null;
  }

  function getRegisteredUsers() {
    try {
      const raw = localStorage.getItem(USERS_KEY);
      if (!raw) {
        localStorage.setItem(USERS_KEY, JSON.stringify(DEFAULT_USERS));
        return DEFAULT_USERS.slice();
      }
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_USERS.slice();
    } catch (err) {
      return DEFAULT_USERS.slice();
    }
  }

  function registerUser(userData) {
    const users = getRegisteredUsers();
    const normalizedEmail = userData.email.trim().toLowerCase();

    const exists = users.some(function (u) {
      return u.email.toLowerCase() === normalizedEmail;
    });

    if (exists) {
      return { ok: false, message: "An account with this email already exists." };
    }

    const newUser = {
      name: userData.name.trim(),
      email: normalizedEmail,
      password: userData.password,
      track: userData.track || "Web Development"
    };

    users.push(newUser);
    try {
      localStorage.setItem(USERS_KEY, JSON.stringify(users));
    } catch (err) {
      return { ok: false, message: "Could not save registration locally." };
    }

    return { ok: true, user: newUser };
  }

  function loginUser(email, password) {
    const users = getRegisteredUsers();
    const normalizedEmail = email.trim().toLowerCase();

    const matched = users.find(function (u) {
      return u.email.toLowerCase() === normalizedEmail && u.password === password;
    });

    if (!matched) {
      return { ok: false, message: "Invalid email or password. Please try again." };
    }

    saveSession(matched);
    return { ok: true, user: matched };
  }

  function logoutUser(reason) {
    clearSession();
    const query = reason ? "?reason=" + encodeURIComponent(reason) : "";
    window.location.replace("login.html" + query);
  }

  // Run immediate route protection if script tag has data-protected="true"
  const currentScript = document.currentScript;
  const isProtected = currentScript && currentScript.getAttribute("data-protected") === "true";

  if (isProtected) {
    if (isPageReload()) {
      clearSession();
      window.location.replace("login.html?reason=refresh");
    } else if (!getSession()) {
      window.location.replace("login.html?reason=auth_required");
    }

    // Also guard against browser Back/Forward cache restoring a logged-out page
    window.addEventListener("pageshow", function (event) {
      if (event.persisted || isPageReload() || !getSession()) {
        clearSession();
        window.location.replace("login.html?reason=refresh");
      }
    });
  } else {
    // On login.html itself, clear active session on load/refresh so credentials never stay logged in
    clearSession();
  }

  window.LearnSphereAuth = {
    isPageReload: isPageReload,
    clearSession: clearSession,
    getSession: getSession,
    registerUser: registerUser,
    loginUser: loginUser,
    logoutUser: logoutUser,
    demoAccount: DEFAULT_USERS[0]
  };
})();
