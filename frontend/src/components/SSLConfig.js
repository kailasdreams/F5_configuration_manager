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
  Tabs,
  Tab
} from '@mui/material';
import { Add } from '@mui/icons-material';
import api from '../services/api';

const SSLConfig = ({ devices }) => {
  const [profiles, setProfiles] = useState({ client: [], server: [] });
  const [selectedDevice, setSelectedDevice] = useState('');
  const [open, setOpen] = useState(false);
  const [tabValue, setTabValue] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    type: 'client',
    defaultsFrom: '/Common/clientssl'
  });

  useEffect(() => {
    if (selectedDevice) {
      loadProfiles();
    }
  }, [selectedDevice]);

  const loadProfiles = async () => {
    try {
      const response = await api.getSSLProfiles(selectedDevice);
      const profileData = response.data.profiles || {};
      setProfiles({
        client: profileData.client?.items || [],
        server: profileData.server?.items || []
      });
    } catch (error) {
      console.error('Error loading SSL profiles:', error);
      setProfiles({ client: [], server: [] });
    }
  };

  const handleOpen = (type) => {
    setOpen(true);
    setError('');
    setTabValue(type === 'client' ? 0 : 1);
    setFormData({
      name: '',
      type: type,
      defaultsFrom: type === 'client' ? '/Common/clientssl' : '/Common/serverssl'
    });
  };

  const handleClose = () => {
    setOpen(false);
    setError('');
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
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
      await api.createSSLProfile({
        ...formData,
        device_id: selectedDevice
      });
      handleClose();
      loadProfiles();
    } catch (error) {
      setError(error.response?.data?.error || 'Failed to create SSL profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4">SSL Profile Configuration</Typography>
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
            onClick={() => handleOpen('client')}
            disabled={!selectedDevice}
            sx={{ mr: 1 }}
          >
            Create Client SSL
          </Button>
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={() => handleOpen('server')}
            disabled={!selectedDevice}
          >
            Create Server SSL
          </Button>
        </Box>
      </Box>

      {!selectedDevice ? (
        <Alert severity="info">Please select a device to view and manage SSL profiles</Alert>
      ) : (
        <Box>
          <Tabs value={tabValue} onChange={(e, v) => setTabValue(v)} sx={{ mb: 2 }}>
            <Tab label={`Client SSL Profiles (${profiles.client.length})`} />
            <Tab label={`Server SSL Profiles (${profiles.server.length})`} />
          </Tabs>

          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Name</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Defaults From</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {tabValue === 0 ? (
                  profiles.client.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={3} align="center">
                        No client SSL profiles found.
                      </TableCell>
                    </TableRow>
                  ) : (
                    profiles.client.map((profile) => (
                      <TableRow key={profile.name}>
                        <TableCell>{profile.name}</TableCell>
                        <TableCell>Client SSL</TableCell>
                        <TableCell>{profile.defaultsFrom || '-'}</TableCell>
                      </TableRow>
                    ))
                  )
                ) : (
                  profiles.server.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={3} align="center">
                        No server SSL profiles found.
                      </TableCell>
                    </TableRow>
                  ) : (
                    profiles.server.map((profile) => (
                      <TableRow key={profile.name}>
                        <TableCell>{profile.name}</TableCell>
                        <TableCell>Server SSL</TableCell>
                        <TableCell>{profile.defaultsFrom || '-'}</TableCell>
                      </TableRow>
                    ))
                  )
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>
      )}

      <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
        <form onSubmit={handleSubmit}>
          <DialogTitle>
            Create {formData.type === 'client' ? 'Client' : 'Server'} SSL Profile
          </DialogTitle>
          <DialogContent>
            {error && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {error}
              </Alert>
            )}
            <TextField
              autoFocus
              margin="dense"
              name="name"
              label="Profile Name"
              fullWidth
              variant="outlined"
              value={formData.name}
              onChange={handleChange}
              required
            />
            <TextField
              margin="dense"
              name="defaultsFrom"
              label="Defaults From"
              fullWidth
              variant="outlined"
              value={formData.defaultsFrom}
              onChange={handleChange}
              helperText="Parent profile to inherit from"
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={handleClose}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={loading}>
              {loading ? 'Creating...' : 'Create Profile'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
};

export default SSLConfig;

