// Local demo accounts, student profiles, passes, and booking history stored safely in the browser.
const storage = {
  accounts: "cef_accounts_v2",
  session: "cef_session_v2",
  bookings: "cef_bookings_v2",
  history: "cef_history_v2"
};

function readJson(key, fallback) {
  if (typeof localStorage === "undefined") {
    return fallback;
  }
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch (_) {
    return fallback;
  }
}

function writeJson(key, value) {
  if (typeof localStorage === "undefined") {
    return;
  }
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (_) {
    // Ignore storage quota or private-mode errors safely.
  }
}

const rawAccounts = readJson(storage.accounts, []);
const currentAccounts = Array.isArray(rawAccounts) ? rawAccounts : [];
const bookings = readJson(storage.bookings, {});
const history = readJson(storage.history, {});
const savedSession = readJson(storage.session, null);
const matchedAccount = savedSession
  ? currentAccounts.find(
      (account) =>
        account &&
        account.email === savedSession.email &&
        typeof account.password === "string" &&
        account.password.length >= 4
    )
  : null;
if (savedSession && !matchedAccount && typeof localStorage !== "undefined") {
  try {
    localStorage.removeItem(storage.session);
  } catch (_) {
    // Ignore storage errors safely.
  }
}
const accountSession = matchedAccount
  ? {
      name: matchedAccount.name,
      email: matchedAccount.email,
      studentId: matchedAccount.studentId || "",
      department: matchedAccount.department || "",
      createdAt: matchedAccount.createdAt || ""
    }
  : null;

function countAllBookingsForEvent(eventId) {
  return Object.values(bookings).reduce((total, list) => {
    return total + (Array.isArray(list) && list.includes(eventId) ? 1 : 0);
  }, 0);
}

// Application state kept separate from the original starter data array.
const state = {
  searchQuery: "",
  selectedCategory: "All",
  lastToggledId: null,
  currentUser: accountSession,
  authMode: "login",
  walletTab: "profile",
  focusedPassEventId: null,
  events: events.map((event) => {
    const bookedByCurrentUser = Boolean(
      accountSession && Array.isArray(bookings[accountSession.email]) && bookings[accountSession.email].includes(event.id)
    );
    const totalBooked = countAllBookingsForEvent(event.id);
    return {
      ...event,
      seatsLeft: Math.max(0, event.seatsLeft - totalBooked),
      isRsvped: bookedByCurrentUser
    };
  })
};

const authScreenEl = document.getElementById("auth-screen");
const appPageEl = document.getElementById("app-page");
const authTabButtons = document.querySelectorAll(".auth-tab");
const authHeadingEl = document.getElementById("auth-heading");
const authSubheadingEl = document.getElementById("auth-subheading");
const signupFieldsEl = document.getElementById("signup-fields");
const authFormEl = document.getElementById("auth-form");
const authNameEl = document.getElementById("auth-name");
const authStudentIdEl = document.getElementById("auth-student-id");
const authDeptEl = document.getElementById("auth-dept");
const authEmailEl = document.getElementById("auth-email");
const authPasswordEl = document.getElementById("auth-password");
const authErrorEl = document.getElementById("auth-error");
const authSubmitBtnEl = document.getElementById("auth-submit-btn");

const eventListEl = document.getElementById("event-list");
const emptyStateEl = document.getElementById("empty-state");
const searchInputEl = document.getElementById("search-input");
const filterButtons = document.querySelectorAll(".filter-btn");
const filterGroupEl = typeof document.querySelector === "function"
  ? document.querySelector(".filter-group")
  : null;
const filterIndicatorEl = typeof document.querySelector === "function"
  ? document.querySelector(".filter-indicator")
  : null;
const liveStatusTextEl = document.getElementById("live-status-text");
const resultsCountEl = document.getElementById("results-count");
const metricTotalEl = document.getElementById("metric-total");
const metricCategoriesEl = document.getElementById("metric-categories");
const metricWindowEl = document.getElementById("metric-window");
const authBtnEl = document.getElementById("auth-btn");
const myPassesBtnEl = document.getElementById("my-passes-btn");
const passesModalEl = document.getElementById("passes-modal");
const passesTitleEl = document.getElementById("passes-title");
const passesListEl = document.getElementById("passes-list");
const passesUserMetaEl = document.getElementById("passes-user-meta");
const logoutBtnEl = document.getElementById("logout-btn");
const walletTabButtons = document.querySelectorAll(".wallet-tab");

function parseLocalDate(dateString) {
  // Parse YYYY-MM-DD as a local date so time zones do not shift the day.
  const [year, month, day] = dateString.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function formatEventDate(dateString) {
  const localDate = parseLocalDate(dateString);

  return localDate.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

function formatTimestamp(isoString) {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit"
  });
}

function formatShortDate(isoString) {
  if (!isoString) return "Today";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return "Today";
  }
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

function getDateStampParts(dateString) {
  const localDate = parseLocalDate(dateString);
  return {
    month: localDate.toLocaleDateString("en-US", { month: "short" }).toUpperCase(),
    day: String(localDate.getDate())
  };
}

function getInitials(name) {
  const parts = String(name || "Student").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "ST";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getFirstName(fullName) {
  return String(fullName || "").trim().split(/\s+/)[0] || "Student";
}

const EVENT_IMAGES = {
  1: { src: "images/event-git.jpg?v=3", alt: "College students coding together on laptops around a workshop table" },
  2: { src: "images/event-figma.jpg?v=3", alt: "Students sketching app wireframes and organizing sticky notes together" },
  3: { src: "images/event-rest.jpg?v=3", alt: "Two students pair-programming together in front of a code monitor" },
  4: { src: "images/event-photo.jpg?v=3", alt: "Group of college friends outdoors together with a camera during sunset" },
  5: { src: "images/event-css.jpg?v=3", alt: "Smiling college students collaborating around a laptop in the campus library" },
  6: { src: "images/event-oss.jpg?v=3", alt: "Developers and students coding together at a hackathon hall" }
};

function getFilteredEvents() {
  const normalizedQuery = state.searchQuery.trim().toLowerCase();

  return state.events.filter((event) => {
    const matchesCategory =
      state.selectedCategory === "All" || event.category === state.selectedCategory;
    const matchesSearch = event.title.toLowerCase().includes(normalizedQuery);

    return matchesCategory && matchesSearch;
  });
}

function formatSeatsText(seatsLeft) {
  if (seatsLeft <= 0) {
    return "Full";
  }
  return seatsLeft === 1 ? "1 seat left" : `${seatsLeft} seats left`;
}

function getCategoryClass(category) {
  return `category-${category.toLowerCase()}`;
}

function updateSummaryMetrics(filteredCount) {
  const totalCount = state.events.length;
  const openCount = state.events.filter((event) => event.seatsLeft > 0).length;

  if (liveStatusTextEl) {
    liveStatusTextEl.textContent = `${totalCount} Events · ${openCount} Open`;
  }
  if (resultsCountEl) {
    resultsCountEl.textContent = filteredCount === totalCount
      ? `Showing ${totalCount} of ${totalCount} events`
      : `Showing ${filteredCount} of ${totalCount}`;
  }
  if (metricTotalEl) {
    metricTotalEl.textContent = `${totalCount} events`;
  }
  if (metricCategoriesEl) {
    const categoryCount = new Set(state.events.map((event) => event.category)).size;
    metricCategoriesEl.textContent = `${categoryCount} tracks`;
  }
  if (metricWindowEl && totalCount > 0) {
    const sortedDates = state.events.map((event) => event.date).sort();
    const first = getDateStampParts(sortedDates[0]);
    const last = getDateStampParts(sortedDates[sortedDates.length - 1]);
    const firstMonth = first.month.charAt(0) + first.month.slice(1).toLowerCase();
    const lastMonth = last.month.charAt(0) + last.month.slice(1).toLowerCase();
    metricWindowEl.textContent = firstMonth === lastMonth
      ? `${firstMonth} ${first.day} – ${last.day}`
      : `${firstMonth} ${first.day} – ${lastMonth} ${last.day}`;
  }
}

function getUserBookings() {
  if (!state.currentUser) return [];
  return Array.isArray(bookings[state.currentUser.email]) ? bookings[state.currentUser.email] : [];
}

function getUserHistory() {
  if (!state.currentUser) return [];
  return Array.isArray(history[state.currentUser.email]) ? history[state.currentUser.email] : [];
}

function syncEventStateFromUser() {
  const userList = getUserBookings();
  state.events = events.map((starterEvent) => ({
    ...starterEvent,
    seatsLeft: Math.max(0, starterEvent.seatsLeft - countAllBookingsForEvent(starterEvent.id)),
    isRsvped: userList.includes(starterEvent.id)
  }));
}

function showAuthError(message) {
  if (!authErrorEl) return;
  authErrorEl.textContent = message;
  authErrorEl.className = "form-error";
  authErrorEl.hidden = !message;
}

function showAuthSuccess(message) {
  if (!authErrorEl) return;
  authErrorEl.textContent = message;
  authErrorEl.className = "form-success";
  authErrorEl.hidden = !message;
}

function setAuthMode(mode) {
  state.authMode = mode === "signup" ? "signup" : "login";
  const isSignup = state.authMode === "signup";

  authTabButtons.forEach((btn) => {
    const active = btn.dataset.authMode === state.authMode;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-selected", String(active));
  });

  if (signupFieldsEl) signupFieldsEl.hidden = !isSignup;
  if (authHeadingEl) authHeadingEl.textContent = isSignup ? "Create your account" : "Welcome back";
  if (authSubheadingEl) {
    authSubheadingEl.textContent = isSignup
      ? "Set up your student profile to book events, view passes, and save history."
      : "Login with your campus email and password.";
  }
  if (authSubmitBtnEl) {
    authSubmitBtnEl.textContent = isSignup ? "Create Account" : "Login";
    authSubmitBtnEl.disabled = false;
  }
  if (authPasswordEl) authPasswordEl.setAttribute("autocomplete", isSignup ? "new-password" : "current-password");
  showAuthError("");
}

function updateViewGate() {
  const signedIn = Boolean(state.currentUser);
  if (authScreenEl) authScreenEl.hidden = signedIn;
  if (appPageEl) appPageEl.hidden = !signedIn;
  if (signedIn) {
    setTimeout(updateFilterIndicator, 30);
  }
}

function updateAuthUI() {
  updateViewGate();

  if (!authBtnEl || !myPassesBtnEl) {
    return;
  }

  if (state.currentUser) {
    const count = getUserBookings().length;
    authBtnEl.textContent = `${getInitials(state.currentUser.name)} · ${getFirstName(state.currentUser.name)}`;
    authBtnEl.classList.remove("header-action-primary");
    authBtnEl.setAttribute("aria-label", `Open profile for ${state.currentUser.name}`);
    myPassesBtnEl.hidden = false;
    myPassesBtnEl.textContent = count > 0 ? `My Passes (${count})` : "My Passes";
    if (passesUserMetaEl) {
      passesUserMetaEl.textContent = `${state.currentUser.name} · ${state.currentUser.email}`;
    }
  } else {
    authBtnEl.textContent = "Login";
    authBtnEl.classList.add("header-action-primary");
    myPassesBtnEl.hidden = true;
    if (passesUserMetaEl) {
      passesUserMetaEl.textContent = "";
    }
  }
}

function openModal(modal) {
  if (!modal) return;
  modal.hidden = false;
  if (document.body && document.body.classList) {
    document.body.classList.add("modal-open");
  }
}

function closeModal(modal) {
  if (!modal) return;
  modal.hidden = true;
  if (document.body && document.body.classList) {
    document.body.classList.remove("modal-open");
  }
}

function setWalletTab(tab) {
  state.walletTab = ["profile", "passes", "history"].includes(tab) ? tab : "profile";
  walletTabButtons.forEach((btn) => {
    const isActive = btn.dataset.walletTab === state.walletTab;
    btn.classList.toggle("is-active", isActive);
    btn.setAttribute("aria-selected", String(isActive));
  });
  if (passesTitleEl) {
    const titles = {
      profile: "My Profile",
      passes: "My Event Passes",
      history: "Booking History"
    };
    passesTitleEl.textContent = titles[state.walletTab];
  }
  renderPasses();
}

function openPasses(tab = "profile", focusedEventId = null) {
  if (!state.currentUser) {
    return;
  }
  state.focusedPassEventId = focusedEventId;
  setWalletTab(tab);
  openModal(passesModalEl);
}

function createPassNumber(eventId) {
  const emailCode = state.currentUser
    ? state.currentUser.email.replace(/[^a-z0-9]/gi, "").slice(0, 4).toUpperCase().padEnd(4, "X")
    : "GUST";
  const eventMeta = state.events.find((item) => item.id === eventId);
  const year = eventMeta ? eventMeta.date.slice(0, 4) : String(new Date().getFullYear());
  return `CEF-${String(eventId).padStart(2, "0")}-${emailCode}-${year}`;
}

function getLatestBookedTimestamp(eventId) {
  const entry = getUserHistory().find((item) => item.eventId === eventId && item.action === "booked");
  return entry ? formatTimestamp(entry.at) : "";
}

function recordHistory(eventId, action) {
  if (!state.currentUser) return;
  const email = state.currentUser.email;
  if (!Array.isArray(history[email])) {
    history[email] = [];
  }
  history[email].unshift({
    eventId,
    action,
    passCode: createPassNumber(eventId),
    at: new Date().toISOString()
  });
  writeJson(storage.history, history);
}

function createProfileSection() {
  const user = state.currentUser;
  const userBookings = getUserBookings();
  const userHistory = getUserHistory();
  const bookedTotal = userHistory.filter((item) => item.action === "booked").length;
  const cancelledTotal = userHistory.filter((item) => item.action === "cancelled").length;

  const section = document.createElement("section");
  section.className = "profile-panel";

  // Summary card
  const heroCard = document.createElement("div");
  heroCard.className = "profile-hero";

  const avatar = document.createElement("div");
  avatar.className = "profile-avatar";
  avatar.textContent = getInitials(user.name);

  const identity = document.createElement("div");
  identity.className = "profile-identity";

  const nameEl = document.createElement("h3");
  nameEl.textContent = user.name;

  const emailEl = document.createElement("p");
  emailEl.textContent = user.email;

  const metaLine = document.createElement("div");
  metaLine.className = "profile-tags";

  if (user.studentId) {
    const idTag = document.createElement("span");
    idTag.className = "profile-tag";
    idTag.textContent = `ID: ${user.studentId}`;
    metaLine.appendChild(idTag);
  }
  if (user.department) {
    const deptTag = document.createElement("span");
    deptTag.className = "profile-tag";
    deptTag.textContent = user.department;
    metaLine.appendChild(deptTag);
  }
  const joinedTag = document.createElement("span");
  joinedTag.className = "profile-tag";
  joinedTag.textContent = `Member since ${formatShortDate(user.createdAt)}`;
  metaLine.appendChild(joinedTag);

  identity.append(nameEl, emailEl, metaLine);
  heroCard.append(avatar, identity);

  // Stats grid
  const stats = document.createElement("div");
  stats.className = "profile-stats";

  const statItems = [
    { label: "Active Passes", value: userBookings.length },
    { label: "Total Booked", value: bookedTotal },
    { label: "Cancelled", value: cancelledTotal }
  ];
  statItems.forEach((item) => {
    const box = document.createElement("div");
    box.className = "profile-stat-box";
    const val = document.createElement("strong");
    val.textContent = String(item.value);
    const lbl = document.createElement("span");
    lbl.textContent = item.label;
    box.append(val, lbl);
    stats.appendChild(box);
  });

  // Quick links to Passes & History
  const quickRow = document.createElement("div");
  quickRow.className = "profile-quick-actions";

  const goPassesBtn = document.createElement("button");
  goPassesBtn.type = "button";
  goPassesBtn.className = "profile-link-btn profile-link-btn-primary";
  goPassesBtn.textContent = `View My Passes (${userBookings.length})`;
  goPassesBtn.addEventListener("click", () => setWalletTab("passes"));

  const goHistoryBtn = document.createElement("button");
  goHistoryBtn.type = "button";
  goHistoryBtn.className = "profile-link-btn";
  goHistoryBtn.textContent = `View History (${userHistory.length})`;
  goHistoryBtn.addEventListener("click", () => setWalletTab("history"));

  quickRow.append(goPassesBtn, goHistoryBtn);

  // Editable Profile details form
  const form = document.createElement("form");
  form.className = "profile-edit-form";

  const formTitle = document.createElement("h4");
  formTitle.textContent = "Edit profile details";

  const nameLabel = document.createElement("label");
  const nameSpan = document.createElement("span");
  nameSpan.textContent = "Full name";
  const nameInput = document.createElement("input");
  nameInput.type = "text";
  nameInput.value = user.name;
  nameInput.required = true;
  nameLabel.append(nameSpan, nameInput);

  const row2 = document.createElement("div");
  row2.className = "form-row-2";

  const idLabel = document.createElement("label");
  const idSpan = document.createElement("span");
  idSpan.textContent = "Student / Roll ID";
  const idInput = document.createElement("input");
  idInput.type = "text";
  idInput.value = user.studentId || "";
  idInput.placeholder = "e.g. CS2027-042";
  idLabel.append(idSpan, idInput);

  const deptLabel = document.createElement("label");
  const deptSpan = document.createElement("span");
  deptSpan.textContent = "Department / Year";
  const deptInput = document.createElement("input");
  deptInput.type = "text";
  deptInput.value = user.department || "";
  deptInput.placeholder = "e.g. CSE · 3rd Yr";
  deptLabel.append(deptSpan, deptInput);

  row2.append(idLabel, deptLabel);

  const feedback = document.createElement("p");
  feedback.className = "profile-save-msg";
  feedback.hidden = true;

  const saveBtn = document.createElement("button");
  saveBtn.type = "submit";
  saveBtn.className = "profile-save-btn";
  saveBtn.textContent = "Save Profile";

  form.append(formTitle, nameLabel, row2, feedback, saveBtn);

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const newName = nameInput.value.trim();
    if (!newName) {
      feedback.textContent = "Name cannot be empty.";
      feedback.className = "profile-save-msg is-error";
      feedback.hidden = false;
      return;
    }

    const updatedStudentId = idInput.value.trim();
    const updatedDept = deptInput.value.trim();
    const account = currentAccounts.find((item) => item.email === user.email);
    if (account) {
      account.name = newName;
      account.studentId = updatedStudentId;
      account.department = updatedDept;
      writeJson(storage.accounts, currentAccounts);
    }

    state.currentUser = {
      ...user,
      name: newName,
      studentId: updatedStudentId,
      department: updatedDept
    };
    writeJson(storage.session, state.currentUser);
    updateAuthUI();
    renderPasses();
  });

  section.append(heroCard, stats, quickRow, form);
  return section;
}

function createDigitalPassElement(event) {
  const stamp = getDateStampParts(event.date);
  const passCode = createPassNumber(event.id);
  const bookedAt = getLatestBookedTimestamp(event.id);

  const pass = document.createElement("article");
  pass.className = `digital-pass digital-pass-${event.category.toLowerCase()}`;
  if (state.focusedPassEventId === event.id) {
    pass.classList.add("is-highlighted");
  }

  const main = document.createElement("div");
  main.className = "digital-pass-main";

  const topRow = document.createElement("div");
  topRow.className = "digital-pass-top";

  const catLabel = document.createElement("span");
  catLabel.className = `digital-pass-category category-${event.category.toLowerCase()}`;
  catLabel.textContent = `${event.category} Pass`;

  const statusPill = document.createElement("span");
  statusPill.className = "digital-pass-status";
  statusPill.textContent = event.seatsLeft <= 0 ? "Confirmed · Full" : "Confirmed";

  topRow.append(catLabel, statusPill);

  const titleEl = document.createElement("h3");
  titleEl.textContent = event.title;

  const dateLine = document.createElement("p");
  dateLine.className = "digital-pass-date";
  dateLine.textContent = formatEventDate(event.date);

  const metaGrid = document.createElement("div");
  metaGrid.className = "digital-pass-meta";

  const holderWrap = document.createElement("div");
  holderWrap.className = "digital-pass-field";
  const holderLabel = document.createElement("span");
  holderLabel.textContent = "Attendee";
  const holderValue = document.createElement("strong");
  holderValue.textContent = state.currentUser ? state.currentUser.name : "Student";
  holderWrap.append(holderLabel, holderValue);

  const idWrap = document.createElement("div");
  idWrap.className = "digital-pass-field";
  const idLabel = document.createElement("span");
  idLabel.textContent = "Pass ID";
  const idValue = document.createElement("strong");
  idValue.className = "pass-code-text";
  idValue.textContent = passCode;
  idWrap.append(idLabel, idValue);

  metaGrid.append(holderWrap, idWrap);

  if (state.currentUser && state.currentUser.studentId) {
    const rollWrap = document.createElement("div");
    rollWrap.className = "digital-pass-field";
    const rollLabel = document.createElement("span");
    rollLabel.textContent = "Student ID";
    const rollValue = document.createElement("strong");
    rollValue.textContent = state.currentUser.studentId;
    rollWrap.append(rollLabel, rollValue);
    metaGrid.appendChild(rollWrap);
  }

  if (bookedAt) {
    const bookedWrap = document.createElement("div");
    bookedWrap.className = state.currentUser && state.currentUser.studentId
      ? "digital-pass-field"
      : "digital-pass-field digital-pass-field-wide";
    const bookedLabel = document.createElement("span");
    bookedLabel.textContent = "Booked on";
    const bookedValue = document.createElement("strong");
    bookedValue.textContent = bookedAt;
    bookedWrap.append(bookedLabel, bookedValue);
    metaGrid.appendChild(bookedWrap);
  }

  main.append(topRow, titleEl, dateLine, metaGrid);

  const stub = document.createElement("div");
  stub.className = "digital-pass-stub";

  const stubDate = document.createElement("div");
  stubDate.className = "stub-date";
  const stubMonth = document.createElement("span");
  stubMonth.textContent = stamp.month;
  const stubDay = document.createElement("strong");
  stubDay.textContent = stamp.day;
  stubDate.append(stubMonth, stubDay);

  const stubBars = document.createElement("div");
  stubBars.className = "stub-bars";
  stubBars.setAttribute("aria-hidden", "true");

  const stubCode = document.createElement("span");
  stubCode.className = "stub-code";
  stubCode.textContent = passCode;

  const stubActions = document.createElement("div");
  stubActions.className = "stub-actions";

  const printBtn = document.createElement("button");
  printBtn.type = "button";
  printBtn.className = "pass-mini-btn";
  printBtn.textContent = "Print";
  printBtn.addEventListener("click", () => {
    if (typeof window !== "undefined" && typeof window.print === "function") {
      window.print();
    }
  });

  const cancelBtn = document.createElement("button");
  cancelBtn.type = "button";
  cancelBtn.className = "pass-mini-btn pass-mini-btn-danger";
  cancelBtn.textContent = "Cancel";
  cancelBtn.setAttribute("aria-label", `Cancel RSVP for ${event.title}`);
  cancelBtn.addEventListener("click", () => {
    toggleRsvp(event.id);
    renderPasses();
  });

  stubActions.append(printBtn, cancelBtn);
  stub.append(stubDate, stubBars, stubCode, stubActions);

  pass.append(main, stub);
  return pass;
}

function renderPasses() {
  if (!passesListEl || !state.currentUser) return;

  const userBookings = getUserBookings();
  const userHistory = getUserHistory();
  passesListEl.innerHTML = "";

  if (state.walletTab === "profile") {
    passesListEl.appendChild(createProfileSection());
    return;
  }

  if (state.walletTab === "passes") {
    if (userBookings.length === 0) {
      const empty = document.createElement("div");
      empty.className = "passes-empty";
      const heading = document.createElement("strong");
      heading.textContent = "No active passes yet";
      const copy = document.createElement("p");
      copy.textContent = "Book any open event and your digital campus pass will appear right here.";
      empty.append(heading, copy);
      passesListEl.appendChild(empty);
      return;
    }

    userBookings.forEach((eventId) => {
      const event = state.events.find((item) => item.id === eventId);
      if (!event) return;
      passesListEl.appendChild(createDigitalPassElement(event));
    });
    return;
  }

  // History tab
  const historySection = document.createElement("section");
  historySection.className = "booking-history";

  if (userHistory.length === 0) {
    const empty = document.createElement("div");
    empty.className = "passes-empty";
    const heading = document.createElement("strong");
    heading.textContent = "No booking history yet";
    const copy = document.createElement("p");
    copy.textContent = "Your booked and cancelled events will be logged here with timestamps.";
    empty.append(heading, copy);
    historySection.appendChild(empty);
    passesListEl.appendChild(historySection);
    return;
  }

  const headerRow = document.createElement("div");
  headerRow.className = "history-header";

  const heading = document.createElement("h3");
  heading.textContent = `Recent activity (${userHistory.length})`;

  const clearBtn = document.createElement("button");
  clearBtn.type = "button";
  clearBtn.className = "text-action";
  clearBtn.textContent = "Clear history";
  clearBtn.addEventListener("click", () => {
    if (!state.currentUser) return;
    history[state.currentUser.email] = [];
    writeJson(storage.history, history);
    renderPasses();
  });

  headerRow.append(heading, clearBtn);
  historySection.appendChild(headerRow);

  userHistory.forEach((entry) => {
    const event = state.events.find((item) => item.id === entry.eventId);
    if (!event) return;

    const row = document.createElement("div");
    row.className = "history-row";

    const info = document.createElement("div");
    info.className = "history-info";

    const title = document.createElement("strong");
    title.textContent = event.title;

    const meta = document.createElement("span");
    const stampText = formatTimestamp(entry.at);
    const codeText = entry.passCode ? ` · ${entry.passCode}` : "";
    meta.textContent = `${event.category} · ${formatEventDate(event.date)}${stampText ? ` · ${stampText}` : ""}${codeText}`;

    info.append(title, meta);

    const badge = document.createElement("span");
    badge.className = `history-action history-action-${entry.action}`;
    badge.textContent = entry.action === "booked" ? "Booked" : "Cancelled";

    row.append(info, badge);
    historySection.appendChild(row);
  });

  passesListEl.appendChild(historySection);
}

function toggleRsvp(eventId) {
  const targetEvent = state.events.find((event) => event.id === eventId);
  if (!targetEvent || !state.currentUser) return;

  const email = state.currentUser.email;
  if (!Array.isArray(bookings[email])) {
    bookings[email] = [];
  }

  if (targetEvent.isRsvped) {
    targetEvent.isRsvped = false;
    targetEvent.seatsLeft += 1;
    bookings[email] = bookings[email].filter((id) => id !== eventId);
    recordHistory(eventId, "cancelled");
  } else {
    if (targetEvent.seatsLeft <= 0) return;
    targetEvent.isRsvped = true;
    targetEvent.seatsLeft = Math.max(0, targetEvent.seatsLeft - 1);
    if (!bookings[email].includes(eventId)) {
      bookings[email].push(eventId);
    }
    recordHistory(eventId, "booked");
  }

  writeJson(storage.bookings, bookings);
  state.lastToggledId = eventId;
  updateAuthUI();
  renderEvents();
  state.lastToggledId = null;
}

function attachCardSpotlight(card) {
  if (!card.style || typeof card.getBoundingClientRect !== "function") {
    return;
  }

  card.addEventListener("pointermove", (event) => {
    const rect = card.getBoundingClientRect();
    card.style.setProperty("--mouse-x", `${event.clientX - rect.left}px`);
    card.style.setProperty("--mouse-y", `${event.clientY - rect.top}px`);
  });
}

function createEventCard(event, index) {
  const isFull = event.seatsLeft <= 0;
  const isLow = !isFull && event.seatsLeft <= 3;

  const card = document.createElement("article");
  card.className = "event-card";
  card.dataset.eventId = String(event.id);
  card.dataset.category = event.category;
  if (card.style && typeof card.style.setProperty === "function") {
    card.style.setProperty("--card-index", String(index));
  }
  if (event.isRsvped) {
    card.classList.add("is-rsvped");
  }
  if (isFull) {
    card.classList.add("is-full");
  }
  if (state.lastToggledId === event.id) {
    card.classList.add("just-toggled");
  }

  const poster = document.createElement("div");
  poster.className = `card-poster card-poster-${event.category.toLowerCase()}`;

  const imageMeta = EVENT_IMAGES[event.id];
  if (imageMeta) {
    const posterImg = document.createElement("img");
    posterImg.className = "poster-image";
    posterImg.src = imageMeta.src;
    posterImg.alt = imageMeta.alt;
    posterImg.loading = "lazy";
    poster.appendChild(posterImg);

    const posterScrim = document.createElement("span");
    posterScrim.className = "poster-scrim";
    posterScrim.setAttribute("aria-hidden", "true");
    poster.appendChild(posterScrim);
  }

  const categoryBadge = document.createElement("span");
  categoryBadge.className = `category-badge ${getCategoryClass(event.category)}`;
  categoryBadge.textContent = event.category;

  const stampParts = getDateStampParts(event.date);
  const dateStamp = document.createElement("div");
  dateStamp.className = "date-stamp";
  dateStamp.setAttribute("aria-hidden", "true");

  const stampMonth = document.createElement("span");
  stampMonth.className = "date-stamp-month";
  stampMonth.textContent = stampParts.month;

  const stampDay = document.createElement("span");
  stampDay.className = "date-stamp-day";
  stampDay.textContent = stampParts.day;

  dateStamp.append(stampMonth, stampDay);
  poster.append(categoryBadge, dateStamp);

  const cardBody = document.createElement("div");
  cardBody.className = "card-body";

  const cardHeader = document.createElement("div");
  cardHeader.className = "card-header";

  const seatsStatus = document.createElement("span");
  if (isFull) {
    seatsStatus.className = "seats-status is-full";
  } else if (isLow) {
    seatsStatus.className = "seats-status is-low";
  } else {
    seatsStatus.className = "seats-status";
  }
  seatsStatus.textContent = formatSeatsText(event.seatsLeft);

  cardHeader.appendChild(seatsStatus);

  if (event.isRsvped) {
    const bookedChip = document.createElement("span");
    bookedChip.className = "booked-chip";
    bookedChip.textContent = "Booked";
    cardHeader.appendChild(bookedChip);
  }

  const title = document.createElement("h2");
  title.className = "event-title";
  title.textContent = event.title;

  const dateEl = document.createElement("time");
  dateEl.className = "event-date";
  dateEl.dateTime = event.date;
  dateEl.textContent = formatEventDate(event.date);

  cardBody.append(cardHeader, title, dateEl);

  const divider = document.createElement("div");
  divider.className = "ticket-divider";
  divider.setAttribute("aria-hidden", "true");

  const cardFooter = document.createElement("div");
  cardFooter.className = event.isRsvped ? "card-footer has-pass" : "card-footer";

  if (event.isRsvped) {
    const viewPassBtn = document.createElement("button");
    viewPassBtn.type = "button";
    viewPassBtn.className = "view-pass-btn";
    viewPassBtn.textContent = "View Pass";
    viewPassBtn.setAttribute("aria-label", `View pass for ${event.title}`);
    viewPassBtn.addEventListener("click", () => openPasses("passes", event.id));
    cardFooter.appendChild(viewPassBtn);
  }

  const rsvpBtn = document.createElement("button");
  rsvpBtn.type = "button";
  rsvpBtn.className = event.isRsvped ? "rsvp-btn is-cancel" : "rsvp-btn";
  rsvpBtn.textContent = event.isRsvped ? "Cancel RSVP" : "RSVP";

  if (isFull && !event.isRsvped) {
    rsvpBtn.disabled = true;
    rsvpBtn.setAttribute("aria-label", `${event.title} is full. RSVP unavailable.`);
  } else if (event.isRsvped) {
    rsvpBtn.setAttribute("aria-label", `Cancel RSVP for ${event.title}`);
  } else {
    rsvpBtn.setAttribute("aria-label", `RSVP for ${event.title}`);
  }

  rsvpBtn.addEventListener("click", () => toggleRsvp(event.id));

  cardFooter.appendChild(rsvpBtn);
  card.append(poster, cardBody, divider, cardFooter);
  attachCardSpotlight(card);

  return card;
}

function renderEvents() {
  const filteredEvents = getFilteredEvents();
  eventListEl.innerHTML = "";
  updateSummaryMetrics(filteredEvents.length);

  if (filteredEvents.length === 0) {
    emptyStateEl.hidden = false;
    return;
  }

  emptyStateEl.hidden = true;
  const fragment = document.createDocumentFragment();
  filteredEvents.forEach((event, index) => {
    fragment.appendChild(createEventCard(event, index));
  });
  eventListEl.appendChild(fragment);
}

function updateFilterIndicator() {
  if (!filterGroupEl || !filterIndicatorEl || typeof window === "undefined") {
    return;
  }

  const activeBtn = Array.from(filterButtons).find(
    (btn) => btn.dataset.category === state.selectedCategory
  );
  if (!activeBtn) {
    return;
  }

  const display = window.getComputedStyle
    ? window.getComputedStyle(filterIndicatorEl).display
    : "";

  if (display === "none" || !activeBtn.offsetWidth) {
    filterGroupEl.classList.remove("has-indicator");
    return;
  }

  filterGroupEl.classList.add("has-indicator");
  filterIndicatorEl.style.width = `${activeBtn.offsetWidth}px`;
  filterIndicatorEl.style.transform = `translateX(${activeBtn.offsetLeft}px)`;
}

function updateActiveFilterButton() {
  filterButtons.forEach((button) => {
    const isActive = button.dataset.category === state.selectedCategory;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
  updateFilterIndicator();
}

function handleAuthSubmit(event) {
  event.preventDefault();
  const isSignup = state.authMode === "signup";
  const email = authEmailEl.value.trim().toLowerCase();
  const password = authPasswordEl.value;

  if (!email || !email.includes("@")) {
    showAuthError("Please enter a valid campus email address.");
    return;
  }
  if (!password || password.length < 4) {
    showAuthError("Password must be at least 4 characters.");
    return;
  }

  if (isSignup) {
    const name = authNameEl.value.trim();
    const studentId = authStudentIdEl ? authStudentIdEl.value.trim() : "";
    const department = authDeptEl ? authDeptEl.value.trim() : "";

    if (!name) {
      showAuthError("Please enter your full name to create your profile.");
      return;
    }
    if (currentAccounts.some((account) => account.email === email)) {
      showAuthError("An account with this email already exists. Switch to Login.");
      return;
    }

    const newAccount = {
      name,
      email,
      password,
      studentId,
      department,
      createdAt: new Date().toISOString()
    };
    currentAccounts.push(newAccount);
    writeJson(storage.accounts, currentAccounts);

    // Do not auto-login after signup; require explicit login with the new account.
    if (authFormEl && typeof authFormEl.reset === "function") {
      authFormEl.reset();
    }
    setAuthMode("login");
    authEmailEl.value = email;
    showAuthSuccess("Account created successfully! Please login with your email and password.");
    if (authPasswordEl && typeof authPasswordEl.focus === "function") {
      authPasswordEl.focus();
    }
    return;
  } else {
    if (currentAccounts.length === 0) {
      showAuthError("No account exists yet. Please create an account first to login.");
      return;
    }
    const existing = currentAccounts.find((account) => account.email === email);
    if (!existing) {
      showAuthError("No account found for this email. Please create an account first.");
      return;
    }
    if (existing.password !== password) {
      showAuthError("Incorrect password. Please try again.");
      return;
    }
    state.currentUser = {
      name: existing.name,
      email: existing.email,
      studentId: existing.studentId || "",
      department: existing.department || "",
      createdAt: existing.createdAt || ""
    };
  }

  writeJson(storage.session, state.currentUser);
  if (authFormEl && typeof authFormEl.reset === "function") {
    authFormEl.reset();
  }
  showAuthError("");
  syncEventStateFromUser();
  updateAuthUI();
  renderEvents();
  if (typeof window !== "undefined" && typeof window.scrollTo === "function") {
    window.scrollTo(0, 0);
  }
}

function handleLogout() {
  state.currentUser = null;
  state.focusedPassEventId = null;
  state.searchQuery = "";
  state.selectedCategory = "All";
  if (searchInputEl) {
    searchInputEl.value = "";
  }
  if (typeof localStorage !== "undefined") {
    try {
      localStorage.removeItem(storage.session);
    } catch (_) {
      // Ignore storage errors safely.
    }
  }
  closeModal(passesModalEl);
  syncEventStateFromUser();
  updateActiveFilterButton();
  setAuthMode("login");
  updateAuthUI();
  renderEvents();
}

// Wire auth screen controls
authTabButtons.forEach((btn) => {
  btn.addEventListener("click", () => setAuthMode(btn.dataset.authMode));
});

if (authFormEl) {
  authFormEl.addEventListener("submit", handleAuthSubmit);
}

// Wire search & filter controls
searchInputEl.addEventListener("input", (event) => {
  state.searchQuery = event.target.value;
  renderEvents();
});

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    state.selectedCategory = button.dataset.category;
    updateActiveFilterButton();
    renderEvents();
  });
});

// Wire header profile & passes hub controls
if (authBtnEl) {
  authBtnEl.addEventListener("click", () => openPasses("profile"));
}

if (myPassesBtnEl) {
  myPassesBtnEl.addEventListener("click", () => openPasses("passes"));
}

if (logoutBtnEl) {
  logoutBtnEl.addEventListener("click", handleLogout);
}

walletTabButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    state.focusedPassEventId = null;
    setWalletTab(btn.dataset.walletTab);
  });
});

if (typeof document.querySelectorAll === "function") {
  document.querySelectorAll("[data-close-passes]").forEach((el) => {
    el.addEventListener("click", () => {
      state.focusedPassEventId = null;
      closeModal(passesModalEl);
    });
  });
}

if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
  window.addEventListener("resize", updateFilterIndicator);
  window.addEventListener("keydown", (event) => {
    const tag = event.target && event.target.tagName;
    if (event.key === "Escape" && passesModalEl && !passesModalEl.hidden) {
      state.focusedPassEventId = null;
      closeModal(passesModalEl);
      return;
    }
    if (state.currentUser && event.key === "/" && tag !== "INPUT" && tag !== "TEXTAREA") {
      event.preventDefault();
      if (typeof searchInputEl.focus === "function") {
        searchInputEl.focus();
      }
    }
  });
}

setAuthMode(currentAccounts.length === 0 ? "signup" : "login");
updateAuthUI();
renderEvents();
updateFilterIndicator();
