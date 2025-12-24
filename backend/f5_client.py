"""
F5 iControl REST API Client
Handles all interactions with F5 Load Balancer devices
"""
import requests
from requests.auth import HTTPBasicAuth
import urllib3

# Disable SSL warnings for self-signed certificates
urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)

class F5Client:
    """Client for interacting with F5 iControl REST API"""
    
    @staticmethod
    def _format_name_for_url(name):
        """
        Convert F5 partition path to URL format
        /Common/name -> ~Common~name
        /Partition/name -> ~Partition~name
        """
        if name.startswith('/'):
            # Replace / with ~ for F5 URL format
            return name.replace('/', '~').lstrip('~')
        return name
    
    @staticmethod
    def _normalize_name(name, default_partition='/Common'):
        """
        Normalize resource name to handle partition prefix correctly
        Removes duplicate partition prefixes if present
        Handles names like: Testing, /Common/Testing, /Common/Common/Testing
        """
        if not name:
            return name
        
        # Remove any leading/trailing whitespace
        name = name.strip()
        
        # If name already starts with /, it's a full path
        if name.startswith('/'):
            # Split by / and filter out empty strings
            parts = [p for p in name.split('/') if p]
            
            # Check for duplicate partition prefix (e.g., /Common/Common/Testing)
            if len(parts) >= 2 and parts[0] == parts[1]:
                # Remove duplicate: /Common/Common/Testing -> /Common/Testing
                return '/' + '/'.join(parts[1:])
            
            # If it's already a valid path like /Common/Testing, return as-is
            if len(parts) >= 2:
                return '/' + '/'.join(parts)
            
            # If it's just /Common or /, add default partition
            if len(parts) == 1:
                return f'{default_partition}/{parts[0]}'
            
            return name
        
        # If name doesn't start with /, add default partition
        # But first check if it already contains Common/ or similar
        if '/' in name and not name.startswith('/'):
            # Name like "Common/Testing" - add leading /
            return '/' + name
        
        # Simple name like "Testing" - add partition prefix
        return f'{default_partition}/{name}'
    
    def __init__(self, host, username, password, verify_ssl=False):
        """
        Initialize F5 client
        
        Args:
            host: F5 device IP or hostname
            username: F5 username
            password: F5 password
            verify_ssl: Whether to verify SSL certificates
        """
        self.host = host.rstrip('/')
        self.username = username
        self.password = password
        self.verify_ssl = verify_ssl
        self.base_url = f"https://{self.host}/mgmt/tm"
        self.auth = HTTPBasicAuth(username, password)
        self.session = requests.Session()
        self.session.auth = self.auth
        self.session.verify = verify_ssl
        
    def _make_request(self, method, endpoint, data=None, params=None):
        """
        Make HTTP request to F5 API
        
        Args:
            method: HTTP method (GET, POST, PUT, DELETE)
            endpoint: API endpoint (relative to base_url)
            data: Request body data
            params: Query parameters
            
        Returns:
            Response object
        """
        url = f"{self.base_url}/{endpoint.lstrip('/')}"
        headers = {'Content-Type': 'application/json'}
        
        try:
            if method.upper() == 'GET':
                response = self.session.get(url, headers=headers, params=params, timeout=30)
            elif method.upper() == 'POST':
                response = self.session.post(url, headers=headers, json=data, timeout=30)
            elif method.upper() == 'PUT':
                response = self.session.put(url, headers=headers, json=data, timeout=30)
            elif method.upper() == 'DELETE':
                response = self.session.delete(url, headers=headers, timeout=30)
            else:
                raise ValueError(f"Unsupported HTTP method: {method}")
            
            response.raise_for_status()
            return response.json() if response.content else {}
        except requests.exceptions.RequestException as e:
            error_msg = str(e)
            if hasattr(e.response, 'text'):
                try:
                    error_data = e.response.json()
                    error_msg = error_data.get('message', error_msg)
                except:
                    error_msg = e.response.text or error_msg
            raise Exception(f"F5 API Error: {error_msg}")
    
    def test_connection(self):
        """Test connection to F5 device"""
        try:
            # Try to get system info as a simple connection test
            response = self._make_request('GET', '/sys/version')
            # F5 API returns version in nested structure
            version = 'Unknown'
            if 'entries' in response:
                entries = response['entries']
                for key in entries:
                    entry = entries[key]
                    if 'nestedStats' in entry and 'entries' in entry['nestedStats']:
                        nested = entry['nestedStats']['entries']
                        if 'version' in nested and 'description' in nested['version']:
                            version = nested['version']['description']
                            break
            return {
                'success': True,
                'version': version
            }
        except Exception as e:
            return {'success': False, 'error': str(e)}
    
    # VIP (Virtual Server) Methods
    def create_vip(self, name, destination, pool=None, profiles=None, irules=None, **kwargs):
        """
        Create a Virtual IP (Virtual Server)
        
        Args:
            name: VIP name
            destination: Destination IP:port (e.g., "10.1.1.100:80")
            pool: Pool name to attach
            profiles: List of profile names
            irules: List of iRule names
            **kwargs: Additional VIP parameters
        """
        # Ensure name includes partition if not already specified
        vip_name = name if name.startswith('/') else f'/Common/{name}'
        
        vip_data = {
            'name': vip_name,
            'destination': destination,
            'ipProtocol': kwargs.get('ipProtocol', 'tcp'),
            'source': kwargs.get('source', '0.0.0.0/0'),
            'enabled': kwargs.get('enabled', True),
            'state': kwargs.get('state', 'enabled')
        }
        
        # VIP Type - Map to F5 API format
        vip_type = kwargs.get('vipType', 'standard')
        if vip_type == 'forwarding-ip':
            # Forwarding IP virtual server
            vip_data['ipForward'] = True
        elif vip_type == 'reject':
            # Reject virtual server
            vip_data['reject'] = True
        elif vip_type == 'internal':
            # Internal virtual server
            vip_data['internal'] = True
        elif vip_type == 'performance-l4':
            # Performance Layer 4 virtual server
            vip_data['kind'] = 'tm:ltm:virtual:performance-http:performance-httpstate'
        elif vip_type == 'performance-http':
            # Performance HTTP virtual server
            vip_data['kind'] = 'tm:ltm:virtual:performance-http:performance-httpstate'
        elif vip_type == 'stateless':
            # Stateless virtual server
            vip_data['stateless'] = True
        elif vip_type == 'dhcp-relay':
            # DHCP Relay virtual server
            vip_data['dhcpRelay'] = True
        # Standard is the default, no special fields needed
        
        # Description
        if kwargs.get('description'):
            vip_data['description'] = kwargs.get('description')
        
        # Pool
        if pool:
            # Ensure pool is in full path format if not already
            if not pool.startswith('/'):
                vip_data['pool'] = f'/Common/{pool}'
            else:
                vip_data['pool'] = pool
        
        # Profiles
        if profiles:
            # Profiles should be a list of objects with name and context
            profile_list = []
            for p in profiles:
                if isinstance(p, dict):
                    profile_list.append(p)
                else:
                    # Default to all context if not specified
                    profile_list.append({'name': p, 'context': 'all'})
            vip_data['profiles'] = profile_list
        
        # iRules
        if irules:
            vip_data['rules'] = irules
        
        # Persistence Profile
        if kwargs.get('persistenceProfile'):
            persistence_profile = kwargs.get('persistenceProfile')
            if not persistence_profile.startswith('/'):
                persistence_profile = f'/Common/{persistence_profile}'
            vip_data['persist'] = [{'name': persistence_profile, 'tmDefault': 'yes'}]
        
        # Connection Limit
        if kwargs.get('connectionLimit') is not None:
            vip_data['connectionLimit'] = int(kwargs.get('connectionLimit'))
        
        # Rate Limit
        if kwargs.get('rateLimit') is not None:
            vip_data['rateLimit'] = int(kwargs.get('rateLimit'))
        
        # Security Policy (ASM)
        if kwargs.get('securityPolicy'):
            security_policy = kwargs.get('securityPolicy')
            if not security_policy.startswith('/'):
                security_policy = f'/Common/{security_policy}'
            vip_data['policies'] = [security_policy]
        
        # VLANs
        if kwargs.get('vlans'):
            vlans = kwargs.get('vlans')
            if isinstance(vlans, list):
                vip_data['vlans'] = vlans
            elif isinstance(vlans, str):
                vip_data['vlans'] = [vlans]
        
        # Auto Last Hop
        if kwargs.get('autoLastHop') and kwargs.get('autoLastHop') != 'default':
            vip_data['autoLastHop'] = kwargs.get('autoLastHop')
        
        # Address Translation
        if kwargs.get('addressTranslation') is not None:
            vip_data['translateAddress'] = 'enabled' if kwargs.get('addressTranslation') else 'disabled'
        
        # Port Translation
        if kwargs.get('portTranslation') is not None:
            vip_data['translatePort'] = 'enabled' if kwargs.get('portTranslation') else 'disabled'
        
        # Source Address Translation
        if kwargs.get('sourceAddressTranslation'):
            sat = kwargs.get('sourceAddressTranslation')
            if isinstance(sat, dict):
                sat_type = sat.get('type', 'automap')
                if sat_type == 'automap':
                    vip_data['sourceAddressTranslation'] = {'type': 'automap'}
                elif sat_type == 'snat' and sat.get('pool'):
                    vip_data['sourceAddressTranslation'] = {
                        'type': 'snat',
                        'pool': sat.get('pool')
                    }
                elif sat_type == 'none':
                    vip_data['sourceAddressTranslation'] = {'type': 'none'}
        
        # For POST, name should be in body, not URL path
        return self._make_request('POST', '/ltm/virtual', data=vip_data)
    
    def get_vips(self):
        """Get all Virtual IPs"""
        return self._make_request('GET', '/ltm/virtual')
    
    def get_vip(self, name):
        """Get specific VIP details"""
        # Normalize name to handle partition prefix correctly
        vip_name = self._normalize_name(name)
        # F5 uses ~Common~name format in URLs
        url_name = self._format_name_for_url(vip_name)
        return self._make_request('GET', f'/ltm/virtual/{url_name}')
    
    def update_vip(self, name, **kwargs):
        """Update VIP configuration"""
        # Normalize name to handle partition prefix correctly
        vip_name = self._normalize_name(name)
        url_name = self._format_name_for_url(vip_name)
        return self._make_request('PUT', f'/ltm/virtual/{url_name}', data=kwargs)
    
    def delete_vip(self, name):
        """Delete VIP"""
        # Normalize name to handle partition prefix correctly
        vip_name = self._normalize_name(name)
        # Debug: log the normalized name (remove in production)
        import logging
        logging.debug(f"Delete VIP - Original: {name}, Normalized: {vip_name}")
        url_name = self._format_name_for_url(vip_name)
        logging.debug(f"Delete VIP - URL name: {url_name}")
        return self._make_request('DELETE', f'/ltm/virtual/{url_name}')
    
    # Pool Methods
    def create_pool(self, name, members, lb_method='round-robin', monitors=None, **kwargs):
        """
        Create a Pool
        
        Args:
            name: Pool name
            members: List of member dictionaries [{'address': '10.1.1.10', 'port': 80}]
            lb_method: Load balancing method (round-robin, least-connections, etc.)
            monitors: List of monitor names
            **kwargs: Additional pool parameters
        """
        # Ensure name includes partition if not already specified
        pool_name = name if name.startswith('/') else f'/Common/{name}'
        
        pool_data = {
            'name': pool_name,
            'loadBalancingMode': lb_method
        }
        
        # Format members correctly for F5 API
        member_list = []
        for m in members:
            if isinstance(m, dict):
                member_list.append(f"{m['address']}:{m['port']}")
            else:
                member_list.append(m)
        pool_data['members'] = member_list
        
        if monitors:
            pool_data['monitors'] = monitors
        
        # For POST, name should be in body, not URL path
        return self._make_request('POST', '/ltm/pool', data=pool_data)
    
    def get_pools(self):
        """Get all Pools"""
        return self._make_request('GET', '/ltm/pool')
    
    def get_pool(self, name):
        """Get specific Pool details"""
        # Normalize name to handle partition prefix correctly
        pool_name = self._normalize_name(name)
        url_name = self._format_name_for_url(pool_name)
        return self._make_request('GET', f'/ltm/pool/{url_name}')
    
    def update_pool(self, name, **kwargs):
        """Update Pool configuration"""
        # Normalize name to handle partition prefix correctly
        pool_name = self._normalize_name(name)
        url_name = self._format_name_for_url(pool_name)
        return self._make_request('PUT', f'/ltm/pool/{url_name}', data=kwargs)
    
    def delete_pool(self, name):
        """Delete Pool"""
        # Normalize name to handle partition prefix correctly
        pool_name = self._normalize_name(name)
        url_name = self._format_name_for_url(pool_name)
        return self._make_request('DELETE', f'/ltm/pool/{url_name}')
    
    def add_pool_member(self, pool_name, address, port):
        """Add member to pool"""
        member_data = {
            'name': f"{address}:{port}"
        }
        return self._make_request('POST', f'/ltm/pool/{pool_name}/members', data=member_data)
    
    # SSL Profile Methods
    def create_ssl_client_profile(self, name, cert_key_chain=None, **kwargs):
        """Create SSL Client Profile"""
        # Ensure name includes partition if not already specified
        profile_name = name if name.startswith('/') else f'/Common/{name}'
        
        profile_data = {
            'name': profile_name,
            'defaultsFrom': kwargs.get('defaultsFrom', '/Common/clientssl')
        }
        
        if cert_key_chain:
            profile_data['certKeyChain'] = cert_key_chain
        
        # For POST, name should be in body, not URL path
        return self._make_request('POST', '/ltm/profile/client-ssl', data=profile_data)
    
    def create_ssl_server_profile(self, name, **kwargs):
        """Create SSL Server Profile"""
        # Ensure name includes partition if not already specified
        profile_name = name if name.startswith('/') else f'/Common/{name}'
        
        profile_data = {
            'name': profile_name,
            'defaultsFrom': kwargs.get('defaultsFrom', '/Common/serverssl')
        }
        
        # For POST, name should be in body, not URL path
        return self._make_request('POST', '/ltm/profile/server-ssl', data=profile_data)
    
    def get_ssl_profiles(self):
        """Get all SSL profiles"""
        client_profiles = self._make_request('GET', '/ltm/profile/client-ssl')
        server_profiles = self._make_request('GET', '/ltm/profile/server-ssl')
        return {
            'client': client_profiles,
            'server': server_profiles
        }
    
    # iRule Methods
    def create_irule(self, name, rule_content):
        """
        Create an iRule
        
        Args:
            name: iRule name
            rule_content: iRule TCL code
        """
        # Ensure name includes partition if not already specified
        irule_name = name if name.startswith('/') else f'/Common/{name}'
        
        irule_data = {
            'name': irule_name,
            'apiAnonymous': rule_content
        }
        # For POST, name should be in body, not URL path
        return self._make_request('POST', '/ltm/rule', data=irule_data)
    
    def get_irules(self):
        """Get all iRules"""
        return self._make_request('GET', '/ltm/rule')
    
    def get_irule(self, name):
        """Get specific iRule"""
        # Normalize name to handle partition prefix correctly
        irule_name = self._normalize_name(name)
        url_name = self._format_name_for_url(irule_name)
        return self._make_request('GET', f'/ltm/rule/{url_name}')
    
    def update_irule(self, name, rule_content):
        """Update iRule"""
        # Normalize name to handle partition prefix correctly
        irule_name = self._normalize_name(name)
        url_name = self._format_name_for_url(irule_name)
        irule_data = {
            'apiAnonymous': rule_content
        }
        return self._make_request('PUT', f'/ltm/rule/{url_name}', data=irule_data)
    
    def delete_irule(self, name):
        """Delete iRule"""
        # Normalize name to handle partition prefix correctly
        irule_name = self._normalize_name(name)
        url_name = self._format_name_for_url(irule_name)
        return self._make_request('DELETE', f'/ltm/rule/{url_name}')
    
    # Monitor Methods
    def get_monitors(self):
        """Get all health monitors"""
        return self._make_request('GET', '/ltm/monitor')
    
    # Node Methods
    def get_nodes(self):
        """Get all nodes"""
        return self._make_request('GET', '/ltm/node')

