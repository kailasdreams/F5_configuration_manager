@echo off
echo Starting F5 Load Balancer Configuration - Frontend Server
cd frontend
if not exist node_modules (
    echo Installing dependencies...
    call npm install
)
echo Starting React development server...
call npm start

