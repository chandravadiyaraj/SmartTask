document.addEventListener("DOMContentLoaded", () => {
    if (isAuthenticated()) {
        loadUserProfile();
        setupProfileEventListeners();
    }
});

async function loadUserProfile() {
    try {
        const user = await fetchAPI("/api/auth/profile");
        document.getElementById("profile-name").value = user.name;
        document.getElementById("profile-email").value = user.email;
        
        // Update sidebar card
        document.getElementById("profile-card-name").innerText = user.name;
        document.getElementById("profile-card-email").innerText = user.email;
        
        // Render avatar initials
        const initials = user.name.split(" ").map(n => n[0]).join("").toUpperCase();
        document.getElementById("profile-avatar").innerText = initials.substring(0, 2) || "U";
        
        // Load counts for stats summary
        const stats = await fetchAPI("/api/dashboard/stats");
        document.getElementById("stats-total").innerText = stats.total_tasks;
        document.getElementById("stats-completed").innerText = stats.completed_tasks;
        document.getElementById("stats-pending").innerText = stats.pending_tasks;
    } catch (err) {
        showToast("Error loading profile details", "error");
        console.error(err);
    }
}

function setupProfileEventListeners() {
    const profileForm = document.getElementById("profile-form");
    if (profileForm) {
        profileForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            
            const name = document.getElementById("profile-name").value;
            const currentPassword = document.getElementById("current-password").value;
            const newPassword = document.getElementById("new-password").value;
            const confirmPassword = document.getElementById("confirm-password").value;
            
            const submitBtn = profileForm.querySelector("button[type='submit']");
            
            const body = { name };
            
            if (newPassword || currentPassword || confirmPassword) {
                if (!currentPassword) {
                    showToast("Current password is required to change password", "error");
                    return;
                }
                if (newPassword !== confirmPassword) {
                    showToast("New passwords do not match!", "error");
                    return;
                }
                if (newPassword.length < 6) {
                    showToast("New password must be at least 6 characters long", "error");
                    return;
                }
                body.current_password = currentPassword;
                body.new_password = newPassword;
            }
            
            try {
                submitBtn.disabled = true;
                submitBtn.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> Saving...';
                
                const updatedUser = await fetchAPI("/api/auth/profile", {
                    method: "PUT",
                    body
                });
                
                showToast("Profile updated successfully!", "success");
                
                // Clear password fields
                document.getElementById("current-password").value = "";
                document.getElementById("new-password").value = "";
                document.getElementById("confirm-password").value = "";
                
                // Refresh profile fields
                loadUserProfile();
                
                // Update nav bar greeting
                const navProfile = document.getElementById("nav-profile-link");
                if (navProfile) {
                    navProfile.innerHTML = `<i class="fas fa-user-circle"></i> ${updatedUser.name}`;
                }
            } catch (err) {
                showToast(err.message || "Failed to update profile", "error");
            } finally {
                submitBtn.disabled = false;
                submitBtn.innerHTML = "Save Changes";
            }
        });
    }
}
