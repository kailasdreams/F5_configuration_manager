@echo off
echo Starting F5 Load Balancer Configuration - Backend Server
cd backend
if not exist venv (
    echo Creating virtual environment...
    python -m venv venv
)
call venv\Scripts\activate
echo Installing dependencies...
pip install -r requirements.txt
echo Starting Flask server...
python app.py
pause

