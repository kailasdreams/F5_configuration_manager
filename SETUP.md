# F5 Load Balancer Configuration Web Application - Setup Guide

## Quick Start

### Prerequisites

1. **Python 3.8+** - [Download Python](https://www.python.org/downloads/)
2. **Node.js 16+** - [Download Node.js](https://nodejs.org/)
3. **F5 Device** with iControl REST API enabled
4. **Network Access** to F5 device(s)

### Step 1: Backend Setup

1. Navigate to the backend directory:
```bash
cd backend
```

2. Create a virtual environment (recommended):
```bash
python -m venv venv
```

3. Activate the virtual environment:
   - **Windows:**
     ```bash
     venv\Scripts\activate
     ```
   - **Linux/Mac:**
     ```bash
     source venv/bin/activate
     ```

4. Install Python dependencies:
```bash
pip install -r requirements.txt
```

5. (Optional) Create `.env` file from example:
```bash
copy .env.example .env  # Windows
cp .env.example .env    # Linux/Mac
```

6. Start the Flask backend server:
```bash
python app.py
```

The backend API will be available at `http://localhost:5000`

### Step 2: Frontend Setup

1. Open a new terminal and navigate to the frontend directory:
```bash
cd frontend
```

2. Install Node.js dependencies:
```bash
npm install
```

3. Start the React development server:
```bash
npm start
```

The frontend application will open at `http://localhost:3000`

## Configuration

### F5 Device Connection

1. Access the web application at `http://localhost:3000`
2. Navigate to the "Devices" tab
3. Click "Add Device" and provide:
   - **Device ID**: Unique identifier (e.g., "F5-Primary")
   - **Host**: F5 device IP address or hostname
   - **Username**: F5 administrator username
   - **Password**: F5 administrator password
   - **Verify SSL**: Check if using valid SSL certificates

### F5 iControl REST API Requirements

Ensure your F5 device has:
- iControl REST API enabled
- User account with appropriate permissions (Administrator or custom role with LTM access)
- Network connectivity from your machine to the F5 device
- HTTPS access (port 443) to the F5 management interface

## Usage Examples

### Creating a VIP

1. Go to "VIPs" tab
2. Select a device
3. Click "Create VIP"
4. Fill in:
   - Name: `my-vip`
   - Destination: `10.1.1.100:80`
   - Protocol: `TCP`
   - Pool: (optional) Select existing pool

### Creating a Pool

1. Go to "Pools" tab
2. Select a device
3. Click "Create Pool"
4. Fill in:
   - Name: `my-pool`
   - Load Balancing Method: `round-robin`
   - Add members (IP:Port pairs)

### Creating an iRule

1. Go to "iRules" tab
2. Select a device
3. Click "Create iRule"
4. Enter name and TCL code:
```tcl
when HTTP_REQUEST {
    if { [HTTP::uri] starts_with "/app1" } {
        pool pool_app1
    }
}
```

## Troubleshooting

### Connection Issues

- **"Connection failed"**: Verify F5 device IP, credentials, and network connectivity
- **"SSL Certificate Error"**: Enable "Verify SSL Certificate" or ensure valid certificates
- **"Authentication failed"**: Check username/password and user permissions

### API Errors

- **"Device not found"**: Ensure device is added in Devices tab
- **"Invalid configuration"**: Check F5 API documentation for required parameters
- **"Resource already exists"**: Use unique names for VIPs, pools, and iRules

### Development Issues

- **Backend not starting**: Check if port 5000 is available
- **Frontend not starting**: Check if port 3000 is available
- **CORS errors**: Ensure backend CORS is enabled (already configured)

## Security Considerations

1. **Credentials**: Never commit credentials to version control
2. **HTTPS**: Use HTTPS in production environments
3. **Authentication**: Implement user authentication for the web application
4. **Network**: Restrict access to the application in production
5. **SSL Verification**: Enable SSL verification for production F5 connections

## Production Deployment

For production deployment:

1. Set `FLASK_DEBUG=False` in backend `.env`
2. Build React frontend: `cd frontend && npm run build`
3. Serve frontend build with a web server (nginx, Apache)
4. Use a production WSGI server for Flask (gunicorn, uWSGI)
5. Implement proper authentication and authorization
6. Use environment variables for all sensitive configuration
7. Enable HTTPS/TLS for all connections

## Support

For F5-specific issues, refer to:
- [F5 iControl REST API Documentation](https://clouddocs.f5.com/api/icontrol-rest/)
- [F5 DevCentral](https://devcentral.f5.com/)

