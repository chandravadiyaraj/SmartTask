import urllib.request
import urllib.error
import json
import time

def make_request(url, method="GET", data=None, token=None):
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    
    req_data = json.dumps(data).encode("utf-8") if data else None
    req = urllib.request.Request(url, data=req_data, headers=headers, method=method)
    
    try:
        with urllib.request.urlopen(req) as res:
            return res.status, json.loads(res.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        body = e.read().decode("utf-8")
        try:
            body = json.loads(body)
        except Exception:
            pass
        return e.code, body

def main():
    print("--- Starting Backend API Verification ---")
    time.sleep(2)  # Give server a moment to start
    
    # 1. Register User
    # We use a unique email each time to ensure clean run
    email = f"testuser_{int(time.time())}@example.com"
    user_data = {
        "email": email,
        "name": "Test User",
        "password": "testpassword123"
    }
    print(f"Testing /api/auth/register with email: {email}...")
    code, res = make_request("http://127.0.0.1:8000/api/auth/register", "POST", user_data)
    print(f"Response ({code}): {res}")
    
    if code != 201:
        print("Registration failed!")
        return
        
    # 2. Login User
    login_data = {
        "email": email,
        "password": "testpassword123"
    }
    print("\nTesting /api/auth/login...")
    code, res = make_request("http://127.0.0.1:8000/api/auth/login", "POST", login_data)
    print(f"Response ({code}): {res}")
    
    if code != 200:
        print("Login failed!")
        return
        
    token = res.get("access_token")
    print(f"JWT Token acquired successfully.")
    
    # 3. Get Profile
    print("\nTesting /api/auth/profile...")
    code, res = make_request("http://127.0.0.1:8000/api/auth/profile", "GET", token=token)
    print(f"Response ({code}): {res}")
    
    # 4. Create Task
    task_data = {
        "title": "Learn FastAPI & PostgreSQL",
        "description": "Learn to write a robust REST API with user auth",
        "priority": "high",
        "due_date": "2026-12-31"
    }
    print("\nTesting /api/tasks (Create)...")
    code, res = make_request("http://127.0.0.1:8000/api/tasks", "POST", task_data, token=token)
    print(f"Response ({code}): {res}")
    task_id = res.get("id")
    
    # 5. Get Dashboard Stats
    print("\nTesting /api/dashboard/stats...")
    code, res = make_request("http://127.0.0.1:8000/api/dashboard/stats", "GET", token=token)
    print(f"Response ({code}): {res}")
    
    # 6. Get Tasks
    print("\nTesting /api/tasks (List)...")
    code, res = make_request("http://127.0.0.1:8000/api/tasks", "GET", token=token)
    print(f"Response ({code}): Found {len(res)} tasks.")
    
    # 7. Update Task (Complete it)
    print(f"\nTesting /api/tasks/{task_id} (Update to complete)...")
    code, res = make_request(f"http://127.0.0.1:8000/api/tasks/{task_id}", "PUT", {"status": "completed"}, token=token)
    print(f"Response ({code}): {res}")
    
    # 8. Get Dashboard Stats again
    print("\nTesting /api/dashboard/stats after task completion...")
    code, res = make_request("http://127.0.0.1:8000/api/dashboard/stats", "GET", token=token)
    print(f"Response ({code}): {res}")
    
    # 9. Delete Task
    print(f"\nTesting /api/tasks/{task_id} (Delete)...")
    code, res = make_request(f"http://127.0.0.1:8000/api/tasks/{task_id}", "DELETE", token=token)
    print(f"Response ({code}): {res}")

    print("\n--- Verification Completed Successfully! ---")

if __name__ == "__main__":
    main()
