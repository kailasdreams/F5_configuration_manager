#!/bin/bash
echo "Starting F5 Load Balancer Configuration - Backend Server"
cd backend
if [ ! -d "venv" ]; then
    echo "Creating virtual environment..."
    python3 -m venv venv
fi
source venv/bin/activate
echo "Installing dependencies..."
pip install -r requirements.txt
echo "Starting Flask server..."
python app.py

