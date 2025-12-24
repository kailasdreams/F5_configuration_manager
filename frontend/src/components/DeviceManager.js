import React, { useState, useEffect } from 'react';
import {
  Box,
  Button,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Typography,
  Card,
  CardContent,
  CardActions,
  Grid,
  Alert,
  IconButton,
  FormControlLabel,
  Switch,
  Chip
} from '@mui/material';
import { Add, Delete, CheckCircle, Error as ErrorIcon } from '@mui/icons-material';
import api from '../services/api';

const DeviceManager = ({ onDeviceChange }) => {
  const [devices, setDevices] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [formData, setFormData] = useState({
    device_id: '',
    host: '',
    username: '',
    password: '',
    verify_ssl: false
  });

  useEffect(() => {
    loadDevices();
  }, []);

  const loadDevices = async () => {
    try {
      const response = await api.getDevices();
      setDevices(response.data.devices || []);
      if (onDeviceChange) onDeviceChange();
    } catch (error) {
      console.error('Error loading devices:', error);
    }
  };

  const handleOpen = () => {
    setOpen(true);
    setError('');
    setSuccess('');
    setFormData({
      device_id: '',
      host: '',
      username: '',
      password: '',
      verify_ssl: false
    });
  };

  const handleClose = () => {
    setOpen(false);
    setError('');
    setSuccess('');
  };

  const handleChange = (e) => {
    const { name, value, checked, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await api.addDevice(formData);
      setSuccess('Device connected successfully!');
      setTimeout(() => {
        handleClose();
        loadDevices();
      }, 1000);
    } catch (error) {
      setError(error.response?.data?.error || 'Failed to connect to device');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (deviceId) => {
    if (!window.confirm(`Are you sure you want to remove device ${deviceId}?`)) {
      return;
    }

    try {
      await api.removeDevice(deviceId);
      loadDevices();
    } catch (error) {
      console.error('Error removing device:', error);
      alert('Failed to remove device');
    }
  };

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4">Device Management</Typography>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={handleOpen}
        >
          Add Device
        </Button>
      </Box>

      {devices.length === 0 ? (
        <Card>
          <CardContent>
            <Typography variant="body1" color="textSecondary" align="center">
              No devices connected. Click "Add Device" to connect to an F5 device.
            </Typography>
          </CardContent>
        </Card>
      ) : (
        <Grid container spacing={3}>
          {devices.map((device) => (
            <Grid item xs={12} sm={6} md={4} key={device.device_id}>
              <Card>
                <CardContent>
                  <Box display="flex" justifyContent="space-between" alignItems="start" mb={2}>
                    <Box>
                      <Typography variant="h6">{device.device_id}</Typography>
                      <Typography variant="body2" color="textSecondary">
                        {device.host}
                      </Typography>
                    </Box>
                    <Chip
                      label={device.version || 'Unknown'}
                      size="small"
                      color="primary"
                      variant="outlined"
                    />
                  </Box>
                </CardContent>
                <CardActions>
                  <Button
                    size="small"
                    color="error"
                    startIcon={<Delete />}
                    onClick={() => handleDelete(device.device_id)}
                  >
                    Remove
                  </Button>
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
        <form onSubmit={handleSubmit}>
          <DialogTitle>Add F5 Device</DialogTitle>
          <DialogContent>
            {error && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {error}
              </Alert>
            )}
            {success && (
              <Alert severity="success" sx={{ mb: 2 }}>
                {success}
              </Alert>
            )}
            <TextField
              autoFocus
              margin="dense"
              name="device_id"
              label="Device ID"
              fullWidth
              variant="outlined"
              value={formData.device_id}
              onChange={handleChange}
              required
              helperText="Unique identifier for this device"
            />
            <TextField
              margin="dense"
              name="host"
              label="Host (IP or Hostname)"
              fullWidth
              variant="outlined"
              value={formData.host}
              onChange={handleChange}
              required
              helperText="F5 device IP address or hostname"
            />
            <TextField
              margin="dense"
              name="username"
              label="Username"
              fullWidth
              variant="outlined"
              value={formData.username}
              onChange={handleChange}
              required
            />
            <TextField
              margin="dense"
              name="password"
              label="Password"
              type="password"
              fullWidth
              variant="outlined"
              value={formData.password}
              onChange={handleChange}
              required
            />
            <FormControlLabel
              control={
                <Switch
                  checked={formData.verify_ssl}
                  onChange={handleChange}
                  name="verify_ssl"
                />
              }
              label="Verify SSL Certificate"
              sx={{ mt: 2 }}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={handleClose}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={loading}>
              {loading ? 'Connecting...' : 'Connect'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
};

export default DeviceManager;

