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
  IconButton,
  Chip
} from '@mui/material';
import { Add, Delete, AddCircle } from '@mui/icons-material';
import api from '../services/api';

const PoolConfig = ({ devices }) => {
  const [pools, setPools] = useState([]);
  const [selectedDevice, setSelectedDevice] = useState('');
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [members, setMembers] = useState([{ address: '', port: '' }]);
  const [formData, setFormData] = useState({
    name: '',
    lb_method: 'round-robin',
    monitors: []
  });

  useEffect(() => {
    if (selectedDevice) {
      loadPools();
    }
  }, [selectedDevice]);

  const loadPools = async () => {
    try {
      const response = await api.getPools(selectedDevice);
      setPools(response.data.pools || []);
    } catch (error) {
      console.error('Error loading pools:', error);
      setPools([]);
    }
  };

  const handleOpen = () => {
    setOpen(true);
    setError('');
    setFormData({
      name: '',
      lb_method: 'round-robin',
      monitors: []
    });
    setMembers([{ address: '', port: '' }]);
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

  const handleMemberChange = (index, field, value) => {
    const newMembers = [...members];
    newMembers[index][field] = value;
    setMembers(newMembers);
  };

  const addMember = () => {
    setMembers([...members, { address: '', port: '' }]);
  };

  const removeMember = (index) => {
    setMembers(members.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedDevice) {
      setError('Please select a device first');
      return;
    }

    const validMembers = members.filter(m => m.address && m.port);
    if (validMembers.length === 0) {
      setError('At least one pool member is required');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await api.createPool({
        ...formData,
        device_id: selectedDevice,
        members: validMembers.map(m => ({
          address: m.address,
          port: parseInt(m.port)
        }))
      });
      handleClose();
      loadPools();
    } catch (error) {
      setError(error.response?.data?.error || 'Failed to create pool');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (poolName) => {
    if (!window.confirm(`Are you sure you want to delete pool ${poolName}?`)) {
      return;
    }

    try {
      await api.deletePool(selectedDevice, poolName);
      loadPools();
    } catch (error) {
      alert('Failed to delete pool: ' + (error.response?.data?.error || error.message));
    }
  };

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4">Pool Configuration</Typography>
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
            Create Pool
          </Button>
        </Box>
      </Box>

      {!selectedDevice ? (
        <Alert severity="info">Please select a device to view and manage pools</Alert>
      ) : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Load Balancing Method</TableCell>
                <TableCell>Members</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {pools.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} align="center">
                    No pools found. Create one to get started.
                  </TableCell>
                </TableRow>
              ) : (
                pools.map((pool) => (
                  <TableRow key={pool.name}>
                    <TableCell>{pool.name}</TableCell>
                    <TableCell>{pool.loadBalancingMode || 'round-robin'}</TableCell>
                    <TableCell>
                      {pool.membersReference?.items?.length > 0 ? (
                        <Box display="flex" gap={0.5} flexWrap="wrap">
                          {pool.membersReference.items.slice(0, 3).map((member, idx) => (
                            <Chip key={idx} label={member.name} size="small" />
                          ))}
                          {pool.membersReference.items.length > 3 && (
                            <Chip label={`+${pool.membersReference.items.length - 3} more`} size="small" />
                          )}
                        </Box>
                      ) : (
                        '-'
                      )}
                    </TableCell>
                    <TableCell>
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => handleDelete(pool.name)}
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
          <DialogTitle>Create Pool</DialogTitle>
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
              label="Pool Name"
              fullWidth
              variant="outlined"
              value={formData.name}
              onChange={handleChange}
              required
            />
            <FormControl fullWidth margin="dense">
              <InputLabel>Load Balancing Method</InputLabel>
              <Select
                name="lb_method"
                value={formData.lb_method}
                label="Load Balancing Method"
                onChange={handleChange}
              >
                <MenuItem value="round-robin">Round Robin</MenuItem>
                <MenuItem value="least-connections-member">Least Connections (Member)</MenuItem>
                <MenuItem value="least-connections-node">Least Connections (Node)</MenuItem>
                <MenuItem value="least-sessions">Least Sessions</MenuItem>
                <MenuItem value="weighted-least-connections-member">Weighted Least Connections (Member)</MenuItem>
                <MenuItem value="weighted-least-connections-node">Weighted Least Connections (Node)</MenuItem>
                <MenuItem value="ratio-member">Ratio (Member)</MenuItem>
                <MenuItem value="ratio-node">Ratio (Node)</MenuItem>
                <MenuItem value="fastest">Fastest</MenuItem>
                <MenuItem value="observed-member">Observed (Member)</MenuItem>
                <MenuItem value="observed-node">Observed (Node)</MenuItem>
                <MenuItem value="predictive-member">Predictive (Member)</MenuItem>
                <MenuItem value="predictive-node">Predictive (Node)</MenuItem>
                <MenuItem value="dynamic-ratio-member">Dynamic Ratio (Member)</MenuItem>
                <MenuItem value="dynamic-ratio-node">Dynamic Ratio (Node)</MenuItem>
              </Select>
            </FormControl>
            <Typography variant="subtitle2" sx={{ mt: 2, mb: 1 }}>
              Pool Members
            </Typography>
            {members.map((member, index) => (
              <Box key={index} display="flex" gap={1} mb={1}>
                <TextField
                  margin="dense"
                  label="IP Address"
                  value={member.address}
                  onChange={(e) => handleMemberChange(index, 'address', e.target.value)}
                  required
                  sx={{ flex: 2 }}
                />
                <TextField
                  margin="dense"
                  label="Port"
                  type="number"
                  value={member.port}
                  onChange={(e) => handleMemberChange(index, 'port', e.target.value)}
                  required
                  sx={{ flex: 1 }}
                />
                {members.length > 1 && (
                  <IconButton onClick={() => removeMember(index)} color="error">
                    <Delete />
                  </IconButton>
                )}
              </Box>
            ))}
            <Button
              startIcon={<AddCircle />}
              onClick={addMember}
              variant="outlined"
              size="small"
              sx={{ mt: 1 }}
            >
              Add Member
            </Button>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleClose}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={loading}>
              {loading ? 'Creating...' : 'Create Pool'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
};

export default PoolConfig;

