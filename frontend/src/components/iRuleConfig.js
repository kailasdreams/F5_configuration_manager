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
  IconButton
} from '@mui/material';
import { Add, Delete, Visibility } from '@mui/icons-material';
import api from '../services/api';

const IRuleConfig = ({ devices }) => {
  const [irules, setIrules] = useState([]);
  const [selectedDevice, setSelectedDevice] = useState('');
  const [open, setOpen] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const [viewingRule, setViewingRule] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    rule_content: ''
  });

  const loadIrules = useCallback(async () => {
    try {
      const response = await api.getiRules(selectedDevice);
      setIrules(response.data.irules || []);
    } catch (error) {
      console.error('Error loading iRules:', error);
      setIrules([]);
    }
  }, [selectedDevice]);

  useEffect(() => {
    if (selectedDevice) {
      loadIrules();
    }
  }, [selectedDevice, loadIrules]);

  const handleOpen = () => {
    setOpen(true);
    setError('');
    setFormData({
      name: '',
      rule_content: ''
    });
  };

  const handleClose = () => {
    setOpen(false);
    setError('');
  };

  const handleView = async (iruleName) => {
    try {
      const response = await api.getiRule(selectedDevice, iruleName);
      setViewingRule(response.data.irule);
      setViewOpen(true);
    } catch (error) {
      alert('Failed to load iRule: ' + (error.response?.data?.error || error.message));
    }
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

    if (!formData.rule_content.trim()) {
      setError('iRule content is required');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await api.createiRule({
        ...formData,
        device_id: selectedDevice
      });
      handleClose();
      loadIrules();
    } catch (error) {
      setError(error.response?.data?.error || 'Failed to create iRule');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (iruleName) => {
    if (!window.confirm(`Are you sure you want to delete iRule ${iruleName}?`)) {
      return;
    }

    try {
      await api.deleteiRule(selectedDevice, iruleName);
      loadIrules();
    } catch (error) {
      alert('Failed to delete iRule: ' + (error.response?.data?.error || error.message));
    }
  };

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4">iRule Configuration</Typography>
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
            Create iRule
          </Button>
        </Box>
      </Box>

      {!selectedDevice ? (
        <Alert severity="info">Please select a device to view and manage iRules</Alert>
      ) : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {irules.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={2} align="center">
                    No iRules found. Create one to get started.
                  </TableCell>
                </TableRow>
              ) : (
                irules.map((irule) => (
                  <TableRow key={irule.name}>
                    <TableCell>{irule.name}</TableCell>
                    <TableCell>
                      <IconButton
                        size="small"
                        color="primary"
                        onClick={() => handleView(irule.name)}
                      >
                        <Visibility />
                      </IconButton>
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => handleDelete(irule.name)}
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

      <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth>
        <form onSubmit={handleSubmit}>
          <DialogTitle>Create iRule</DialogTitle>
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
              label="iRule Name"
              fullWidth
              variant="outlined"
              value={formData.name}
              onChange={handleChange}
              required
            />
            <TextField
              margin="dense"
              name="rule_content"
              label="iRule Content (TCL)"
              fullWidth
              multiline
              rows={15}
              variant="outlined"
              value={formData.rule_content}
              onChange={handleChange}
              required
              helperText="Enter TCL code for the iRule"
              sx={{ mt: 2 }}
            />
            <Alert severity="info" sx={{ mt: 2 }}>
              <Typography variant="body2">
                Example iRule:
              </Typography>
              <pre style={{ fontSize: '0.875rem', marginTop: '8px' }}>
{`when HTTP_REQUEST {
    if { [HTTP::uri] starts_with "/app1" } {
        pool pool_app1
    } elseif { [HTTP::uri] starts_with "/app2" } {
        pool pool_app2
    }
}`}
              </pre>
            </Alert>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleClose}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={loading}>
              {loading ? 'Creating...' : 'Create iRule'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      <Dialog open={viewOpen} onClose={() => setViewOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>iRule: {viewingRule?.name}</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            multiline
            rows={20}
            value={viewingRule?.apiAnonymous || ''}
            variant="outlined"
            InputProps={{
              readOnly: true
            }}
            sx={{ fontFamily: 'monospace' }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setViewOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default IRuleConfig;

