import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Button,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Alert,
  Chip,
  IconButton,
  Checkbox,
  FormControlLabel,
  Grid,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Divider
} from '@mui/material';
import { ExpandMore, Add, Delete } from '@mui/icons-material';
import api from '../services/api';

const VIPConfig = ({ devices }) => {
  const [vips, setVIPs] = useState([]);
  const [selectedDevice, setSelectedDevice] = useState('');
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [pools, setPools] = useState([]);
  const [irules, setIrules] = useState([]);
  const [formData, setFormData] = useState({
    name: '',
    destination: '',
    pool: '',
    ipProtocol: 'tcp',
    source: '0.0.0.0/0',
    description: '',
    vipType: 'standard',
    enabled: true,
    profiles: [],
    irules: [],
    persistenceProfile: '',
    connectionLimit: '',
    rateLimit: '',
    securityPolicy: '',
    vlans: [],
    autoLastHop: 'default',
    addressTranslation: true,
    portTranslation: true,
    sourceAddressTranslation: {
      type: 'automap'
    }
  });

  const loadVIPs = useCallback(async () => {
    try {
      const response = await api.getVIPs(selectedDevice);
      const vips = response.data.vips || [];
      // Normalize VIP names - extract just the name part if fullPath is present
      const normalizedVips = vips.map(vip => ({
        ...vip,
        name: vip.fullPath || vip.name || '',
        // Store original name for deletion
        originalName: vip.name || vip.fullPath || ''
      }));
      setVIPs(normalizedVips);
    } catch (error) {
      console.error('Error loading VIPs:', error);
      setVIPs([]);
    }
  }, [selectedDevice]);

  const loadPools = useCallback(async () => {
    try {
      const response = await api.getPools(selectedDevice);
      setPools(response.data.pools || []);
    } catch (error) {
      console.error('Error loading pools:', error);
    }
  }, [selectedDevice]);

  const loadIrules = useCallback(async () => {
    try {
      const response = await api.getiRules(selectedDevice);
      setIrules(response.data.irules || []);
    } catch (error) {
      console.error('Error loading iRules:', error);
    }
  }, [selectedDevice]);

  useEffect(() => {
    if (selectedDevice) {
      loadVIPs();
      loadPools();
      loadIrules();
    }
  }, [selectedDevice, loadVIPs, loadPools, loadIrules]);

  const handleOpen = () => {
    setOpen(true);
    setError('');
    setFormData({
      name: '',
      destination: '',
      pool: '',
      ipProtocol: 'tcp',
      source: '0.0.0.0/0',
      description: '',
      vipType: 'standard',
      enabled: true,
      profiles: [],
      irules: [],
      persistenceProfile: '',
      connectionLimit: '',
      rateLimit: '',
      securityPolicy: '',
      vlans: [],
      autoLastHop: 'default',
      addressTranslation: true,
      portTranslation: true,
      sourceAddressTranslation: {
        type: 'automap'
      }
    });
  };

  const handleClose = () => {
    setOpen(false);
    setError('');
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleArrayChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value.split(',').map(item => item.trim()).filter(item => item)
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedDevice) {
      setError('Please select a device first');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const vipData = {
        ...formData,
        device_id: selectedDevice,
        pool: formData.pool || undefined,
        profiles: formData.profiles.filter(p => p),
        irules: formData.irules || [],
        source: formData.source || '0.0.0.0/0',
        description: formData.description || undefined,
        vipType: formData.vipType || 'standard',
        connectionLimit: formData.connectionLimit ? parseInt(formData.connectionLimit) : undefined,
        rateLimit: formData.rateLimit ? parseInt(formData.rateLimit) : undefined,
        persistenceProfile: formData.persistenceProfile || undefined,
        securityPolicy: formData.securityPolicy || undefined,
        vlans: formData.vlans.length > 0 ? formData.vlans : undefined,
        autoLastHop: formData.autoLastHop || 'default',
        addressTranslation: formData.addressTranslation !== undefined ? formData.addressTranslation : true,
        portTranslation: formData.portTranslation !== undefined ? formData.portTranslation : true,
        sourceAddressTranslation: formData.sourceAddressTranslation || { type: 'automap' }
      };
      
      await api.createVIP(vipData);
      handleClose();
      loadVIPs();
    } catch (error) {
      setError(error.response?.data?.error || 'Failed to create VIP');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (vipName) => {
    if (!window.confirm(`Are you sure you want to delete VIP ${vipName}?`)) {
      return;
    }

    try {
      await api.deleteVIP(selectedDevice, vipName);
      loadVIPs();
    } catch (error) {
      alert('Failed to delete VIP: ' + (error.response?.data?.error || error.message));
    }
  };

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4">Virtual IP Configuration</Typography>
        <Box display="flex" gap={2} alignItems="center">
          <FormControl size="small" sx={{ minWidth: 200 }}>
            <InputLabel>Select Device</InputLabel>
            <Select
              value={selectedDevice}
              label="Select Device"
              onChange={(e) => setSelectedDevice(e.target.value)}
            >
              {devices.map((device) => (
                <MenuItem key={device.device_id} value={device.device_id}>
                  {device.device_id} ({device.host})
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={handleOpen}
            disabled={!selectedDevice}
          >
            Create VIP
          </Button>
        </Box>
      </Box>

      {!selectedDevice ? (
        <Alert severity="info">Please select a device to view and manage VIPs</Alert>
      ) : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Destination</TableCell>
                <TableCell>Protocol</TableCell>
                <TableCell>Pool</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {vips.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} align="center">
                    No VIPs found. Create one to get started.
                  </TableCell>
                </TableRow>
              ) : (
                vips.map((vip) => (
                  <TableRow key={vip.name}>
                    <TableCell>{vip.name}</TableCell>
                    <TableCell>{vip.destination}</TableCell>
                    <TableCell>{vip.ipProtocol}</TableCell>
                    <TableCell>{vip.pool || '-'}</TableCell>
                    <TableCell>
                      <Chip
                        label={vip.enabled ? 'Enabled' : 'Disabled'}
                        color={vip.enabled ? 'success' : 'default'}
                        size="small"
                      />
                    </TableCell>
                    <TableCell>
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => handleDelete(vip.originalName || vip.name)}
                      >
                        <Delete />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <Dialog open={open} onClose={handleClose} maxWidth="lg" fullWidth>
        <form onSubmit={handleSubmit}>
          <DialogTitle>Create Virtual IP</DialogTitle>
          <DialogContent sx={{ maxHeight: '70vh', overflowY: 'auto' }}>
            {error && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {error}
              </Alert>
            )}
            
            <Typography variant="h6" sx={{ mt: 1, mb: 1 }}>Basic Configuration</Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <TextField
                  autoFocus
                  margin="dense"
                  name="name"
                  label="VIP Name"
                  fullWidth
                  variant="outlined"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  helperText="Unique name for the VIP"
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  margin="dense"
                  name="destination"
                  label="Destination (IP:Port)"
                  fullWidth
                  variant="outlined"
                  value={formData.destination}
                  onChange={handleChange}
                  required
                  helperText="e.g., 10.1.1.100:80 or 10.1.1.100:443"
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth margin="dense">
                  <InputLabel>VIP Type</InputLabel>
                  <Select
                    name="vipType"
                    value={formData.vipType}
                    label="VIP Type"
                    onChange={handleChange}
                  >
                    <MenuItem value="standard">Standard</MenuItem>
                    <MenuItem value="forwarding-ip">Forwarding (IP)</MenuItem>
                    <MenuItem value="reject">Reject</MenuItem>
                    <MenuItem value="internal">Internal</MenuItem>
                    <MenuItem value="performance-l4">Performance (Layer 4)</MenuItem>
                    <MenuItem value="performance-http">Performance (HTTP)</MenuItem>
                    <MenuItem value="stateless">Stateless</MenuItem>
                    <MenuItem value="dhcp-relay">DHCP Relay</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth margin="dense">
                  <InputLabel>IP Protocol</InputLabel>
                  <Select
                    name="ipProtocol"
                    value={formData.ipProtocol}
                    label="IP Protocol"
                    onChange={handleChange}
                  >
                    <MenuItem value="tcp">TCP</MenuItem>
                    <MenuItem value="udp">UDP</MenuItem>
                    <MenuItem value="sctp">SCTP</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  margin="dense"
                  name="source"
                  label="Source Address/Mask"
                  fullWidth
                  variant="outlined"
                  value={formData.source}
                  onChange={handleChange}
                  helperText="e.g., 0.0.0.0/0 (default: any)"
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  margin="dense"
                  name="description"
                  label="Description (Optional)"
                  fullWidth
                  variant="outlined"
                  value={formData.description}
                  onChange={handleChange}
                  multiline
                  rows={2}
                />
              </Grid>
            </Grid>

            <Divider sx={{ my: 2 }} />

            <Typography variant="h6" sx={{ mb: 1 }}>Load Balancing</Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth margin="dense">
                  <InputLabel>Pool</InputLabel>
                  <Select
                    name="pool"
                    value={formData.pool}
                    label="Pool"
                    onChange={handleChange}
                  >
                    <MenuItem value="">None</MenuItem>
                    {pools.map((pool) => (
                      <MenuItem key={pool.name} value={pool.name}>
                        {pool.name}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth margin="dense">
                  <InputLabel>Persistence Profile (Optional)</InputLabel>
                  <TextField
                    name="persistenceProfile"
                    value={formData.persistenceProfile}
                    onChange={handleChange}
                    placeholder="e.g., /Common/source_addr"
                    helperText="Persistence profile name"
                  />
                </FormControl>
              </Grid>
            </Grid>

            <Divider sx={{ my: 2 }} />

            <Typography variant="h6" sx={{ mb: 1 }}>Profiles & iRules</Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth margin="dense">
                  <InputLabel>iRules (Optional)</InputLabel>
                  <Select
                    name="irules"
                    multiple
                    value={formData.irules || []}
                    label="iRules (Optional)"
                    onChange={(e) => setFormData(prev => ({ ...prev, irules: e.target.value }))}
                    renderValue={(selected) => (
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                        {selected.map((value) => (
                          <Chip key={value} label={value} size="small" />
                        ))}
                      </Box>
                    )}
                  >
                    {irules.map((irule) => (
                      <MenuItem key={irule.name} value={irule.name}>
                        {irule.name}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  margin="dense"
                  name="profiles"
                  label="Profiles (Comma-separated)"
                  fullWidth
                  variant="outlined"
                  value={formData.profiles.join(', ')}
                  onChange={(e) => handleArrayChange('profiles', e.target.value)}
                  helperText="e.g., /Common/http, /Common/tcp"
                />
              </Grid>
            </Grid>

            <Divider sx={{ my: 2 }} />

            <Accordion>
              <AccordionSummary expandIcon={<ExpandMore />}>
                <Typography variant="h6">Advanced Settings</Typography>
              </AccordionSummary>
              <AccordionDetails>
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      margin="dense"
                      name="connectionLimit"
                      label="Connection Limit"
                      type="number"
                      fullWidth
                      variant="outlined"
                      value={formData.connectionLimit}
                      onChange={handleChange}
                      helperText="Maximum concurrent connections (0 = unlimited)"
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      margin="dense"
                      name="rateLimit"
                      label="Rate Limit (connections/sec)"
                      type="number"
                      fullWidth
                      variant="outlined"
                      value={formData.rateLimit}
                      onChange={handleChange}
                      helperText="Rate limit in connections per second"
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      margin="dense"
                      name="securityPolicy"
                      label="Security Policy (Optional)"
                      fullWidth
                      variant="outlined"
                      value={formData.securityPolicy}
                      onChange={handleChange}
                      helperText="ASM security policy name"
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <FormControl fullWidth margin="dense">
                      <InputLabel>Auto Last Hop</InputLabel>
                      <Select
                        name="autoLastHop"
                        value={formData.autoLastHop}
                        label="Auto Last Hop"
                        onChange={handleChange}
                      >
                        <MenuItem value="default">Default</MenuItem>
                        <MenuItem value="enabled">Enabled</MenuItem>
                        <MenuItem value="disabled">Disabled</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      margin="dense"
                      name="vlans"
                      label="VLANs (Comma-separated, Optional)"
                      fullWidth
                      variant="outlined"
                      value={formData.vlans.join(', ')}
                      onChange={(e) => handleArrayChange('vlans', e.target.value)}
                      helperText="VLAN names or IDs"
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <FormControl fullWidth margin="dense">
                      <InputLabel>Source Address Translation Type</InputLabel>
                      <Select
                        name="sourceAddressTranslationType"
                        value={formData.sourceAddressTranslation?.type || 'automap'}
                        label="Source Address Translation Type"
                        onChange={(e) => setFormData(prev => ({
                          ...prev,
                          sourceAddressTranslation: { type: e.target.value }
                        }))}
                      >
                        <MenuItem value="automap">Auto Map</MenuItem>
                        <MenuItem value="none">None</MenuItem>
                        <MenuItem value="snat">SNAT Pool</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid item xs={12}>
                    <FormControlLabel
                      control={
                        <Checkbox
                          checked={formData.enabled}
                          onChange={handleChange}
                          name="enabled"
                        />
                      }
                      label="Enable Virtual Server"
                    />
                    <FormControlLabel
                      control={
                        <Checkbox
                          checked={formData.addressTranslation}
                          onChange={handleChange}
                          name="addressTranslation"
                        />
                      }
                      label="Address Translation"
                      sx={{ ml: 2 }}
                    />
                    <FormControlLabel
                      control={
                        <Checkbox
                          checked={formData.portTranslation}
                          onChange={handleChange}
                          name="portTranslation"
                        />
                      }
                      label="Port Translation"
                      sx={{ ml: 2 }}
                    />
                  </Grid>
                </Grid>
              </AccordionDetails>
            </Accordion>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleClose}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={loading}>
              {loading ? 'Creating...' : 'Create VIP'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
};

export default VIPConfig;

