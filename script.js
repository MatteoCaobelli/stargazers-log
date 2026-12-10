const list = document.querySelector("#starred");
const status = document.querySelector("#status");
const searchInput = document.querySelector("#repository-search");
const searchToggle = document.querySelector("#search-toggle");
const searchPanel = document.querySelector("#repository-search-panel");
let repositories = [];

function setStatus(message, type = "") {
  status.textContent = message;
  status.dataset.type = type;
}

function isValidName(name) {
  return (
    typeof name === "string" &&
    /^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?\/[A-Za-z0-9._-]+$/.test(
      name
    )
  );
}

function isValidDate(date) {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return false;
  }

  const parsed = new Date(`${date}T00:00:00Z`);
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === date;
}

async function loadEvents() {
  if (!list || !status || !searchInput || !searchToggle || !searchPanel) {
    return;
  }

  try {
    const response = await fetch("events.json", { cache: "no-cache" });

    if (!response.ok) {
      throw new Error(`Could not load starred repositories (HTTP ${response.status}).`);
    }

    const events = await response.json();

    if (!Array.isArray(events)) {
      throw new Error("The repository data has an unexpected format.");
    }

    const validEvents = events.filter(
      (event) =>
        event &&
        isValidName(event.name) &&
        isValidDate(event.starred)
    );

    validEvents.sort((a, b) => b.starred.localeCompare(a.starred));
    repositories = validEvents;

    const hasRepositories = repositories.length > 0;
    searchInput.disabled = !hasRepositories;
    searchToggle.disabled = !hasRepositories;

    renderRepositories();
  } catch (error) {
    console.error(error);
    setStatus(
      "Sorry, the starred repositories could not be loaded. Please try again later.",
      "error"
    );
  }
}

function renderRepositories() {
  const query = searchInput.value.trim().toLowerCase();
  const filteredRepositories = repositories.filter((repository) =>
    repository.name.toLowerCase().includes(query)
  );

  list.replaceChildren();

  if (filteredRepositories.length === 0) {
    setStatus(
      query
        ? "No starred repositories match your search."
        : "No starred repositories are available.",
      "empty"
    );
    return;
  }

  filteredRepositories.forEach((repository) => {
    const item = document.createElement("li");
    const link = document.createElement("a");

    link.href = `https://github.com/${repository.name}`;
    link.textContent = repository.name;

    item.append(link);
    list.appendChild(item);
  });

  if (query) {
    setStatus(
      `${filteredRepositories.length} matching ${
        filteredRepositories.length === 1 ? "repository" : "repositories"
      } shown out of ${repositories.length}.`,
      "success"
    );
  } else {
    setStatus(
      `${repositories.length} starred ${
        repositories.length === 1 ? "repository" : "repositories"
      }.`,
      "success"
    );
  }
}

if (searchInput) {
  searchInput.addEventListener("input", renderRepositories);
}

if (searchToggle && searchPanel && searchInput) {
  searchToggle.addEventListener("click", () => {
    const isExpanded = searchToggle.getAttribute("aria-expanded") === "true";

    if (isExpanded) {
      searchInput.value = "";
      searchPanel.hidden = true;
      searchToggle.setAttribute("aria-expanded", "false");
      searchToggle.setAttribute("aria-label", "Show repository search");
      renderRepositories();
      return;
    }

    searchPanel.hidden = false;
    searchToggle.setAttribute("aria-expanded", "true");
    searchToggle.setAttribute("aria-label", "Hide repository search");
    searchInput.focus();
  });
}

loadEvents();
