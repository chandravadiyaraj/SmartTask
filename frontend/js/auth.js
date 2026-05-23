document.addEventListener("DOMContentLoaded", () => {
    // Login Form Handler
    const loginForm = document.getElementById("login-form");
    if (loginForm) {
        loginForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const email = document.getElementById("email").value;
            const password = document.getElementById("password").value;
            const submitBtn = loginForm.querySelector("button[type='submit']");
            
            try {
                submitBtn.disabled = true;
                submitBtn.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> Logging in...';
                
                const data = await fetchAPI("/api/auth/login", {
                    method: "POST",
                    body: { email, password }
                });
                
                setToken(data.access_token);
                showToast("Welcome back! Loading your dashboard...", "success");
                
                setTimeout(() => {
                    window.location.href = "dashboard.html";
                }, 1000);
            } catch (err) {
                showToast(err.message || "Login failed", "error");
                submitBtn.disabled = false;
                submitBtn.innerHTML = "Sign In";
            }
        });
    }

    // Register Form Handler
    const registerForm = document.getElementById("register-form");
    if (registerForm) {
        registerForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const name = document.getElementById("name").value;
            const email = document.getElementById("email").value;
            const password = document.getElementById("password").value;
            const confirmPassword = document.getElementById("confirm-password").value;
            const submitBtn = registerForm.querySelector("button[type='submit']");
            
            if (password !== confirmPassword) {
                showToast("Passwords do not match!", "error");
                return;
            }
            
            try {
                submitBtn.disabled = true;
                submitBtn.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> Creating Account...';
                
                await fetchAPI("/api/auth/register", {
                    method: "POST",
                    body: { name, email, password }
                });
                
                showToast("Registration successful! Redirecting to login...", "success");
                
                setTimeout(() => {
                    window.location.href = "login.html";
                }, 1500);
            } catch (err) {
                showToast(err.message || "Registration failed", "error");
                submitBtn.disabled = false;
                submitBtn.innerHTML = "Create Account";
            }
        });
    }
    
    // Greeting header update
    updateNavigationProfile();
});

async function updateNavigationProfile() {
    if (isAuthenticated()) {
        const navProfile = document.getElementById("nav-profile-link");
        if (navProfile) {
            try {
                const user = await fetchAPI("/api/auth/profile");
                navProfile.innerHTML = `<i class="fas fa-user-circle"></i> ${user.name}`;
            } catch (err) {
                console.error("Nav profile load error:", err);
            }
        }
    }
}
