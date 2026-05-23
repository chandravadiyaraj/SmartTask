const API_URL = "http://127.0.0.1:8000";

// Token Helpers
function getToken() {
    return localStorage.getItem("access_token");
}

function setToken(token) {
    localStorage.setItem("access_token", token);
}

function removeToken() {
    localStorage.removeItem("access_token");
}

function isAuthenticated() {
    return !!getToken();
}

// Fetch API Wrapper
async function fetchAPI(endpoint, options = {}) {
    const token = getToken();
    
    // Set default headers
    const headers = {
        "Content-Type": "application/json",
        ...options.headers
    };
    
    if (token) {
        headers["Authorization"] = `Bearer ${token}`;
    }
    
    const config = {
        ...options,
        headers
    };
    
    if (options.body && typeof options.body === "object") {
        config.body = JSON.stringify(options.body);
    }
    
    try {
        const response = await fetch(`${API_URL}${endpoint}`, config);
        
        // Handle unauthorized (expired/invalid token)
        if (response.status === 401) {
            // Check if we are on auth pages
            const isAuthPage = window.location.pathname.includes("login.html") || 
                               window.location.pathname.includes("register.html") ||
                               window.location.pathname.includes("index.html") ||
                               window.location.pathname === "/" ||
                               window.location.pathname.endsWith("/");
                               
            if (!isAuthPage) {
                removeToken();
                showToast("Your session has expired. Please login again.", "error");
                setTimeout(() => {
                    window.location.href = "login.html";
                }, 2000);
                throw new Error("Unauthorized");
            }
        }
        
        // Handle custom delete output or standard JSON
        if (response.status === 204) {
            return { success: true };
        }
        
        const data = await response.json();
        
        if (!response.ok) {
            const errorMessage = data.detail || "Something went wrong";
            throw new Error(errorMessage);
        }
        
        return data;
    } catch (error) {
        console.error("API Error:", error);
        throw error;
    }
}

// Toast Notifications System
function showToast(message, type = "success") {
    // Create toast container if not exists
    let container = document.getElementById("toast-container");
    if (!container) {
        container = document.createElement("div");
        container.id = "toast-container";
        container.className = "toast-container";
        document.body.appendChild(container);
    }
    
    // Create toast element
    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    
    // Icon selection
    let iconClass = "fas fa-check-circle";
    if (type === "error") iconClass = "fas fa-exclamation-circle";
    if (type === "info") iconClass = "fas fa-info-circle";
    
    toast.innerHTML = `
        <i class="${iconClass}"></i>
        <div>${message}</div>
    `;
    
    container.appendChild(toast);
    
    // Show animation
    setTimeout(() => {
        toast.classList.add("show");
    }, 10);
    
    // Hide and remove
    setTimeout(() => {
        toast.classList.remove("show");
        setTimeout(() => {
            toast.remove();
        }, 300);
    }, 4000);
}

// Route Guard
function checkAuthGuard() {
    const isAuthPage = window.location.pathname.includes("login.html") || 
                       window.location.pathname.includes("register.html");
                       
    const isLandingPage = window.location.pathname.endsWith("index.html") || 
                          window.location.pathname === "/" ||
                          window.location.pathname.endsWith("/");
                          
    if (!isAuthenticated() && !isAuthPage && !isLandingPage) {
        window.location.href = "login.html";
    } else if (isAuthenticated() && isAuthPage) {
        window.location.href = "dashboard.html";
    }
}

// Format Date helper
function formatDate(dateStr) {
    if (!dateStr) return "No due date";
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

// Set up guard on load
document.addEventListener("DOMContentLoaded", () => {
    checkAuthGuard();
    
    // Setup Logout Handler if button exists
    const logoutBtn = document.getElementById("logout-btn");
    if (logoutBtn) {
        logoutBtn.addEventListener("click", (e) => {
            e.preventDefault();
            removeToken();
            showToast("Logged out successfully!", "success");
            setTimeout(() => {
                window.location.href = "index.html";
            }, 1000);
        });
    }
});
