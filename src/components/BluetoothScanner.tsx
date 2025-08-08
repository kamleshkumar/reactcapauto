import React, { useState, useEffect } from 'react';
import { 
  Button, 
  List, 
  ListItem, 
  ListItemText, 
  CircularProgress, 
  Typography,
  ListItemButton,
  ListItemIcon,
  Chip,
  Box,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions
} from '@mui/material';
import BluetoothIcon from '@mui/icons-material/Bluetooth';
import BluetoothConnectedIcon from '@mui/icons-material/BluetoothConnected';
import { ESP32Service } from '../services/esp32.service';
import { BluetoothDevice } from '../types/deviceTypes';

export const BluetoothScanner = () => {
  const [devices, setDevices] = useState<BluetoothDevice[]>([]);
  const [savedDevices, setSavedDevices] = useState<BluetoothDevice[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedDevice, setSelectedDevice] = useState<BluetoothDevice | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);

  useEffect(() => {
    loadSavedDevices();
  }, []);

  const loadSavedDevices = async () => {
    try {
      const devices = await ESP32Service.getSavedDevices();
      setSavedDevices(devices);
    } catch (error) {
      console.error('Error loading saved devices:', error);
      setError('Failed to load saved devices');
    }
  };

  const startScan = async () => {
    setIsScanning(true);
    setDevices([]);
    setError(null);
    
    try {
      const foundDevices = await ESP32Service.scanDevices();
      setDevices(foundDevices);
      
      // Update saved devices list
      if (foundDevices.length > 0) {
        await loadSavedDevices();
      }
    } catch (error) {
      console.error('Scan failed:', error);
      setError(error instanceof Error ? error.message : 'Scan failed');
    } finally {
      setIsScanning(false);
    }
  };

  const connectDevice = async (device: BluetoothDevice) => {
    try {
      const connectedDevice = await ESP32Service.connectDevice(device.id);
      setSelectedDevice(connectedDevice);
      setDetailsOpen(true);
      await loadSavedDevices();
    } catch (error) {
      console.error('Connection failed:', error);
      setError('Connection failed. Please try again');
    }
  };

  const disconnectDevice = async () => {
    if (!selectedDevice) return;
    
    try {
      await ESP32Service.disconnectDevice(selectedDevice.id);
      setSelectedDevice(null);
      setDetailsOpen(false);
      await loadSavedDevices();
    } catch (error) {
      console.error('Disconnection failed:', error);
      setError('Failed to disconnect');
    }
  };

  return (
    <Box>
      <Button
        variant="contained"
        onClick={startScan}
        disabled={isScanning}
        startIcon={isScanning ? <CircularProgress size={24} /> : <BluetoothIcon />}
        sx={{ mb: 2 }}
      >
        {isScanning ? 'Scanning...' : 'Scan Bluetooth Devices'}
      </Button>

      {error && (
        <Typography color="error" sx={{ mb: 2 }}>
          {error}
        </Typography>
      )}

      <Box sx={{ display: 'grid', gridTemplateColumns: { md: '1fr 1fr' }, gap: 3 }}>
        <DeviceList
          title="Discovered Devices"
          devices={devices}
          onDeviceClick={connectDevice}
          emptyMessage={isScanning ? "Scanning for devices..." : "No devices found. Click scan to search"}
          showScanCount
        />

        <DeviceList
          title="Saved Devices"
          devices={savedDevices}
          onDeviceClick={connectDevice}
          emptyMessage="No saved devices. Connect to devices to save them"
          showConnectedStatus
        />
      </Box>

      <DeviceDetailsDialog
        open={detailsOpen}
        device={selectedDevice}
        onClose={() => setDetailsOpen(false)}
        onDisconnect={disconnectDevice}
      />
    </Box>
  );
};

// Sub-components
const DeviceList = ({
  title,
  devices,
  onDeviceClick,
  emptyMessage,
  showScanCount = false,
  showConnectedStatus = false
}: {
  title: string;
  devices: BluetoothDevice[];
  onDeviceClick: (device: BluetoothDevice) => void;
  emptyMessage: string;
  showScanCount?: boolean;
  showConnectedStatus?: boolean;
}) => (
  <Box>
    <Typography variant="h6" gutterBottom>
      {title} {showScanCount && devices.length > 0 && <Chip label={devices.length} size="small" sx={{ ml: 1 }} />}
    </Typography>
    
    <List sx={{ bgcolor: 'background.paper', borderRadius: '8px' }}>
      {devices.length > 0 ? (
        devices.map(device => (
          <ListItemButton 
            key={device.id}
            onClick={() => onDeviceClick(device)}
            selected={device.connected}
            sx={{
              '&:hover': { bgcolor: 'action.hover' },
              py: 1.5,
              borderLeft: device.connected ? '4px solid #4CAF50' : 'none'
            }}
          >
            <ListItemIcon>
              {device.connected ? (
                <BluetoothConnectedIcon color="success" />
              ) : (
                <BluetoothIcon color="primary" />
              )}
            </ListItemIcon>
            <ListItemText 
              primary={device.name} 
              secondary={`ID: ${device.id.slice(0, 8)}...`}
              primaryTypographyProps={{ fontWeight: 'medium' }}
            />
            {showConnectedStatus && device.connected && (
              <Chip label="Connected" size="small" color="success" />
            )}
          </ListItemButton>
        ))
      ) : (
        <ListItem>
          <ListItemText 
            primary={emptyMessage}
            sx={{ color: 'text.secondary' }}
          />
        </ListItem>
      )}
    </List>
  </Box>
);

const DeviceDetailsDialog = ({
  open,
  device,
  onClose,
  onDisconnect
}: {
  open: boolean;
  device: BluetoothDevice | null;
  onClose: () => void;
  onDisconnect: () => void;
}) => (
  <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
    <DialogTitle>
      {device?.name || 'Device Details'}
    </DialogTitle>
    <DialogContent dividers>
      {device ? (
        <Box>
          <Typography variant="subtitle1" gutterBottom>
            Device ID: {device.id}
          </Typography>
          
          <Typography variant="h6" sx={{ mt: 2, mb: 1 }}>
            Services
          </Typography>
          
          {device.services?.length ? (
            device.services.map(service => (
              <Box key={service.uuid} sx={{ mb: 3 }}>
                <Typography fontWeight="medium">
                  Service: {service.uuid}
                </Typography>
                
                {service.characteristics?.length ? (
                  <Box component="ul" sx={{ pl: 2, mt: 1 }}>
                    {service.characteristics.map(char => (
                      <li key={char.uuid}>
                        <Typography variant="body2">
                          {char.uuid} ({char.properties.join(', ')})
                        </Typography>
                      </li>
                    ))}
                  </Box>
                ) : (
                  <Typography variant="body2" color="text.secondary">
                    No characteristics found
                  </Typography>
                )}
              </Box>
            ))
          ) : (
            <Typography color="text.secondary">
              No services discovered
            </Typography>
          )}
        </Box>
      ) : (
        <Typography>No device selected</Typography>
      )}
    </DialogContent>
    <DialogActions>
      <Button onClick={onDisconnect} color="error">
        Disconnect
      </Button>
      <Button onClick={onClose}>Close</Button>
    </DialogActions>
  </Dialog>
);