import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import {
  AppBar,
  Toolbar,
  Typography,
  Container,
  Box,
  Tabs,
  Tab,
  CssBaseline,
  ThemeProvider,
  createTheme
} from '@mui/material';
import DeviceManager from './components/DeviceManager';
import VIPConfig from './components/VIPConfig';
import PoolConfig from './components/PoolConfig';
import SSLConfig from './components/SSLConfig';
import IRuleConfig from './components/iRuleConfig';
import Dashboard from './components/Dashboard';
import api from './services/api';

const theme = createTheme({
  palette: {
    primary: {
      main: '#1976d2',
    },
    secondary: {
      main: '#dc004e',
    },
  },
});

function App() {
  const [currentTab, setCurrentTab] = useState(0);
  const [devices, setDevices] = useState([]);

  useEffect(() => {
    loadDevices();
  }, []);

  const loadDevices = async () => {
    try {
      const response = await api.getDevices();
      setDevices(response.data.devices || []);
    } catch (error) {
      console.error('Error loading devices:', error);
    }
  };

  const handleTabChange = (event, newValue) => {
    setCurrentTab(newValue);
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Router>
        <Box sx={{ flexGrow: 1 }}>
          <AppBar position="static">
            <Toolbar>
              <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
                F5 Load Balancer Configuration
              </Typography>
            </Toolbar>
          </AppBar>
          
          <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
            <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
              <Tabs value={currentTab} onChange={handleTabChange}>
                <Tab label="Dashboard" component={Link} to="/" />
                <Tab label="Devices" component={Link} to="/devices" />
                <Tab label="VIPs" component={Link} to="/vips" />
                <Tab label="Pools" component={Link} to="/pools" />
                <Tab label="SSL Profiles" component={Link} to="/ssl" />
                <Tab label="iRules" component={Link} to="/irules" />
              </Tabs>
            </Box>

            <Routes>
              <Route path="/" element={<Dashboard devices={devices} />} />
              <Route 
                path="/devices" 
                element={<DeviceManager onDeviceChange={loadDevices} />} 
              />
              <Route 
                path="/vips" 
                element={<VIPConfig devices={devices} />} 
              />
              <Route 
                path="/pools" 
                element={<PoolConfig devices={devices} />} 
              />
              <Route 
                path="/ssl" 
                element={<SSLConfig devices={devices} />} 
              />
              <Route 
                path="/irules" 
                element={<IRuleConfig devices={devices} />} 
              />
            </Routes>
          </Container>
        </Box>
      </Router>
    </ThemeProvider>
  );
}

export default App;

