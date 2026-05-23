let allTasks = [];
let currentEditId = null;

document.addEventListener("DOMContentLoaded", () => {
    if (isAuthenticated()) {
        loadTasks();
        setupEventListeners();
    }
});

function setupEventListeners() {
    // Search input event with debounce
    const searchInput = document.getElementById("search-input");
    if (searchInput) {
        let debounceTimer;
        searchInput.addEventListener("input", () => {
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(() => {
                loadTasks();
            }, 300);
        });
    }

    // Filter selects
    const statusFilter = document.getElementById("status-filter");
    if (statusFilter) {
        statusFilter.addEventListener("change", loadTasks);
    }

    const priorityFilter = document.getElementById("priority-filter");
    if (priorityFilter) {
        priorityFilter.addEventListener("change", loadTasks);
    }

    // Modal Add Trigger
    const addTaskBtn = document.getElementById("add-task-btn");
    const taskModal = document.getElementById("task-modal");
    const closeModalBtn = document.getElementById("close-modal-btn");
    const cancelModalBtn = document.getElementById("cancel-modal-btn");
    const taskForm = document.getElementById("task-form");

    if (addTaskBtn && taskModal) {
        addTaskBtn.addEventListener("click", () => {
            currentEditId = null;
            document.getElementById("modal-title").innerText = "Add New Task";
            taskForm.reset();
            // Default date to tomorrow
            const tomorrow = new Date();
            tomorrow.setDate(tomorrow.getDate() + 1);
            document.getElementById("task-due-date").value = tomorrow.toISOString().split("T")[0];
            
            taskModal.classList.add("active");
        });
    }

    const hideModal = () => {
        if (taskModal) {
            taskModal.classList.remove("active");
            taskForm.reset();
        }
    };

    if (closeModalBtn) closeModalBtn.addEventListener("click", hideModal);
    if (cancelModalBtn) cancelModalBtn.addEventListener("click", hideModal);

    // Save Task Form Submission
    if (taskForm) {
        taskForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            
            const title = document.getElementById("task-title-input").value;
            const description = document.getElementById("task-desc-input").value;
            const priority = document.getElementById("task-priority-input").value;
            const due_date = document.getElementById("task-due-date").value || null;
            const status = document.getElementById("task-status-input") ? document.getElementById("task-status-input").value : "pending";
            
            const submitBtn = taskForm.querySelector("button[type='submit']");
            
            try {
                submitBtn.disabled = true;
                submitBtn.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> Saving...';
                
                if (currentEditId) {
                    // Update task
                    await fetchAPI(`/api/tasks/${currentEditId}`, {
                        method: "PUT",
                        body: { title, description, priority, due_date, status }
                    });
                    showToast("Task updated successfully!", "success");
                } else {
                    // Create task
                    await fetchAPI("/api/tasks", {
                        method: "POST",
                        body: { title, description, priority, due_date }
                    });
                    showToast("Task created successfully!", "success");
                }
                
                hideModal();
                loadTasks();
            } catch (err) {
                showToast(err.message || "Failed to save task", "error");
            } finally {
                submitBtn.disabled = false;
                submitBtn.innerHTML = "Save Task";
            }
        });
    }
}

async function loadTasks() {
    const listElement = document.getElementById("tasks-list");
    if (!listElement) return;
    
    const searchVal = document.getElementById("search-input").value;
    const statusVal = document.getElementById("status-filter").value;
    const priorityVal = document.getElementById("priority-filter").value;
    
    // Construct Query String
    const params = [];
    if (searchVal) params.push(`search=${encodeURIComponent(searchVal)}`);
    if (statusVal) params.push(`status=${encodeURIComponent(statusVal)}`);
    if (priorityVal) params.push(`priority=${encodeURIComponent(priorityVal)}`);
    
    const queryStr = params.length > 0 ? `?${params.join("&")}` : "";
    
    try {
        listElement.innerHTML = `
            <div style="text-align:center; padding:50px;">
                <i class="fas fa-circle-notch fa-spin fa-2x" style="color:var(--accent-primary)"></i>
                <p style="margin-top:15px; color:var(--text-secondary)">Loading tasks...</p>
            </div>
        `;
        
        allTasks = await fetchAPI(`/api/tasks${queryStr}`);
        renderTasks(allTasks);
    } catch (err) {
        showToast("Error loading tasks list", "error");
        listElement.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon" style="color:#ef4444;"><i class="fas fa-exclamation-triangle"></i></div>
                <p>Could not retrieve task list.</p>
                <button onclick="loadTasks()" class="btn btn-secondary btn-sm mt-10">Retry</button>
            </div>
        `;
    }
}

function renderTasks(tasks) {
    const listElement = document.getElementById("tasks-list");
    if (!listElement) return;
    
    if (tasks.length === 0) {
        listElement.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon"><i class="fas fa-clipboard-list"></i></div>
                <h3>No tasks match your criteria</h3>
                <p>Try resetting filters or search query, or add a new task!</p>
            </div>
        `;
        return;
    }
    
    listElement.innerHTML = tasks.map(task => {
        const isCompleted = task.status === "completed";
        const priorityBadgeClass = `badge-${task.priority}`;
        const formattedDate = formatDate(task.due_date);
        
        // Calculate Overdue status
        const isOverdue = task.status === "pending" && task.due_date && new Date(task.due_date) < new Date().setHours(0,0,0,0);
        const overdueHtml = isOverdue ? `<span class="meta-overdue"><i class="fas fa-exclamation-triangle"></i> Overdue</span>` : '';
        
        return `
            <div class="task-card ${isCompleted ? 'completed' : ''}" id="task-card-${task.id}">
                <div class="task-left">
                    <label class="checkbox-container" style="margin-bottom:0; align-self: flex-start;">
                        <input type="checkbox" ${isCompleted ? 'checked' : ''} onchange="toggleTaskStatus(${task.id}, this)">
                        <span class="checkmark"></span>
                    </label>
                    <div class="task-details">
                        <div class="task-title">${escapeHTML(task.title)}</div>
                        <div class="task-desc">${task.description ? escapeHTML(task.description) : '<em>No description provided.</em>'}</div>
                        <div class="task-meta">
                            <span class="badge ${priorityBadgeClass}">${task.priority}</span>
                            <span><i class="far fa-calendar"></i> ${formattedDate}</span>
                            ${overdueHtml}
                        </div>
                    </div>
                </div>
                <div class="task-right">
                    <div class="task-actions">
                        <button onclick="openEditModal(${task.id})" class="task-btn task-btn-edit" title="Edit Task">
                            <i class="far fa-edit"></i>
                        </button>
                        <button onclick="deleteTask(${task.id})" class="task-btn task-btn-delete" title="Delete Task">
                            <i class="far fa-trash-alt"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
    }).join("");
}

// Inline toggle completion
async function toggleTaskStatus(id, checkbox) {
    const isChecked = checkbox.checked;
    const taskCard = document.getElementById(`task-card-${id}`);
    const newStatus = isChecked ? "completed" : "pending";
    
    try {
        if (taskCard) {
            if (isChecked) {
                taskCard.classList.add("completed");
            } else {
                taskCard.classList.remove("completed");
            }
        }
        
        await fetchAPI(`/api/tasks/${id}`, {
            method: "PUT",
            body: { status: newStatus }
        });
        
        showToast(`Task marked as ${newStatus}`, "success");
        // Reload list to apply ordering and status filters
        setTimeout(() => loadTasks(), 300);
    } catch (err) {
        showToast("Error updating task status", "error");
        // Revert UI check
        checkbox.checked = !isChecked;
        if (taskCard) {
            taskCard.classList.toggle("completed");
        }
    }
}

// Open edit modal
async function openEditModal(id) {
    const task = allTasks.find(t => t.id === id);
    if (!task) return;
    
    currentEditId = id;
    document.getElementById("modal-title").innerText = "Edit Task";
    
    document.getElementById("task-title-input").value = task.title;
    document.getElementById("task-desc-input").value = task.description || "";
    document.getElementById("task-priority-input").value = task.priority;
    document.getElementById("task-due-date").value = task.due_date || "";
    
    // Inject Status Select for editing (since it doesn't show during creation)
    let statusGroup = document.getElementById("status-group");
    if (!statusGroup) {
        statusGroup = document.createElement("div");
        statusGroup.className = "form-group";
        statusGroup.id = "status-group";
        statusGroup.innerHTML = `
            <label class="form-label">Status</label>
            <select class="form-input filter-select" id="task-status-input" style="width:100%;">
                <option value="pending">Pending</option>
                <option value="completed">Completed</option>
            </select>
        `;
        // Insert before due-date group
        const dueDateGroup = document.getElementById("due-date-group");
        dueDateGroup.parentNode.insertBefore(statusGroup, dueDateGroup);
    }
    
    document.getElementById("task-status-input").value = task.status;
    
    const taskModal = document.getElementById("task-modal");
    if (taskModal) {
        taskModal.classList.add("active");
    }
}

// Delete task
async function deleteTask(id) {
    if (confirm("Are you sure you want to delete this task? This cannot be undone.")) {
        try {
            await fetchAPI(`/api/tasks/${id}`, {
                method: "DELETE"
            });
            showToast("Task deleted successfully", "success");
            loadTasks();
        } catch (err) {
            showToast("Error deleting task", "error");
        }
    }
}

// Helper to escape HTML tags
function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, 
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag] || tag)
    );
}

// Expose functions globally to window context
window.toggleTaskStatus = toggleTaskStatus;
window.openEditModal = openEditModal;
window.deleteTask = deleteTask;
