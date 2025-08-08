import React, { useState } from 'react';
import { Box, Button, Typography } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { BluetoothSettings } from '../components/BluetoothSettings';
import { WiFiSettings } from '../components/WiFiSettings';
import { ESP32Service } from '../services/esp32.service';

export const SettingsScreen = ({
  onBack
}: {
  onBack: () => void;
}) => {
  const [activeTab, setActiveTab] = useState<'bluetooth'|'wifi'>('bluetooth');

  const handleConfigureWiFi = async (ssid: string, password: string) => {
    try {
      await ESP32Service.configureWiFi(ssid, password);
    } catch (error) {
      console.error('WiFi configuration failed:', error);
      throw error;
    }
  };

  return (
    <Box sx={{ p: 3, bgcolor: 'background.default', minHeight: '100vh' }}>
      <Button startIcon={<ArrowBackIcon />} onClick={onBack}>
        Back
      </Button>

      <Typography variant="h5" sx={{ mt: 2, mb: 3 }}>
        Settings
      </Typography>

      <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
        <Button
          variant={activeTab === 'bluetooth' ? 'contained' : 'outlined'}
          onClick={() => setActiveTab('bluetooth')}
        >
          Bluetooth
        </Button>
        <Button
          variant={activeTab === 'wifi' ? 'contained' : 'outlined'}
          onClick={() => setActiveTab('wifi')}
        >
          WiFi
        </Button>
      </Box>

      {activeTab === 'bluetooth' && <BluetoothSettings />}
      {activeTab === 'wifi' && <WiFiSettings onConfigure={handleConfigureWiFi} />}
    </Box>
  );
};