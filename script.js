
/* ============================================
   SISWAFLOW — JAVASCRIPT
   Dashboard, Tasks, Subjects, Calendar,
   Daily Planner, Statistics
============================================ */


/* ============================================
   1. ELEMENT HTML
============================================ */

const $ = (id) => document.getElementById(id);

const pages = {
    dashboard: $("dashboardPage"),
    allTasks: $("allTasksPage"),
    subjects: $("subjectsPage"),
    calendar: $("calendarPage"),
    planner: $("plannerPage"),
    statistics: $("statisticsPage")
};

const navLinks = {
    dashboard: $("dashboardLink"),
    allTasks: $("allTasksLink"),
    subjects: $("subjectsLink"),
    calendar: $("calendarLink"),
    planner: $("plannerLink"),
    statistics: $("statisticsLink")
};

const taskModal = $("taskModal");
const taskForm = $("taskForm");
const addTaskBtn = $("addTaskBtn");
const allTasksAddBtn = $("allTasksAddBtn");
const cancelBtn = $("cancelBtn");

const taskList = $("taskList");
const allTaskList = $("allTaskList");
const subjectGrid = $("subjectGrid");

const totalTasks = $("totalTasks");
const todayTasks = $("todayTasks");
const completedTasks = $("completedTasks");


/* ============================================
   2. PENYIMPANAN DATA
============================================ */

function loadStorage(key, fallback = []) {
    try {
        const saved = localStorage.getItem(key);
        return saved ? JSON.parse(saved) : fallback;
    } catch (error) {
        console.error("Gagal membaca penyimpanan:", key, error);
        return fallback;
    }
}

let tasks = loadStorage("siswaflowTasks");
let plannerItems = loadStorage("siswaflowPlanner");

if (!Array.isArray(tasks)) tasks = [];
if (!Array.isArray(plannerItems)) plannerItems = [];

// Pastikan tugas lama memiliki format yang bisa digunakan.
tasks = tasks.map((task, index) => ({
    id: task.id || `task-${Date.now()}-${index}`,
    name: String(task.name || "Tugas tanpa nama"),
    subject: String(task.subject || "Umum"),
    deadline: String(task.deadline || ""),
    duration: Number(task.duration) || 0,
    completed: Boolean(task.completed)
}));

let currentFilter = "all";
let currentSubject = null;

let calendarDate = new Date();
let selectedCalendarDate = getToday();

let plannerDate = getToday();


function saveTasks() {
    localStorage.setItem("siswaflowTasks", JSON.stringify(tasks));
}

function savePlanner() {
    localStorage.setItem("siswaflowPlanner", JSON.stringify(plannerItems));
}

saveTasks();


/* ============================================
   3. FUNGSI UMUM
============================================ */

function getToday() {
    const date = new Date();

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function formatDate(dateString) {
    if (!dateString) return "Belum ditentukan";

    const parts = dateString.split("-");

    if (parts.length !== 3) return dateString;

    const date = new Date(
        Number(parts[0]),
        Number(parts[1]) - 1,
        Number(parts[2])
    );

    return date.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric"
    });
}

function dateToString(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function createElement(tag, className, text) {
    const element = document.createElement(tag);

    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;

    return element;
}

function showEmpty(container, message) {
    if (!container) return;

    const empty = createElement("div", "empty-state");
    const title = createElement("h3", "", "Belum ada data");
    const description = createElement("p", "", message);

    empty.append(title, description);
    container.appendChild(empty);
}

function setActiveNavigation(activeLink) {
    document.querySelectorAll(".sidebar nav a").forEach(link => {
        link.classList.remove("active");
    });

    if (activeLink) {
        activeLink.classList.add("active");
    }
}

function hideAllPages() {
    Object.values(pages).forEach(page => {
        if (page) page.classList.add("hidden");
    });
}

function showPage(pageName) {
    hideAllPages();

    const page = pages[pageName];

    if (page) page.classList.remove("hidden");

    const link = navLinks[pageName];
    setActiveNavigation(link);

    const titles = {
        dashboard: "Dashboard",
        allTasks: "Semua Tugas",
        subjects: "Mata Pelajaran",
        calendar: "Kalender",
        planner: "Perencana Harian",
        statistics: "Statistik"
    };

    if ($("pageTitle")) {
        $("pageTitle").textContent = titles[pageName] || "SiswaFlow";
    }
}


/* ============================================
   4. PRIORITAS TUGAS
============================================ */

function getPriority(task) {
    if (!task.deadline) {
        return {
            name: "Belum ada deadline",
            className: "low"
        };
    }

    const today = new Date(getToday() + "T00:00:00");
    const deadline = new Date(task.deadline + "T00:00:00");

    const daysLeft = Math.round(
        (deadline - today) / (1000 * 60 * 60 * 24)
    );

    if (daysLeft < 0) {
        return {
            name: "Terlambat",
            className: "high"
        };
    }

    if (daysLeft <= 1 || task.duration >= 120) {
        return {
            name: "Mendesak",
            className: "high"
        };
    }

    if (daysLeft <= 3 || task.duration >= 60) {
        return {
            name: "Sedang",
            className: "medium"
        };
    }

    return {
        name: "Rendah",
        className: "low"
    };
}


/* ============================================
   5. FILTER TUGAS
============================================ */

function filterTasks(taskArray) {
    return taskArray.filter(task => {
        if (currentSubject && task.subject !== currentSubject) {
            return false;
        }

        if (currentFilter === "active") {
            return !task.completed;
        }

        if (currentFilter === "completed") {
            return task.completed;
        }

        if (currentFilter === "overdue") {
            return !task.completed &&
                task.deadline &&
                task.deadline < getToday();
        }

        return true;
    });
}

function updateFilterButtons() {
    document.querySelectorAll(".filter-btn").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.filter === currentFilter
        );
    });
}


/* ============================================
   6. MEMBUAT KARTU TUGAS
============================================ */

function createTaskCard(task) {
    const card = createElement("div", "task-item");

    if (task.completed) {
        card.classList.add("completed");
    }

    const title = createElement("h3", "", task.name);

    const subject = createElement(
        "p",
        "",
        "Mata Pelajaran: " + task.subject
    );

    const deadline = createElement(
        "p",
        "",
        "Deadline: " + formatDate(task.deadline)
    );

    const duration = createElement(
        "p",
        "",
        "Waktu belajar: " + task.duration + " menit"
    );

    card.append(title, subject, deadline, duration);

    if (!task.completed) {
        const priority = getPriority(task);

        const badge = createElement(
            "span",
            "priority " + priority.className,
            priority.name
        );

        card.appendChild(badge);
    }

    const actions = createElement("div", "task-actions");

    const completeButton = createElement(
        "button",
        "complete-btn",
        task.completed ? "Batalkan Selesai" : "Tandai Selesai"
    );

    completeButton.type = "button";

    completeButton.addEventListener("click", () => {
        toggleTask(task.id);
    });

    const deleteButton = createElement(
        "button",
        "delete-btn",
        "Hapus"
    );

    deleteButton.type = "button";

    deleteButton.addEventListener("click", () => {
        deleteTask(task.id);
    });

    actions.append(completeButton, deleteButton);
    card.appendChild(actions);

    return card;
}


/* ============================================
   7. MENAMPILKAN TUGAS
============================================ */

function displayTasks() {
    const filtered = filterTasks(tasks);

    if (taskList) {
        taskList.innerHTML = "";

        if (filtered.length === 0) {
            showEmpty(
                taskList,
                currentSubject
                    ? `Belum ada tugas untuk ${currentSubject}.`
                    : "Tambahkan tugas pertamamu untuk mulai mengatur pekerjaan sekolah."
            );
        } else {
            filtered
                .slice()
                .sort((a, b) => a.deadline.localeCompare(b.deadline))
                .forEach(task => {
                    taskList.appendChild(createTaskCard(task));
                });
        }
    }

    if (allTaskList) {
        allTaskList.innerHTML = "";

        const allFiltered = filterTasks(tasks);

        if (allFiltered.length === 0) {
            showEmpty(
                allTaskList,
                "Belum ada tugas dalam kategori ini."
            );
        } else {
            allFiltered
                .slice()
                .sort((a, b) => a.deadline.localeCompare(b.deadline))
                .forEach(task => {
                    allTaskList.appendChild(createTaskCard(task));
                });
        }
    }

    updateStats();
    updateStatistics();
    displaySubjects();
    renderCalendar();
}


/* ============================================
   8. TAMBAH, SELESAI, HAPUS TUGAS
============================================ */

function toggleTask(taskId) {
    const task = tasks.find(item => item.id === taskId);

    if (!task) return;

    task.completed = !task.completed;

    saveTasks();
    displayTasks();
}

function deleteTask(taskId) {
    const confirmed = confirm("Yakin ingin menghapus tugas ini?");

    if (!confirmed) return;

    tasks = tasks.filter(task => task.id !== taskId);

    saveTasks();
    displayTasks();
}


/* ============================================
   9. STATISTIK DASHBOARD
============================================ */

function updateStats() {
    const active = tasks.filter(task => !task.completed);
    const completed = tasks.filter(task => task.completed);

    const dueToday = active.filter(
        task => task.deadline === getToday()
    );

    if (totalTasks) totalTasks.textContent = active.length;
    if (todayTasks) todayTasks.textContent = dueToday.length;
    if (completedTasks) completedTasks.textContent = completed.length;
}


/* ============================================
   10. MATA PELAJARAN
============================================ */

function displaySubjects() {
    if (!subjectGrid) return;

    subjectGrid.innerHTML = "";

    const subjectData = {};

    tasks.forEach(task => {
        const subject = task.subject.trim();

        if (!subject) return;

        if (!subjectData[subject]) {
            subjectData[subject] = {
                total: 0,
                completed: 0
            };
        }

        subjectData[subject].total++;

        if (task.completed) {
            subjectData[subject].completed++;
        }
    });

    const names = Object.keys(subjectData).sort(
        (a, b) => a.localeCompare(b, "id")
    );

    if (names.length === 0) {
        showEmpty(
            subjectGrid,
            "Tambahkan tugas untuk mulai membuat daftar mata pelajaran."
        );
        return;
    }

    names.forEach(name => {
        const data = subjectData[name];

        const card = createElement("button", "subject-card");
        card.type = "button";

        const title = createElement("h3", "", name);

        const count = createElement(
            "p",
            "",
            `${data.total} tugas · ${data.completed} selesai`
        );

        card.append(title, count);

        card.addEventListener("click", () => {
            currentSubject = name;
            currentFilter = "all";

            updateFilterButtons();

            showPage("allTasks");

            if ($("pageTitle")) {
                $("pageTitle").textContent = name;
            }

            displayTasks();
        });

        subjectGrid.appendChild(card);
    });
}


/* ============================================
   11. NAVIGASI HALAMAN
============================================ */

function openDashboard() {
    currentSubject = null;
    currentFilter = "all";

    updateFilterButtons();
    showPage("dashboard");
    displayTasks();
}

function openAllTasks() {
    currentSubject = null;
    currentFilter = "all";

    updateFilterButtons();
    showPage("allTasks");
    displayTasks();
}

function openSubjects() {
    currentSubject = null;

    showPage("subjects");
    displaySubjects();
}

function openCalendar() {
    showPage("calendar");
    renderCalendar();
}

function openPlanner() {
    showPage("planner");

    if ($("plannerDate")) {
        $("plannerDate").value = plannerDate;
    }

    displayPlanner();
}

function openStatistics() {
    showPage("statistics");
    updateStatistics();
}

function connectNavigation(link, callback) {
    if (!link) return;

    link.addEventListener("click", event => {
        event.preventDefault();
        callback();
    });
}

connectNavigation(navLinks.dashboard, openDashboard);
connectNavigation(navLinks.allTasks, openAllTasks);
connectNavigation(navLinks.subjects, openSubjects);
connectNavigation(navLinks.calendar, openCalendar);
connectNavigation(navLinks.planner, openPlanner);
connectNavigation(navLinks.statistics, openStatistics);


/* ============================================
   12. FILTER BUTTONS
============================================ */

document.querySelectorAll(".filter-btn").forEach(button => {
    button.addEventListener("click", () => {
        currentFilter = button.dataset.filter || "all";

        updateFilterButtons();
        displayTasks();
    });
});


/* ============================================
   13. MODAL TAMBAH TUGAS
============================================ */

function openTaskModal() {
    if (!taskModal) return;

    taskModal.style.display = "flex";

    const nameInput = $("taskName");

    if (nameInput) {
        setTimeout(() => nameInput.focus(), 50);
    }
}

function closeTaskModal() {
    if (taskModal) {
        taskModal.style.display = "none";
    }
}

if (addTaskBtn) {
    addTaskBtn.addEventListener("click", openTaskModal);
}

if (allTasksAddBtn) {
    allTasksAddBtn.addEventListener("click", openTaskModal);
}

if (cancelBtn) {
    cancelBtn.addEventListener("click", closeTaskModal);
}

if (taskModal) {
    taskModal.addEventListener("click", event => {
        if (event.target === taskModal) {
            closeTaskModal();
        }
    });
}

document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        closeTaskModal();
    }
});


/* ============================================
   14. MENYIMPAN TUGAS BARU
============================================ */

if (taskForm) {
    taskForm.addEventListener("submit", event => {
        event.preventDefault();

        const name = $("taskName")?.value.trim();
        const subject = $("taskSubject")?.value.trim();
        const deadline = $("taskDeadline")?.value;
        const duration = Number($("taskDuration")?.value);

        if (!name || !subject || !deadline || duration < 1) {
            alert("Lengkapi semua data tugas dengan benar.");
            return;
        }

        const newTask = {
            id: `task-${Date.now()}-${Math.random().toString(16).slice(2)}`,
            name,
            subject,
            deadline,
            duration,
            completed: false
        };

        tasks.push(newTask);

        saveTasks();
        taskForm.reset();
        closeTaskModal();

        currentSubject = null;
        currentFilter = "all";

        updateFilterButtons();
        displayTasks();

        // Jika sedang di halaman mata pelajaran,
        // kembali ke halaman semua tugas.
        if (pages.subjects && !pages.subjects.classList.contains("hidden")) {
            openAllTasks();
        }
    });
}


/* ============================================
   15. KALENDER
============================================ */

const monthNames = [
    "Januari",
    "Februari",
    "Maret",
    "April",
    "Mei",
    "Juni",
    "Juli",
    "Agustus",
    "September",
    "Oktober",
    "November",
    "Desember"
];

function renderCalendar() {
    const grid = $("calendarGrid");

    if (!grid) return;

    grid.innerHTML = "";

    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();

    if ($("calendarMonth")) {
        $("calendarMonth").textContent =
            `${monthNames[month]} ${year}`;
    }

    const dayNames = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

    dayNames.forEach(day => {
        const heading = createElement(
            "div",
            "calendar-day-name",
            day
        );

        grid.appendChild(heading);
    });

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const previousMonthDays = new Date(year, month, 0).getDate();

    // Tampilkan tanggal dari bulan sebelumnya.
    for (let i = firstDay - 1; i >= 0; i--) {
        const day = previousMonthDays - i;
        const date = new Date(year, month - 1, day);

        createCalendarDay(grid, date, true);
    }

    // Tampilkan tanggal bulan ini.
    for (let day = 1; day <= daysInMonth; day++) {
        const date = new Date(year, month, day);

        createCalendarDay(grid, date, false);
    }

    // Lengkapi baris terakhir kalender.
    const totalCells = firstDay + daysInMonth;
    const remaining = (7 - (totalCells % 7)) % 7;

    for (let day = 1; day <= remaining; day++) {
        const date = new Date(year, month + 1, day);

        createCalendarDay(grid, date, true);
    }

    displayCalendarTasks();
}

function createCalendarDay(grid, date, otherMonth) {
    const dateString = dateToString(date);

    const dayTasks = tasks.filter(
        task => task.deadline === dateString
    );

    const button = createElement(
        "button",
        "calendar-day",
        String(date.getDate())
    );

    button.type = "button";

    if (otherMonth) {
        button.classList.add("other-month");
    }

    if (dateString === getToday()) {
        button.classList.add("today");
    }

    if (dateString === selectedCalendarDate) {
        button.classList.add("selected");
    }

    if (dayTasks.length > 0) {
        const dot = createElement("span", "calendar-dot");
        button.appendChild(dot);
    }

    button.addEventListener("click", () => {
        selectedCalendarDate = dateString;

        // Pindah bulan jika tanggal yang dipilih berasal
        // dari bulan sebelumnya atau berikutnya.
        calendarDate = new Date(
            date.getFullYear(),
            date.getMonth(),
            1
        );

        renderCalendar();
    });

    grid.appendChild(button);
}

function displayCalendarTasks() {
    const container = $("calendarTaskList");

    if (!container) return;

    container.innerHTML = "";

    if ($("selectedDateTitle")) {
        $("selectedDateTitle").textContent =
            formatDate(selectedCalendarDate);
    }

    const selectedTasks = tasks.filter(
        task => task.deadline === selectedCalendarDate
    );

    if (selectedTasks.length === 0) {
        showEmpty(
            container,
            "Tidak ada tugas dengan deadline pada tanggal ini."
        );
        return;
    }

    selectedTasks.forEach(task => {
        const item = createElement("div", "calendar-task");

        const title = createElement("strong", "", task.name);
        const subject = createElement(
            "p",
            "",
            task.subject + (task.completed ? " · Selesai" : " · Belum selesai")
        );

        item.append(title, subject);
        container.appendChild(item);
    });
}

if ($("prevMonthBtn")) {
    $("prevMonthBtn").addEventListener("click", () => {
        calendarDate.setMonth(calendarDate.getMonth() - 1);
        renderCalendar();
    });
}

if ($("nextMonthBtn")) {
    $("nextMonthBtn").addEventListener("click", () => {
        calendarDate.setMonth(calendarDate.getMonth() + 1);
        renderCalendar();
    });
}


/* ============================================
   16. PERENCANA HARIAN
============================================ */

function displayPlanner() {
    const container = $("plannerList");

    if (!container) return;

    container.innerHTML = "";

    const dailyItems = plannerItems
        .filter(item => item.date === plannerDate)
        .sort((a, b) => a.time.localeCompare(b.time));

    if (dailyItems.length === 0) {
        showEmpty(
            container,
            "Belum ada kegiatan. Tambahkan rencana harianmu."
        );
        return;
    }

    dailyItems.forEach(item => {
        const row = createElement("div", "planner-item");

        const time = createElement("time", "", item.time);
        const activity = createElement("p", "", item.activity);

        const deleteButton = createElement(
            "button",
            "",
            "Hapus"
        );

        deleteButton.type = "button";

        deleteButton.addEventListener("click", () => {
            deletePlannerItem(item.id);
        });

        row.append(time, activity, deleteButton);
        container.appendChild(row);
    });
}

function deletePlannerItem(itemId) {
    const confirmed = confirm("Hapus kegiatan ini?");

    if (!confirmed) return;

    plannerItems = plannerItems.filter(
        item => item.id !== itemId
    );

    savePlanner();
    displayPlanner();
}

if ($("plannerDate")) {
    $("plannerDate").value = plannerDate;

    $("plannerDate").addEventListener("change", event => {
        plannerDate = event.target.value || getToday();
        displayPlanner();
    });
}

if ($("plannerForm")) {
    $("plannerForm").addEventListener("submit", event => {
        event.preventDefault();

        const time = $("plannerTime")?.value;
        const activity = $("plannerActivity")?.value.trim();

        if (!time || !activity) {
            alert("Isi waktu dan kegiatan terlebih dahulu.");
            return;
        }

        plannerItems.push({
            id: `plan-${Date.now()}-${Math.random().toString(16).slice(2)}`,
            date: plannerDate,
            time,
            activity
        });

        savePlanner();

        $("plannerForm").reset();

        if ($("plannerDate")) {
            $("plannerDate").value = plannerDate;
        }

        displayPlanner();
    });
}


/* ============================================
   17. STATISTIK LENGKAP
============================================ */

function updateStatistics() {
    const total = tasks.length;

    const completed = tasks.filter(
        task => task.completed
    ).length;

    const percentage = total === 0
        ? 0
        : Math.round((completed / total) * 100);

    if ($("statTotal")) {
        $("statTotal").textContent = total;
    }

    if ($("statCompleted")) {
        $("statCompleted").textContent = completed;
    }

    if ($("statPercentage")) {
        $("statPercentage").textContent = percentage + "%";
    }

    if ($("progressBar")) {
        $("progressBar").style.width = percentage + "%";
    }

    if ($("progressDescription")) {
        $("progressDescription").textContent =
            total === 0
                ? "Belum ada tugas untuk dihitung."
                : `${completed} dari ${total} tugas sudah diselesaikan.`;
    }

    displaySubjectStatistics();
}

function displaySubjectStatistics() {
    const container = $("subjectStatistics");

    if (!container) return;

    container.innerHTML = "";

    const data = {};

    tasks.forEach(task => {
        const subject = task.subject || "Umum";

        if (!data[subject]) {
            data[subject] = {
                total: 0,
                completed: 0
            };
        }

        data[subject].total++;

        if (task.completed) {
            data[subject].completed++;
        }
    });

    const names = Object.keys(data).sort(
        (a, b) => a.localeCompare(b, "id")
    );

    if (names.length === 0) {
        showEmpty(
            container,
            "Statistik mata pelajaran akan muncul setelah kamu menambahkan tugas."
        );
        return;
    }

    names.forEach(name => {
        const item = createElement("div", "subject-stat-row");

        const subjectName = createElement("strong", "", name);

        const detail = createElement(
            "span",
            "",
            `${data[name].completed}/${data[name].total} selesai`
        );

        item.append(subjectName, detail);
        container.appendChild(item);
    });
}


/* ============================================
   18. INISIALISASI APLIKASI
============================================ */

function initializeApp() {
    // Pastikan tanggal planner terisi.
    if ($("plannerDate")) {
        $("plannerDate").value = plannerDate;
    }

    // Pastikan halaman awal adalah Dashboard.
    openDashboard();

    // Siapkan data halaman lain.
    displaySubjects();
    renderCalendar();
    displayPlanner();
    updateStatistics();

    console.log("SiswaFlow berhasil dijalankan!");
}

initializeApp();
