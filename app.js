// Local demo accounts, passes, and booking history stored safely in the browser.
const storage = {
  accounts: "cef_accounts_v1",
  session: "cef_session_v1",
  bookings: "cef_bookings_v1",
  history: "cef_history_v1"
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
const accountSession = savedSession && currentAccounts.some((account) => account.email === savedSession.email)
  ? savedSession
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
  pendingEventId: null,
  walletTab: "passes",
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
const loginModalEl = document.getElementById("login-modal");
const passesModalEl = document.getElementById("passes-modal");
const loginFormEl = document.getElementById("login-form");
const loginNameEl = document.getElementById("login-name");
const loginEmailEl = document.getElementById("login-email");
const loginPasswordEl = document.getElementById("login-password");
const loginErrorEl = document.getElementById("login-error");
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

const EVENT_IMAGES = {
  1: { src: "images/event-git.jpg?v=3", alt: "College students coding together on laptops around a workshop table" },
  2: { src: "images/event-figma.jpg?v=3", alt: "Students sketching app wireframes and organizing sticky notes together" },
  3: { src: "images/event-rest.jpg?v=3", alt: "Two students pair-programming together in front of a code monitor" },
  4: { src: "images/event-photo.jpg?v=3", alt: "Group of college friends outdoors together with a camera during sunset" },
  5: { src: "images/event-css.jpg?v=3", alt: "Smiling college students collaborating around a laptop in the campus library" },
  6: { src: "images/event-oss.jpg?v=3", alt: "Developers and students coding together at a hackathon hall" }
};

function getDateStampParts(dateString) {
  const localDate = parseLocalDate(dateString);
  return {
    month: localDate.toLocaleDateString("en-US", { month: "short" }).toUpperCase(),
    day: String(localDate.getDate())
  };
}

function getCategoryMotif(category) {
  if (category === "Coding") return "</>";
  if (category === "Design") return "Aa";
  return "◎";
}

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

function getFirstName(fullName) {
  return String(fullName || "").trim().split(/\s+/)[0] || "Student";
}

function updateAuthUI() {
  if (!authBtnEl || !myPassesBtnEl) {
    return;
  }

  if (state.currentUser) {
    const count = getUserBookings().length;
    authBtnEl.textContent = getFirstName(state.currentUser.name);
    authBtnEl.classList.remove("header-action-primary");
    authBtnEl.setAttribute("aria-label", `Signed in as ${state.currentUser.name}. Open wallet.`);
    myPassesBtnEl.hidden = false;
    myPassesBtnEl.textContent = count > 0 ? `My Passes (${count})` : "My Passes";
    if (passesUserMetaEl) {
      passesUserMetaEl.textContent = `${state.currentUser.name} · ${state.currentUser.email}`;
    }
  } else {
    authBtnEl.textContent = "Login";
    authBtnEl.classList.add("header-action-primary");
    authBtnEl.setAttribute("aria-label", "Login or create a campus demo account");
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
  if (
    document.body &&
    document.body.classList &&
    (!loginModalEl || loginModalEl.hidden) &&
    (!passesModalEl || passesModalEl.hidden)
  ) {
    document.body.classList.remove("modal-open");
  }
}

function showLoginError(message) {
  if (!loginErrorEl) return;
  loginErrorEl.textContent = message;
  loginErrorEl.hidden = !message;
}

function openLogin() {
  showLoginError("");
  openModal(loginModalEl);
  if (loginNameEl && typeof loginNameEl.focus === "function") {
    setTimeout(() => loginNameEl.focus(), 40);
  }
}

function setWalletTab(tab) {
  state.walletTab = tab === "history" ? "history" : "passes";
  walletTabButtons.forEach((btn) => {
    const isActive = btn.dataset.walletTab === state.walletTab;
    btn.classList.toggle("is-active", isActive);
    btn.setAttribute("aria-selected", String(isActive));
  });
  renderPasses();
}

function openPasses(tab = "passes", focusedEventId = null) {
  if (!state.currentUser) {
    openLogin();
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
  holderValue.textContent = state.currentUser ? state.currentUser.name : "Guest";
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

  if (bookedAt) {
    const bookedWrap = document.createElement("div");
    bookedWrap.className = "digital-pass-field digital-pass-field-wide";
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
  if (!passesListEl) return;

  const userBookings = getUserBookings();
  const userHistory = getUserHistory();
  passesListEl.innerHTML = "";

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
  if (!targetEvent) return;

  if (!state.currentUser) {
    state.pendingEventId = eventId;
    openLogin();
    return;
  }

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

  // Editorial poster visual header with event-specific cover artwork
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

  // Card body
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

  // Ticket perforation seam
  const divider = document.createElement("div");
  divider.className = "ticket-divider";
  divider.setAttribute("aria-hidden", "true");

  // Card footer action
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

  // Disable only new RSVPs on Full events; already-RSVP'd users can still cancel.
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

function handleLoginSubmit(event) {
  event.preventDefault();
  const name = loginNameEl.value.trim();
  const email = loginEmailEl.value.trim().toLowerCase();
  const password = loginPasswordEl.value;

  if (!name || !email || !email.includes("@")) {
    showLoginError("Please enter your full name and a valid campus email.");
    return;
  }
  if (!password || password.length < 4) {
    showLoginError("Password must be at least 4 characters.");
    return;
  }

  const existing = currentAccounts.find((account) => account.email === email);
  if (existing) {
    if (existing.password !== password) {
      showLoginError("Incorrect password for this account.");
      return;
    }
    existing.name = name;
  } else {
    currentAccounts.push({ name, email, password });
  }

  writeJson(storage.accounts, currentAccounts);
  state.currentUser = { name, email };
  writeJson(storage.session, state.currentUser);

  if (loginFormEl && typeof loginFormEl.reset === "function") {
    loginFormEl.reset();
  }
  showLoginError("");
  closeModal(loginModalEl);
  syncEventStateFromUser();
  updateAuthUI();

  if (state.pendingEventId !== null) {
    const pendingId = state.pendingEventId;
    state.pendingEventId = null;
    const pendingEvent = state.events.find((item) => item.id === pendingId);
    if (pendingEvent && !pendingEvent.isRsvped && pendingEvent.seatsLeft > 0) {
      toggleRsvp(pendingId);
      openPasses("passes", pendingId);
      return;
    }
  }

  renderEvents();
}

function handleLogout() {
  state.currentUser = null;
  state.pendingEventId = null;
  state.focusedPassEventId = null;
  if (typeof localStorage !== "undefined") {
    try {
      localStorage.removeItem(storage.session);
    } catch (_) {
      // Ignore storage errors safely.
    }
  }
  closeModal(passesModalEl);
  syncEventStateFromUser();
  updateAuthUI();
  renderEvents();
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

// Wire auth, passes wallet, and history controls
if (authBtnEl) {
  authBtnEl.addEventListener("click", () => {
    if (state.currentUser) {
      openPasses("passes");
    } else {
      openLogin();
    }
  });
}

if (myPassesBtnEl) {
  myPassesBtnEl.addEventListener("click", () => openPasses("passes"));
}

if (logoutBtnEl) {
  logoutBtnEl.addEventListener("click", handleLogout);
}

if (loginFormEl) {
  loginFormEl.addEventListener("submit", handleLoginSubmit);
}

walletTabButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    state.focusedPassEventId = null;
    setWalletTab(btn.dataset.walletTab);
  });
});

if (typeof document.querySelectorAll === "function") {
  document.querySelectorAll("[data-close-login]").forEach((el) => {
    el.addEventListener("click", () => {
      state.pendingEventId = null;
      closeModal(loginModalEl);
    });
  });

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
    if (event.key === "Escape") {
      if (loginModalEl && !loginModalEl.hidden) {
        state.pendingEventId = null;
        closeModal(loginModalEl);
      } else if (passesModalEl && !passesModalEl.hidden) {
        state.focusedPassEventId = null;
        closeModal(passesModalEl);
      }
      return;
    }
    if (event.key === "/" && tag !== "INPUT" && tag !== "TEXTAREA") {
      event.preventDefault();
      if (typeof searchInputEl.focus === "function") {
        searchInputEl.focus();
      }
    }
  });
}

updateAuthUI();
renderEvents();
updateFilterIndicator();
