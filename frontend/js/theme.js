// Theme Management (Default Dark Mode)
function initTheme() {
    const savedTheme = localStorage.getItem("theme") || "dark";
    document.documentElement.setAttribute("data-theme", savedTheme);
    updateThemeIcon(savedTheme);
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute("data-theme") || "dark";
    const nextTheme = currentTheme === "dark" ? "light" : "dark";
    
    document.documentElement.setAttribute("data-theme", nextTheme);
    localStorage.setItem("theme", nextTheme);
    updateThemeIcon(nextTheme);
}

function updateThemeIcon(theme) {
    const themeIcon = document.getElementById("theme-toggle-icon");
    if (themeIcon) {
        if (theme === "dark") {
            themeIcon.className = "fas fa-sun";
        } else {
            themeIcon.className = "fas fa-moon";
        }
    }
}

// Initialise theme
initTheme();

document.addEventListener("DOMContentLoaded", () => {
    // Re-check icon on DOM load
    const savedTheme = document.documentElement.getAttribute("data-theme") || "dark";
    updateThemeIcon(savedTheme);
    
    const themeBtn = document.getElementById("theme-toggle-btn");
    if (themeBtn) {
        themeBtn.addEventListener("click", (e) => {
            e.preventDefault();
            toggleTheme();
        });
    }
});
