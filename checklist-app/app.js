const STORAGE_KEY = "daylist-checklists-v1";
const elements = {
  listNav: document.querySelector("#list-nav"),
  listTotal: document.querySelector("#list-total"),
  newList: document.querySelector("#new-list"),
  checklistTitle: document.querySelector("#checklist-title"),
  deleteList: document.querySelector("#delete-list"),
  listDescription: document.querySelector("#list-description"),
  progressCount: document.querySelector("#progress-count"),
  progressBar: document.querySelector("#progress-bar"),
  progressFill: document.querySelector("#progress-fill"),
  progressPercent: document.querySelector("#progress-percent"),
  taskCount: document.querySelector("#task-count"),
  taskList: document.querySelector("#task-list"),
  addTaskForm: document.querySelector("#add-task-form"),
  newTask: document.querySelector("#new-task"),
  clearDone: document.querySelector("#clear-done"),
  todayLabel: document.querySelector("#today-label"),
  saveStatus: document.querySelector("#save-status"),
  saveIndicator: document.querySelector(".save-indicator"),
  toast: document.querySelector("#toast")
};

function createInitialState() {
  const listId = crypto.randomUUID();
  return {
    activeListId: listId,
    lists: [{ id: listId, name: "My first checklist", tasks: [] }]
  };
}

function isValidState(value) {
  return value
    && Array.isArray(value.lists)
    && value.lists.every((list) =>
      list
      && typeof list.id === "string"
      && typeof list.name === "string"
      && Array.isArray(list.tasks)
      && list.tasks.every((task) =>
        task
        && typeof task.id === "string"
        && typeof task.text === "string"
        && typeof task.completed === "boolean"
      )
    );
}

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return createInitialState();
    const parsed = JSON.parse(saved);
    if (!isValidState(parsed)) throw new Error("Saved checklist data has an invalid format.");
    if (parsed.lists.length === 0) return createInitialState();
    if (!parsed.lists.some((list) => list.id === parsed.activeListId)) {
      parsed.activeListId = parsed.lists[0].id;
    }
    return parsed;
  } catch (error) {
    console.error("Could not load Daylist data:", error);
    showToast("Your saved lists could not be read. A fresh checklist has been opened.");
    return createInitialState();
  }
}

let toastTimeout;
let state = loadState();

function getActiveList() {
  return state.lists.find((list) => list.id === state.activeListId);
}

function saveState() {
  elements.saveIndicator.classList.add("saving");
  elements.saveStatus.textContent = "Saving...";
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    elements.saveStatus.textContent = "Saved on this device";
  } catch (error) {
    console.error("Could not save Daylist data:", error);
    elements.saveStatus.textContent = "Could not save changes";
    showToast("Changes could not be saved in this browser.");
  } finally {
    window.setTimeout(() => elements.saveIndicator.classList.remove("saving"), 350);
  }
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add("visible");
  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => elements.toast.classList.remove("visible"), 2800);
}

function renderLists() {
  elements.listNav.replaceChildren();
  elements.listTotal.textContent = state.lists.length;

  state.lists.forEach((list) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `list-nav-item${list.id === state.activeListId ? " active" : ""}`;
    button.setAttribute("aria-current", list.id === state.activeListId ? "page" : "false");
    button.addEventListener("click", () => {
      state.activeListId = list.id;
      render();
    });

    const icon = document.createElement("span");
    icon.className = "nav-list-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = "☷";

    const name = document.createElement("span");
    name.className = "nav-list-name";
    name.textContent = list.name || "Untitled checklist";

    const count = document.createElement("span");
    count.className = "nav-list-count";
    count.textContent = list.tasks.length;

    button.append(icon, name, count);
    elements.listNav.append(button);
  });
}

function renderTasks(list) {
  elements.taskList.replaceChildren();
  if (list.tasks.length === 0) {
    const empty = document.createElement("li");
    empty.className = "empty-state";
    empty.textContent = "Nothing on your list yet. Add a task to get started.";
    elements.taskList.append(empty);
  }

  list.tasks.forEach((task) => {
    const row = document.createElement("li");
    row.className = `task-row${task.completed ? " completed" : ""}`;

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "task-checkbox";
    checkbox.checked = task.completed;
    checkbox.setAttribute("aria-label", `Mark "${task.text || "untitled task"}" ${task.completed ? "not done" : "done"}`);
    checkbox.addEventListener("change", () => {
      task.completed = checkbox.checked;
      render();
      saveState();
    });

    const text = document.createElement("input");
    text.type = "text";
    text.className = "task-text";
    text.value = task.text;
    text.maxLength = 180;
    text.setAttribute("aria-label", "Edit task");
    text.addEventListener("change", () => {
      const updatedText = text.value.trim();
      if (!updatedText) {
        task.text = "Untitled task";
        showToast("A task needs a name.");
      } else {
        task.text = updatedText;
      }
      render();
      saveState();
    });
    text.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        text.blur();
      }
    });

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "remove-task";
    remove.textContent = "×";
    remove.setAttribute("aria-label", `Delete ${task.text || "task"}`);
    remove.addEventListener("click", () => {
      list.tasks = list.tasks.filter((item) => item.id !== task.id);
      render();
      saveState();
    });

    row.append(checkbox, text, remove);
    elements.taskList.append(row);
  });

  const completed = list.tasks.filter((task) => task.completed).length;
  const total = list.tasks.length;
  const percentage = total ? Math.round((completed / total) * 100) : 0;
  elements.taskCount.textContent = total;
  elements.progressCount.textContent = `${completed} of ${total} done`;
  elements.progressFill.style.width = `${percentage}%`;
  elements.progressPercent.textContent = `${percentage}%`;
  elements.progressBar.setAttribute("aria-valuenow", percentage);
  elements.clearDone.hidden = completed === 0;
}

function render() {
  if (!state.lists.length) {
    state = createInitialState();
  }

  const activeList = getActiveList();
  elements.checklistTitle.value = activeList.name;
  elements.listDescription.textContent = activeList.tasks.length
    ? "One thing at a time. You’ve got this."
    : "A little space to organize what’s on your mind.";
  renderLists();
  renderTasks(activeList);
}

function addList() {
  const list = { id: crypto.randomUUID(), name: "New checklist", tasks: [] };
  state.lists.push(list);
  state.activeListId = list.id;
  render();
  saveState();
  elements.checklistTitle.focus();
  elements.checklistTitle.select();
}

elements.newList.addEventListener("click", addList);

elements.checklistTitle.addEventListener("change", () => {
  const name = elements.checklistTitle.value.trim();
  if (!name) {
    elements.checklistTitle.value = getActiveList().name;
    showToast("A checklist needs a name.");
    return;
  }
  getActiveList().name = name;
  renderLists();
  saveState();
});

elements.checklistTitle.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    elements.checklistTitle.blur();
  }
});

elements.deleteList.addEventListener("click", () => {
  const activeList = getActiveList();
  if (!window.confirm(`Delete "${activeList.name}" and all its tasks?`)) return;
  state.lists = state.lists.filter((list) => list.id !== activeList.id);
  if (state.lists.length === 0) {
    state = createInitialState();
  } else {
    state.activeListId = state.lists[0].id;
  }
  render();
  saveState();
  showToast("Checklist deleted.");
});

elements.addTaskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = elements.newTask.value.trim();
  if (!text) {
    elements.newTask.focus();
    return;
  }
  getActiveList().tasks.push({ id: crypto.randomUUID(), text, completed: false });
  elements.newTask.value = "";
  render();
  saveState();
  elements.newTask.focus();
});

elements.clearDone.addEventListener("click", () => {
  const list = getActiveList();
  list.tasks = list.tasks.filter((task) => !task.completed);
  render();
  saveState();
  showToast("Completed tasks cleared.");
});

document.addEventListener("keydown", (event) => {
  const target = event.target;
  const isEditing = target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement;
  if (!isEditing && event.key.toLowerCase() === "n") {
    event.preventDefault();
    addList();
  }
});

elements.todayLabel.textContent = new Intl.DateTimeFormat(undefined, {
  weekday: "long",
  month: "long",
  day: "numeric"
}).format(new Date());

render();
