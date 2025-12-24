"""
Configuration file for F5 Load Balancer Web Application
"""
import os
from dotenv import load_dotenv

load_dotenv()

# Flask Configuration
FLASK_HOST = os.getenv('FLASK_HOST', '0.0.0.0')
FLASK_PORT = int(os.getenv('FLASK_PORT', 5000))
FLASK_DEBUG = os.getenv('FLASK_DEBUG', 'True').lower() == 'true'

# F5 Default Configuration (can be overridden per device)
F5_DEFAULT_TIMEOUT = int(os.getenv('F5_DEFAULT_TIMEOUT', 30))
F5_VERIFY_SSL = os.getenv('F5_VERIFY_SSL', 'False').lower() == 'true'

# API Configuration
API_PREFIX = '/api'

# Supported F5 Versions
SUPPORTED_F5_VERSIONS = ['12.0', '13.0', '14.0', '15.0', '16.0', '17.0']

