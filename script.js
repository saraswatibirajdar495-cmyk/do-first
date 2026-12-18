        document.addEventListener("DOMContentLoaded", function () {
            const $ = (id) => document.getElementById(id);
            const htmlEl = document.documentElement;
            const makeId = () => (typeof crypto !== "undefined" && crypto.randomUUID)
                ? crypto.randomUUID()
                : Date.now().toString(36) + Math.random().toString(36).slice(2);

            const CATEGORIES = ["food", "snacks", "travel", "college", "shopping", "entertainment", "bills", "medical", "other"];
            let currentView = "overview";

            // =====================================================
            // THEME SWITCHING (persisted in localStorage: dofirstTheme)
            // =====================================================
            function applyTheme(theme) {
                const isLight = theme === "light";
                htmlEl.classList.toggle("light", isLight);
                htmlEl.classList.toggle("dark", !isLight);
                localStorage.setItem("dofirstTheme", theme);
                if (currentView === "reports") renderCharts();
            }

            const savedTheme = localStorage.getItem("dofirstTheme") || "dark";
            applyTheme(savedTheme);

            document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
                btn.addEventListener("click", () => {
                    const next = htmlEl.classList.contains("light") ? "dark" : "light";
                    applyTheme(next);
                    showToast(next === "light" ? "Switched to Minimalist Light" : "Switched to Obsidian Dark");
                });
            });

            // =====================================================
            // TOASTS & HELPERS
            // =====================================================
            function showToast(message) {
                const container = $("toastContainer");
                const toast = document.createElement("div");
                toast.className = "toast-item glass-card-strong px-4 py-2.5 rounded-xl text-xs font-semibold text-theme-primary pointer-events-auto";
                toast.textContent = message;
                container.appendChild(toast);
                setTimeout(() => {
                    toast.classList.add("out");
                    setTimeout(() => toast.remove(), 240);
                }, 2600);
            }

            function rupees(value) {
                return "₹" + Number(value || 0).toLocaleString("en-IN", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2
                });
            }

            function greeting() {
                const h = new Date().getHours();
                if (h < 12) return "morning";
                if (h < 18) return "afternoon";
                return "evening";
            }

            $("dateLabel").textContent = new Date().toLocaleDateString("en-IN", {
                weekday: "short", month: "short", day: "numeric", year: "numeric"
            });

            // =====================================================
            // WELCOME SPLASH ANIMATION
            // =====================================================
            const welcomeSplash = $("welcomeSplash");
            let splashDismissed = false;
            function dismissSplash() {
                if (splashDismissed) return;
                splashDismissed = true;
                welcomeSplash.classList.add("splash-exit");
                setTimeout(() => {
                    welcomeSplash.hidden = true;
                    const savedName = localStorage.getItem("username");
                    if (savedName) {
                        showDashboard(savedName);
                    } else {
                        $("loginPage").hidden = false;
                    }
                }, 520);
            }
            $("skipSplashBtn").addEventListener("click", dismissSplash);
            setTimeout(dismissSplash, 1750);

            // =====================================================
            // LOGIN & NAVIGATION
            // =====================================================
            function updateHeaderTitle() {
                const name = localStorage.getItem("username") || "there";
                const map = {
                    overview: `Good ${greeting()}, ${name}`,
                    tasks: "My Tasks",
                    expenses: "Expenses",
                    reports: "Reports"
                };
                $("welcomeMessage").textContent = map[currentView] || map.overview;
            }

            function showDashboard(name) {
                $("loginPage").hidden = true;
                $("dashboardPage").hidden = false;
                $("profileAvatar").textContent = name.charAt(0).toUpperCase();
                updateHeaderTitle();
                renderAll();
            }

            $("loginForm").addEventListener("submit", (e) => {
                e.preventDefault();
                const name = $("username").value.trim();
                if (!name) {
                    $("loginError").textContent = "Please enter your name.";
                    $("username").focus();
                    return;
                }
                $("loginError").textContent = "";
                localStorage.setItem("username", name);

                // Brief personalized animated greeting transition
                $("greetingOverlayText").textContent = `Welcome, ${name}`;
                $("loginGreetingOverlay").classList.add("show");
                setTimeout(() => {
                    showDashboard(name);
                    $("loginGreetingOverlay").classList.remove("show");
                }, 850);
            });

            function handleLogout() {
                localStorage.removeItem("username");
                $("dashboardPage").hidden = true;
                $("loginPage").hidden = false;
                $("loginForm").reset();
                $("username").focus();
            }
            $("logoutBtn").addEventListener("click", handleLogout);
            $("logoutBtnMobile").addEventListener("click", handleLogout);

            const navLinks = document.querySelectorAll("[data-view]");
            const views = {
                overview: $("overviewView"),
                tasks: $("tasksView"),
                expenses: $("expensesView"),
                reports: $("reportsView")
            };

            function switchView(view) {
                currentView = view;
                navLinks.forEach((l) => l.classList.toggle("active", l.dataset.view === view));
                Object.keys(views).forEach((k) => {
                    const el = views[k];
                    if (k === view) {
                        el.hidden = false;
                        el.classList.remove("view-enter");
                        void el.offsetWidth;
                        el.classList.add("view-enter");
                    } else {
                        el.hidden = true;
                    }
                });
                updateHeaderTitle();
                if (view === "reports") setTimeout(renderCharts, 40);
            }

            navLinks.forEach((link) => {
                link.addEventListener("click", (e) => {
                    e.preventDefault();
                    switchView(link.dataset.view);
                });
            });
            document.querySelectorAll("[data-jump]").forEach((btn) => {
                btn.addEventListener("click", () => switchView(btn.dataset.jump));
            });

            // =====================================================
            // TASKS (localStorage: dofirstTasks)
            // =====================================================
            const DEFAULT_TASKS = [
                { id: makeId(), title: "Review weekly goals", time: "9:00 AM", priority: "High", completed: false },
                { id: makeId(), title: "Finish project proposal", time: "11:30 AM", priority: "High", completed: false },
                { id: makeId(), title: "Grocery shopping", time: "5:30 PM", priority: "Medium", completed: false }
            ];

            let tasks = (() => {
                try {
                    const raw = localStorage.getItem("dofirstTasks") || localStorage.getItem("dayflowTasks");
                    if (raw) return JSON.parse(raw);
                } catch (e) {}
                localStorage.setItem("dofirstTasks", JSON.stringify(DEFAULT_TASKS));
                return DEFAULT_TASKS.slice();
            })();
            let taskFilter = "all";

            function saveTasks() {
                localStorage.setItem("dofirstTasks", JSON.stringify(tasks));
            }

            function createTaskRow(task) {
                const row = document.createElement("div");
                row.className = "flex items-center gap-3 p-3.5 rounded-2xl bg-chip border border-theme transition-all";

                const cb = document.createElement("input");
                cb.type = "checkbox";
                cb.checked = task.completed;
                cb.className = "task-check";
                cb.addEventListener("change", () => {
                    task.completed = cb.checked;
                    saveTasks();
                    renderTasks();
                });

                const info = document.createElement("div");
                info.className = "flex-1 min-w-0";
                const title = document.createElement("div");
                title.className = `text-sm font-semibold truncate ${task.completed ? "line-through text-theme-muted" : "text-theme-primary"}`;
                title.textContent = task.title;

                const meta = document.createElement("div");
                meta.className = "flex items-center gap-2 mt-1 text-[10px] font-semibold text-theme-muted";
                meta.innerHTML = `<span class="px-2 py-0.5 rounded-full border border-theme">${task.priority}</span><span>${task.time || "Today"}</span>`;
                info.append(title, meta);

                const del = document.createElement("button");
                del.type = "button";
                del.setAttribute("aria-label", "Delete task");
                del.className = "w-9 h-9 rounded-lg flex items-center justify-center text-theme-muted hover:text-rose-500 cursor-pointer shrink-0";
                del.innerHTML = `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;
                del.addEventListener("click", () => {
                    row.classList.add("task-removing");
                    setTimeout(() => {
                        tasks = tasks.filter((t) => t.id !== task.id);
                        saveTasks();
                        renderTasks();
                        showToast("Task deleted");
                    }, 220);
                });

                row.append(cb, info, del);
                return row;
            }

            function renderTasks() {
                const ovList = $("overviewTaskList");
                const fullList = $("fullTaskList");
                ovList.textContent = "";
                fullList.textContent = "";

                $("sidebarTaskBadge").textContent = tasks.filter((t) => !t.completed).length;

                if (!tasks.length) {
                    ovList.innerHTML = `<p class="text-xs text-theme-muted py-6 text-center">No tasks yet.</p>`;
                } else {
                    tasks.slice(0, 5).forEach((t) => ovList.appendChild(createTaskRow(t)));
                }

                const filtered = tasks.filter((t) => {
                    if (taskFilter === "active") return !t.completed;
                    if (taskFilter === "completed") return t.completed;
                    return true;
                });

                if (!filtered.length) {
                    fullList.innerHTML = `<p class="text-sm text-theme-muted py-6 text-center">No tasks in this view.</p>`;
                } else {
                    filtered.forEach((t) => fullList.appendChild(createTaskRow(t)));
                }

                const total = tasks.length;
                const done = tasks.filter((t) => t.completed).length;
                const pct = total ? Math.round((done / total) * 100) : 0;
                $("tasksDoneCount").textContent = done;
                $("tasksTotalCount").textContent = total;
                $("focusPercent").textContent = `${pct}%`;
                $("focusCountLabel").textContent = `${done} of ${total} done`;
                $("focusRingCircle").style.strokeDashoffset = (2 * Math.PI * 56) * (1 - pct / 100);
                $("focusMotivation").textContent = pct === 100 && total > 0
                    ? "All priorities completed! Great flow."
                    : pct > 0 ? "Momentum looks strong. Keep going!" : "Complete your first task to start the ring.";

                // Style task filter pills
                document.querySelectorAll(".task-filter-btn").forEach((b) => {
                    const active = b.dataset.filter === taskFilter;
                    b.style.background = active ? "var(--nav-active-bg)" : "var(--surface-chip)";
                    b.style.color = active ? "var(--nav-active-text)" : "var(--text-muted)";
                    b.style.border = active ? "1px solid var(--nav-active-border)" : "1px solid var(--divider)";
                });
            }

            $("quickTaskForm").addEventListener("submit", (e) => {
                e.preventDefault();
                const title = $("quickTaskInput").value.trim();
                if (!title) return;
                tasks.unshift({ id: makeId(), title, time: "Today", priority: "Medium", completed: false });
                saveTasks();
                $("quickTaskInput").value = "";
                renderTasks();
                showToast("Task added");
            });

            $("fullTaskForm").addEventListener("submit", (e) => {
                e.preventDefault();
                const title = $("taskTitleInput").value.trim();
                if (!title) return;
                tasks.unshift({
                    id: makeId(),
                    title,
                    time: $("taskTimeInput").value.trim() || "Today",
                    priority: $("taskPriorityInput").value,
                    completed: false
                });
                saveTasks();
                $("fullTaskForm").reset();
                $("taskPriorityInput").value = "Medium";
                renderTasks();
                showToast("Task added");
            });

            document.querySelectorAll(".task-filter-btn").forEach((btn) => {
                btn.addEventListener("click", () => {
                    taskFilter = btn.dataset.filter;
                    renderTasks();
                });
            });

            // =====================================================
            // TRANSACTIONS (auto-migrates legacy DayFlow keys)
            // =====================================================
            function migrateTransactions() {
                const key = "dofirstTransactions";
                const existing = localStorage.getItem(key);
                if (existing) {
                    try { return JSON.parse(existing); } catch (e) {}
                }
                const legacy = JSON.parse(
                    localStorage.getItem("dayflowTransactions") ||
                    localStorage.getItem("dayflowMoneyEntries") ||
                    "[]"
                );
                const migrated = legacy.map((entry) => ({
                    id: entry.id || makeId(),
                    type: entry.type,
                    category: entry.category || "other",
                    amount: Number(entry.amount) || 0,
                    note: entry.note || "",
                    date: entry.date || new Date().toISOString()
                }));
                localStorage.setItem(key, JSON.stringify(migrated));
                return migrated;
            }

            let transactions = migrateTransactions();
            function saveTransactions() {
                localStorage.setItem("dofirstTransactions", JSON.stringify(transactions));
            }

            function computeFinancials() {
                let income = 0, expenses = 0, savings = 0, daily = 0, monthly = 0;
                const cats = {};
                CATEGORIES.forEach((c) => { cats[c] = 0; });
                const todayKey = new Date().toISOString().slice(0, 10);
                const monthKey = todayKey.slice(0, 7);

                transactions.forEach((e) => {
                    const amt = Number(e.amount) || 0;
                    if (e.type === "income") income += amt;
                    if (e.type === "saving") savings += amt;
                    if (e.type === "expense") {
                        expenses += amt;
                        const k = cats[e.category] !== undefined ? e.category : "other";
                        cats[k] += amt;
                        const dk = String(e.date).slice(0, 10);
                        if (dk === todayKey) daily += amt;
                        if (dk.slice(0, 7) === monthKey) monthly += amt;
                    }
                });
                return { income, expenses, savings, remaining: income - expenses, daily, monthly, cats };
            }

            function setMoney(id, v) { if ($(id)) $(id).textContent = rupees(v); }

            function renderFinancials() {
                const f = computeFinancials();
                setMoney("totalIncome", f.income);
                setMoney("totalExpenses", f.expenses);
                setMoney("amountSaved", f.savings);
                setMoney("remainingBalance", f.remaining);
                setMoney("foodTotal", f.cats.food);
                setMoney("snacksTotal", f.cats.snacks);
                setMoney("dailySpending", f.daily);
                setMoney("monthlySpending", f.monthly);
                setMoney("expenseIncome", f.income);
                setMoney("expenseSpent", f.expenses);
                setMoney("expenseSaved", f.savings);
                setMoney("expenseRemaining", f.remaining);
                setMoney("reportIncome", f.income);
                setMoney("reportSpent", f.expenses);
                setMoney("reportSaved", f.savings);
                setMoney("reportRemaining", f.remaining);

                const grid = $("categoryBreakdownGrid");
                grid.textContent = "";
                CATEGORIES.forEach((cat) => {
                    const val = f.cats[cat] || 0;
                    const pct = f.expenses > 0 ? Math.round((val / f.expenses) * 100) : 0;
                    const card = document.createElement("div");
                    card.className = "p-4 rounded-2xl bg-chip border border-theme";
                    const label = cat.charAt(0).toUpperCase() + cat.slice(1);
                    card.innerHTML = `
                        <div class="flex items-center justify-between text-xs font-semibold text-theme-secondary mb-1">
                            <span>${label}</span><span class="text-theme-muted">${pct}%</span>
                        </div>
                        <div class="font-display text-base font-bold text-theme-primary">${rupees(val)}</div>
                    `;
                    grid.appendChild(card);
                });

                const list = $("entryList");
                list.textContent = "";
                if (!transactions.length) {
                    list.innerHTML = `<p class="text-sm text-theme-muted py-6 text-center">No entries yet.</p>`;
                    return;
                }
                transactions.slice().reverse().forEach((entry) => {
                    const row = document.createElement("div");
                    row.className = "flex items-center justify-between gap-3 py-3.5";
                    const label = entry.type === "expense"
                        ? entry.category.charAt(0).toUpperCase() + entry.category.slice(1)
                        : entry.type.charAt(0).toUpperCase() + entry.type.slice(1);
                    const sign = entry.type === "expense" ? "−" : "+";

                    const left = document.createElement("div");
                    left.className = "min-w-0";
                    left.innerHTML = `<div class="text-sm font-semibold text-theme-primary truncate">${label}</div><div class="text-xs text-theme-muted truncate"></div>`;
                    left.querySelector(".text-theme-muted").textContent = entry.note || "No note";

                    const right = document.createElement("div");
                    right.className = "flex items-center gap-2 shrink-0";
                    const amt = document.createElement("strong");
                    amt.className = "font-display text-sm text-theme-primary";
                    amt.textContent = `${sign}${rupees(entry.amount)}`;

                    const del = document.createElement("button");
                    del.type = "button";
                    del.setAttribute("aria-label", "Delete entry");
                    del.className = "w-8 h-8 rounded-lg flex items-center justify-center text-theme-muted hover:text-rose-500 cursor-pointer";
                    del.innerHTML = `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;
                    del.addEventListener("click", () => {
                        transactions = transactions.filter((t) => t.id !== entry.id);
                        saveTransactions();
                        renderFinancials();
                        if (currentView === "reports") renderCharts();
                        showToast("Entry removed");
                    });

                    right.append(amt, del);
                    row.append(left, right);
                    list.appendChild(row);
                });
            }

            $("entryType").addEventListener("change", () => {
                $("expenseCategory").disabled = $("entryType").value !== "expense";
            });
            $("entryType").dispatchEvent(new Event("change"));

            $("expenseForm").addEventListener("submit", (e) => {
                e.preventDefault();
                const amount = Number($("entryAmount").value);
                if (!amount || amount <= 0) return;
                transactions.push({
                    id: makeId(),
                    type: $("entryType").value,
                    category: $("entryType").value === "expense" ? $("expenseCategory").value : "other",
                    amount,
                    note: $("entryNote").value.trim(),
                    date: new Date().toISOString()
                });
                saveTransactions();
                $("expenseForm").reset();
                $("entryType").value = "expense";
                $("entryType").dispatchEvent(new Event("change"));
                renderFinancials();
                if (currentView === "reports") renderCharts();
                showToast(`Saved ${rupees(amount)}`);
            });

            // =====================================================
            // CHARTS (THEME-AWARE CHART.JS)
            // =====================================================
            let comparisonChart = null;
            let categoryChart = null;

            function renderCharts() {
                if (typeof Chart === "undefined") return;
                const isLight = htmlEl.classList.contains("light");
                const f = computeFinancials();
                const textColor = isLight ? "#0D0D0D" : "#94a3b8";
                const gridColor = isLight ? "rgba(15,27,39,0.08)" : "rgba(255,255,255,0.07)";

                const barColors = isLight
                    ? ["#0F1B27", "#BFAFAF", "#0D0D0D", "#D9D9D9"]
                    : ["#10b981", "#f43f5e", "#06b6d4", "#6366f1"];

                if (comparisonChart) comparisonChart.destroy();
                comparisonChart = new Chart($("comparisonChart").getContext("2d"), {
                    type: "bar",
                    data: {
                        labels: ["Income", "Expenses", "Savings", "Remaining"],
                        datasets: [{
                            data: [f.income, f.expenses, f.savings, Math.max(0, f.remaining)],
                            backgroundColor: barColors,
                            borderRadius: 10
                        }]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: { legend: { display: false } },
                        scales: {
                            y: { ticks: { color: textColor }, grid: { color: gridColor } },
                            x: { ticks: { color: textColor }, grid: { display: false } }
                        }
                    }
                });

                const labels = [], vals = [];
                CATEGORIES.forEach((c) => {
                    if (f.cats[c] > 0) {
                        labels.push(c.charAt(0).toUpperCase() + c.slice(1));
                        vals.push(f.cats[c]);
                    }
                });
                const donutPalette = isLight
                    ? ["#0F1B27", "#BFAFAF", "#0D0D0D", "#D9D9D9", "#475569", "#8c7d7d"]
                    : ["#10b981", "#06b6d4", "#6366f1", "#f59e0b", "#f43f5e", "#a78bfa"];

                if (categoryChart) categoryChart.destroy();
                categoryChart = new Chart($("categoryDonutChart").getContext("2d"), {
                    type: "doughnut",
                    data: {
                        labels: labels.length ? labels : ["No Expenses"],
                        datasets: [{
                            data: vals.length ? vals : [1],
                            backgroundColor: vals.length ? donutPalette : [gridColor],
                            borderWidth: 0
                        }]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        cutout: "66%",
                        plugins: {
                            legend: { position: "bottom", labels: { color: textColor, boxWidth: 10 } }
                        }
                    }
                });
            }

            // Export CSV & JSON
            function downloadFile(content, filename, mime) {
                const a = document.createElement("a");
                a.href = URL.createObjectURL(new Blob([content], { type: mime }));
                a.download = filename;
                a.click();
                URL.revokeObjectURL(a.href);
            }
            $("exportJsonBtn").addEventListener("click", () => {
                downloadFile(JSON.stringify({ tasks, transactions }, null, 2), "do-first-backup.json", "application/json");
                showToast("Exported do-first-backup.json");
            });
            $("exportCsvBtn").addEventListener("click", () => {
                const rows = [["Date", "Type", "Category", "Amount", "Note"]];
                transactions.forEach((t) => {
                    rows.push([String(t.date).slice(0, 10), t.type, t.category, t.amount, `"${String(t.note || "").replace(/"/g, '""')}"`]);
                });
                downloadFile(rows.map((r) => r.join(",")).join("\n"), "do-first-transactions.csv", "text/csv");
                showToast("Exported do-first-transactions.csv");
            });

            function renderAll() {
                renderTasks();
                renderFinancials();
            }

            renderAll();
        });