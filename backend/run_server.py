import subprocess
import time
import sys
import os

os.chdir(r"C:\Users\BAT.PC\Desktop\AI Code Review Platform\backend")
sys.path.insert(0, ".")

proc = subprocess.Popen(
    [r"C:\Users\BAT.PC\Desktop\AI Code Review Platform\backend\venv\Scripts\python.exe", "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8000"],
    cwd=r"C:\Users\BAT.PC\Desktop\AI Code Review Platform\backend",
)

print(f"Server started PID: {proc.pid}")
time.sleep(4)
print("Server ready on http://127.0.0.1:8000")

# Keep alive for 300 seconds
for i in range(60):
    time.sleep(5)
    if proc.poll() is not None:
        print(f"Server exited with code {proc.returncode}")
        break
print("Shutting down")
proc.terminate()
