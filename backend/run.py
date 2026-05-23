import uvicorn
import os
import sys

# Add the backend folder to python search path
current_dir = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, current_dir)

if __name__ == "__main__":
    print("Starting Smart Task Management API...")
    uvicorn.run("app.main:app", host="127.0.0.1", port=8000, reload=True)
