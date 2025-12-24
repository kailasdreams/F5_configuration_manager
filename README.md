# F5 Load Balancer Configuration Web Application

A modern web application for configuring F5 Load Balancer devices, including VIP (Virtual IP), Pool, SSL profiles, and iRules management.

## Features

- **VIP Configuration**: Create and manage Virtual IP addresses with associated pools and profiles
- **Pool Management**: Configure load balancing pools with members, health monitors, and load balancing methods
- **SSL Profile Management**: Create and manage SSL client/server profiles
- **iRule Management**: Create, edit, and apply iRules to virtual servers
- **Multi-Device Support**: Connect to multiple F5 devices and manage configurations
- **Modern UI**: Responsive web interface built with React

## Architecture

- **Frontend**: React with Material-UI components
- **Backend**: Python Flask REST API
- **F5 Integration**: iControl REST API

## Prerequisites

- Python 3.8+
- Node.js 16+
- F5 device with iControl REST API enabled
- Network access to F5 device(s)

## Quick Start

### Option 1: Using Startup Scripts (Recommended)

**Windows:**
```bash
# Terminal 1 - Start Backend
start_backend.bat

# Terminal 2 - Start Frontend
start_frontend.bat
```

**Linux/Mac:**
```bash
# Terminal 1 - Start Backend
chmod +x start_backend.sh
./start_backend.sh

# Terminal 2 - Start Frontend
chmod +x start_frontend.sh
./start_frontend.sh
```

### Option 2: Manual Setup

**Backend Setup:**
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

**Frontend Setup:**
```bash
cd frontend
npm install
npm start
```

The application will be available at `http://localhost:3000` (frontend) and `http://localhost:5000` (backend API).

## Configuration

1. Start both backend and frontend servers (see Quick Start above)
2. Access the application at `http://localhost:3000`
3. Navigate to the "Devices" tab and add F5 device connections
4. Provide your F5 device credentials:
   - Device ID (unique identifier)
   - Host (IP address or hostname)
   - Username and Password
   - SSL verification preference

## Usage

1. **Connect to F5 Device**: Add device credentials (IP, username, password)
2. **Create VIP**: Configure virtual IP with IP address, port, and pool
3. **Create Pool**: Add pool members and configure load balancing method
4. **Configure SSL**: Create SSL profiles and attach to VIPs
5. **Manage iRules**: Create and apply iRules to virtual servers

## API Endpoints

- `POST /api/devices` - Add F5 device connection
- `GET /api/devices` - List all connected devices
- `POST /api/vip` - Create VIP
- `GET /api/vip/:device` - List VIPs for device
- `POST /api/pool` - Create pool
- `GET /api/pool/:device` - List pools for device
- `POST /api/ssl` - Create SSL profile
- `POST /api/irule` - Create iRule

## Security Notes

- Store credentials securely (consider using environment variables)
- Use HTTPS in production
- Implement proper authentication and authorization

