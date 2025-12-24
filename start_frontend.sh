#!/bin/bash
echo "Starting F5 Load Balancer Configuration - Frontend Server"
cd frontend
if [ ! -d "node_modules" ]; then
    echo "Installing dependencies..."
    npm install
fi
echo "Starting React development server..."
npm start

