"""
Flask REST API for F5 Load Balancer Configuration
"""
from flask import Flask, request, jsonify
from flask_cors import CORS
from f5_client import F5Client
from config import FLASK_HOST, FLASK_PORT, FLASK_DEBUG, API_PREFIX
import json

app = Flask(__name__)
CORS(app)  # Enable CORS for frontend

# In-memory storage for device connections (in production, use database)
devices = {}

@app.route(f'{API_PREFIX}/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({'status': 'healthy', 'devices_connected': len(devices)})

@app.route(f'{API_PREFIX}/devices', methods=['POST'])
def add_device():
    """Add F5 device connection"""
    try:
        data = request.json
        device_id = data.get('device_id') or data.get('host')
        host = data.get('host')
        username = data.get('username')
        password = data.get('password')
        verify_ssl = data.get('verify_ssl', False)
        
        if not all([device_id, host, username, password]):
            return jsonify({'error': 'Missing required fields: device_id, host, username, password'}), 400
        
        # Test connection
        client = F5Client(host, username, password, verify_ssl)
        test_result = client.test_connection()
        
        if not test_result.get('success'):
            return jsonify({'error': f'Connection failed: {test_result.get("error")}'}), 400
        
        # Store device connection
        devices[device_id] = {
            'host': host,
            'username': username,
            'password': password,
            'verify_ssl': verify_ssl,
            'version': test_result.get('version', 'Unknown')
        }
        
        return jsonify({
            'success': True,
            'device_id': device_id,
            'version': test_result.get('version'),
            'message': 'Device connected successfully'
        }), 201
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route(f'{API_PREFIX}/devices', methods=['GET'])
def list_devices():
    """List all connected devices"""
    device_list = []
    for device_id, device_info in devices.items():
        device_list.append({
            'device_id': device_id,
            'host': device_info['host'],
            'version': device_info.get('version', 'Unknown')
        })
    return jsonify({'devices': device_list})

@app.route(f'{API_PREFIX}/devices/<device_id>', methods=['DELETE'])
def remove_device(device_id):
    """Remove device connection"""
    if device_id in devices:
        del devices[device_id]
        return jsonify({'success': True, 'message': 'Device removed'})
    return jsonify({'error': 'Device not found'}), 404

def get_client(device_id):
    """Get F5 client for device"""
    if device_id not in devices:
        raise ValueError(f'Device {device_id} not found')
    
    device = devices[device_id]
    return F5Client(
        device['host'],
        device['username'],
        device['password'],
        device['verify_ssl']
    )

# VIP Endpoints
@app.route(f'{API_PREFIX}/vip', methods=['POST'])
def create_vip():
    """Create VIP"""
    try:
        data = request.json
        device_id = data.get('device_id')
        
        if not device_id:
            return jsonify({'error': 'device_id is required'}), 400
        
        client = get_client(device_id)
        result = client.create_vip(
            name=data.get('name'),
            destination=data.get('destination'),
            pool=data.get('pool'),
            profiles=data.get('profiles', []),
            irules=data.get('irules', []),
            ipProtocol=data.get('ipProtocol', 'tcp'),
            source=data.get('source', '0.0.0.0/0'),
            description=data.get('description'),
            vipType=data.get('vipType', 'standard'),
            enabled=data.get('enabled', True),
            persistenceProfile=data.get('persistenceProfile'),
            connectionLimit=data.get('connectionLimit'),
            rateLimit=data.get('rateLimit'),
            securityPolicy=data.get('securityPolicy'),
            vlans=data.get('vlans'),
            autoLastHop=data.get('autoLastHop', 'default'),
            addressTranslation=data.get('addressTranslation', True),
            portTranslation=data.get('portTranslation', True),
            sourceAddressTranslation=data.get('sourceAddressTranslation')
        )
        
        return jsonify({'success': True, 'data': result}), 201
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route(f'{API_PREFIX}/vip/<device_id>', methods=['GET'])
def list_vips(device_id):
    """List VIPs for device"""
    try:
        client = get_client(device_id)
        result = client.get_vips()
        vips = result.get('items', [])
        return jsonify({'vips': vips})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route(f'{API_PREFIX}/vip/<device_id>/<path:vip_name>', methods=['GET'])
def get_vip(device_id, vip_name):
    """Get VIP details"""
    try:
        client = get_client(device_id)
        # URL decode the VIP name if needed
        from urllib.parse import unquote
        vip_name = unquote(vip_name)
        result = client.get_vip(vip_name)
        return jsonify({'vip': result})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route(f'{API_PREFIX}/vip/<device_id>/<path:vip_name>', methods=['DELETE'])
def delete_vip(device_id, vip_name):
    """Delete VIP"""
    try:
        client = get_client(device_id)
        # URL decode the VIP name if needed
        from urllib.parse import unquote
        vip_name = unquote(vip_name)
        result = client.delete_vip(vip_name)
        return jsonify({'success': True, 'message': 'VIP deleted'})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# Pool Endpoints
@app.route(f'{API_PREFIX}/pool', methods=['POST'])
def create_pool():
    """Create Pool"""
    try:
        data = request.json
        device_id = data.get('device_id')
        
        if not device_id:
            return jsonify({'error': 'device_id is required'}), 400
        
        client = get_client(device_id)
        result = client.create_pool(
            name=data.get('name'),
            members=data.get('members', []),
            lb_method=data.get('lb_method', 'round-robin'),
            monitors=data.get('monitors', [])
        )
        
        return jsonify({'success': True, 'data': result}), 201
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route(f'{API_PREFIX}/pool/<device_id>', methods=['GET'])
def list_pools(device_id):
    """List Pools for device"""
    try:
        client = get_client(device_id)
        result = client.get_pools()
        pools = result.get('items', [])
        return jsonify({'pools': pools})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route(f'{API_PREFIX}/pool/<device_id>/<pool_name>', methods=['GET'])
def get_pool(device_id, pool_name):
    """Get Pool details"""
    try:
        client = get_client(device_id)
        result = client.get_pool(pool_name)
        return jsonify({'pool': result})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route(f'{API_PREFIX}/pool/<device_id>/<pool_name>', methods=['DELETE'])
def delete_pool(device_id, pool_name):
    """Delete Pool"""
    try:
        client = get_client(device_id)
        result = client.delete_pool(pool_name)
        return jsonify({'success': True, 'message': 'Pool deleted'})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# SSL Profile Endpoints
@app.route(f'{API_PREFIX}/ssl', methods=['POST'])
def create_ssl_profile():
    """Create SSL Profile"""
    try:
        data = request.json
        device_id = data.get('device_id')
        profile_type = data.get('type', 'client')  # client or server
        
        if not device_id:
            return jsonify({'error': 'device_id is required'}), 400
        
        client = get_client(device_id)
        
        if profile_type == 'client':
            result = client.create_ssl_client_profile(
                name=data.get('name'),
                cert_key_chain=data.get('cert_key_chain')
            )
        else:
            result = client.create_ssl_server_profile(
                name=data.get('name')
            )
        
        return jsonify({'success': True, 'data': result}), 201
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route(f'{API_PREFIX}/ssl/<device_id>', methods=['GET'])
def list_ssl_profiles(device_id):
    """List SSL profiles for device"""
    try:
        client = get_client(device_id)
        result = client.get_ssl_profiles()
        return jsonify({'profiles': result})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# iRule Endpoints
@app.route(f'{API_PREFIX}/irule', methods=['POST'])
def create_irule():
    """Create iRule"""
    try:
        data = request.json
        device_id = data.get('device_id')
        
        if not device_id:
            return jsonify({'error': 'device_id is required'}), 400
        
        client = get_client(device_id)
        result = client.create_irule(
            name=data.get('name'),
            rule_content=data.get('rule_content')
        )
        
        return jsonify({'success': True, 'data': result}), 201
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route(f'{API_PREFIX}/irule/<device_id>', methods=['GET'])
def list_irules(device_id):
    """List iRules for device"""
    try:
        client = get_client(device_id)
        result = client.get_irules()
        irules = result.get('items', [])
        return jsonify({'irules': irules})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route(f'{API_PREFIX}/irule/<device_id>/<irule_name>', methods=['GET'])
def get_irule(device_id, irule_name):
    """Get iRule details"""
    try:
        client = get_client(device_id)
        result = client.get_irule(irule_name)
        return jsonify({'irule': result})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route(f'{API_PREFIX}/irule/<device_id>/<irule_name>', methods=['DELETE'])
def delete_irule(device_id, irule_name):
    """Delete iRule"""
    try:
        client = get_client(device_id)
        result = client.delete_irule(irule_name)
        return jsonify({'success': True, 'message': 'iRule deleted'})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# Monitor Endpoints
@app.route(f'{API_PREFIX}/monitor/<device_id>', methods=['GET'])
def list_monitors(device_id):
    """List monitors for device"""
    try:
        client = get_client(device_id)
        result = client.get_monitors()
        monitors = result.get('items', [])
        return jsonify({'monitors': monitors})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# Node Endpoints
@app.route(f'{API_PREFIX}/node/<device_id>', methods=['GET'])
def list_nodes(device_id):
    """List nodes for device"""
    try:
        client = get_client(device_id)
        result = client.get_nodes()
        nodes = result.get('items', [])
        return jsonify({'nodes': nodes})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    print(f"Starting F5 Load Balancer Configuration API on {FLASK_HOST}:{FLASK_PORT}")
    app.run(host=FLASK_HOST, port=FLASK_PORT, debug=FLASK_DEBUG)

