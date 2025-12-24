import React, { useState, useEffect } from 'react';
import {
  Grid,
  Card,
  CardContent,
  Typography,
  Box,
  Chip,
  CircularProgress
} from '@mui/material';
import { DeviceHub, Dns, Storage, Security, Code } from '@mui/icons-material';
import api from '../services/api';

const Dashboard = ({ devices }) => {
  const [stats, setStats] = useState({
    vips: 0,
    pools: 0,
    sslProfiles: 0,
    irules: 0,
    loading: true
  });

  useEffect(() => {
    loadStats();
  }, [devices]);

  const loadStats = async () => {
    if (devices.length === 0) {
      setStats({ ...stats, loading: false });
      return;
    }

    try {
      let totalVIPs = 0;
      let totalPools = 0;
      let totalSSL = 0;
      let totaliRules = 0;

      for (const device of devices) {
        try {
          const [vipsRes, poolsRes, sslRes, irulesRes] = await Promise.all([
            api.getVIPs(device.device_id).catch(() => ({ data: { vips: [] } })),
            api.getPools(device.device_id).catch(() => ({ data: { pools: [] } })),
            api.getSSLProfiles(device.device_id).catch(() => ({ data: { profiles: {} } })),
            api.getiRules(device.device_id).catch(() => ({ data: { irules: [] } }))
          ]);

          totalVIPs += vipsRes.data.vips?.length || 0;
          totalPools += poolsRes.data.pools?.length || 0;
          const sslData = sslRes.data.profiles || {};
          totalSSL += (sslData.client?.items?.length || 0) + (sslData.server?.items?.length || 0);
          totaliRules += irulesRes.data.irules?.length || 0;
        } catch (error) {
          console.error(`Error loading stats for device ${device.device_id}:`, error);
        }
      }

      setStats({
        vips: totalVIPs,
        pools: totalPools,
        sslProfiles: totalSSL,
        irules: totaliRules,
        loading: false
      });
    } catch (error) {
      console.error('Error loading stats:', error);
      setStats({ ...stats, loading: false });
    }
  };

  const StatCard = ({ title, value, icon: Icon, color }) => (
    <Card>
      <CardContent>
        <Box display="flex" alignItems="center" justifyContent="space-between">
          <Box>
            <Typography color="textSecondary" gutterBottom>
              {title}
            </Typography>
            {stats.loading ? (
              <CircularProgress size={24} />
            ) : (
              <Typography variant="h4">{value}</Typography>
            )}
          </Box>
          <Icon sx={{ fontSize: 48, color: color }} />
        </Box>
      </CardContent>
    </Card>
  );

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Dashboard
      </Typography>

      <Box mb={3}>
        <Typography variant="body1" color="textSecondary" gutterBottom>
          Connected Devices
        </Typography>
        {devices.length === 0 ? (
          <Typography variant="body2" color="textSecondary">
            No devices connected. Add a device to get started.
          </Typography>
        ) : (
          <Box display="flex" gap={1} flexWrap="wrap" mt={1}>
            {devices.map((device) => (
              <Chip
                key={device.device_id}
                label={`${device.device_id} (${device.host})`}
                color="primary"
                variant="outlined"
              />
            ))}
          </Box>
        )}
      </Box>

      <Grid container spacing={3}>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Virtual IPs"
            value={stats.vips}
            icon={Dns}
            color="#1976d2"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Pools"
            value={stats.pools}
            icon={Storage}
            color="#388e3c"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="SSL Profiles"
            value={stats.sslProfiles}
            icon={Security}
            color="#f57c00"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="iRules"
            value={stats.irules}
            icon={Code}
            color="#7b1fa2"
          />
        </Grid>
      </Grid>
    </Box>
  );
};

export default Dashboard;

