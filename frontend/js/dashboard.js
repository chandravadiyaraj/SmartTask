let completionChart = null;

document.addEventListener("DOMContentLoaded", () => {
    if (isAuthenticated()) {
        loadDashboardData();
    }
});

async function loadDashboardData() {
    try {
        // Fetch dashboard stats
        const stats = await fetchAPI("/api/dashboard/stats");
        
        // Update DOM values
        document.getElementById("stat-total").innerText = stats.total_tasks;
        document.getElementById("stat-completed").innerText = stats.completed_tasks;
        document.getElementById("stat-pending").innerText = stats.pending_tasks;
        document.getElementById("stat-overdue").innerText = stats.overdue_tasks;
        document.getElementById("completion-rate-text").innerText = `${stats.completion_rate}%`;
        
        // Update circular completion chart
        renderCompletionChart(stats.completed_tasks, stats.pending_tasks);
        
        // Fetch and display recent tasks
        await loadRecentTasks();
    } catch (err) {
        showToast("Failed to load dashboard metrics", "error");
        console.error(err);
    }
}

function renderCompletionChart(completed, pending) {
    const ctx = document.getElementById("completionChart");
    if (!ctx) return;
    
    if (completionChart) {
        completionChart.destroy();
    }
    
    const isDark = document.documentElement.getAttribute("data-theme") !== "light";
    const completedColor = '#10b981';
    const pendingColor = '#f59e0b';
    const emptyColor = isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)';
    const textAndLegendColor = isDark ? '#94a3b8' : '#475569';
    const border = isDark ? '#0f172a' : '#ffffff';
    
    if (completed === 0 && pending === 0) {
        completionChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['No Tasks'],
                datasets: [{
                    data: [1],
                    backgroundColor: [emptyColor],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '80%',
                plugins: {
                    legend: { display: false },
                    tooltip: { enabled: false }
                }
            }
        });
        return;
    }
    
    completionChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Completed', 'Pending'],
            datasets: [{
                data: [completed, pending],
                backgroundColor: [completedColor, pendingColor],
                borderColor: border,
                borderWidth: 2,
                hoverOffset: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '75%',
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        color: textAndLegendColor,
                        font: { family: 'Outfit', size: 12, weight: '500' },
                        padding: 15
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return ` ${context.label}: ${context.raw} Tasks`;
                        }
                    }
                }
            }
        }
    });
}

async function loadRecentTasks() {
    const listElement = document.getElementById("recent-tasks-list");
    if (!listElement) return;
    
    try {
        const tasks = await fetchAPI("/api/tasks");
        
        // Take maximum 4 tasks
        const recentTasks = tasks.slice(0, 4);
        
        if (recentTasks.length === 0) {
            listElement.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon"><i class="fas fa-tasks"></i></div>
                    <p>No tasks yet. Create one to get started!</p>
                    <a href="tasks.html" class="btn btn-primary btn-sm mt-20">Create Task</a>
                </div>
            `;
            return;
        }
        
        listElement.innerHTML = recentTasks.map(task => {
            const isCompleted = task.status === "completed";
            const priorityBadgeClass = `badge-${task.priority}`;
            const formattedDate = formatDate(task.due_date);
            
            // Check if overdue (pending and date is in past)
            const isOverdue = task.status === "pending" && task.due_date && new Date(task.due_date) < new Date().setHours(0,0,0,0);
            const overdueHtml = isOverdue ? `<span class="meta-overdue"><i class="fas fa-exclamation-triangle"></i> Overdue</span>` : '';
            
            return `
                <div class="task-card ${isCompleted ? 'completed' : ''}" id="task-${task.id}">
                    <div class="task-left">
                        <label class="checkbox-container" style="margin-bottom:0;">
                            <input type="checkbox" ${isCompleted ? 'checked' : ''} onchange="toggleTaskStatusDashboard(${task.id}, this)">
                            <span class="checkmark"></span>
                        </label>
                        <div class="task-details">
                            <div class="task-title">${escapeHTML(task.title)}</div>
                            <div class="task-meta">
                                <span class="badge ${priorityBadgeClass}">${task.priority}</span>
                                <span><i class="far fa-calendar"></i> ${formattedDate}</span>
                                ${overdueHtml}
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }).join("");
    } catch (err) {
        console.error("Error loading recent tasks:", err);
        listElement.innerHTML = `<p style="color:var(--text-muted); text-align:center; padding:20px;">Could not load tasks.</p>`;
    }
}

// Inline toggler for dashboard
async function toggleTaskStatusDashboard(id, checkbox) {
    const isChecked = checkbox.checked;
    const taskCard = document.getElementById(`task-${id}`);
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
        
        // Reload dashboard stats and chart
        const stats = await fetchAPI("/api/dashboard/stats");
        document.getElementById("stat-total").innerText = stats.total_tasks;
        document.getElementById("stat-completed").innerText = stats.completed_tasks;
        document.getElementById("stat-pending").innerText = stats.pending_tasks;
        document.getElementById("stat-overdue").innerText = stats.overdue_tasks;
        document.getElementById("completion-rate-text").innerText = `${stats.completion_rate}%`;
        
        renderCompletionChart(stats.completed_tasks, stats.pending_tasks);
    } catch (err) {
        showToast("Error updating task status", "error");
        // Revert UI check
        checkbox.checked = !isChecked;
        if (taskCard) {
            taskCard.classList.toggle("completed");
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

// Expose status toggle function to window context
window.toggleTaskStatusDashboard = toggleTaskStatusDashboard;
