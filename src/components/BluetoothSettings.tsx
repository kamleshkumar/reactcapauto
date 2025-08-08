import React, { useState, useEffect, useMemo } from 'react';
import { 
  Box, 
  Button, 
  CircularProgress, 
  List, 
  ListItem, 
  ListItemText, 
  ListItemIcon, 
  Chip,
  Typography,
  Alert,
  AlertTitle,
  TextField,
  InputAdornment
} from '@mui/material';
import BluetoothIcon from '@mui/icons-material/Bluetooth';
import BluetoothConnectedIcon from '@mui/icons-material/BluetoothConnected';
import SearchIcon from '@mui/icons-material/Search';
import ClearIcon from '@mui/icons-material/Clear';
import { UnifiedBluetoothService, UnifiedBluetoothDevice } from '../services/unified-bluetooth.service';

export const BluetoothSettings = () => {
  const [bleDevices, setBleDevices] = useState<UnifiedBluetoothDevice[]>([]);
  const [classicDevices, setClassicDevices] = useState<UnifiedBluetoothDevice[]>([]);
  const [savedDevices, setSavedDevices] = useState<UnifiedBluetoothDevice[]>([]);
  const [connectedDevices, setConnectedDevices] = useState<UnifiedBluetoothDevice[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [isLoadingConnected, setIsLoadingConnected] = useState(false);
  const [connectedDevice, setConnectedDevice] = useState<string | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadSavedDevices();
    loadConnectedDevices();
  }, []);

  const loadConnectedDevices = async () => {
    setIsLoadingConnected(true);
    try {
      const connected = await UnifiedBluetoothService.getConnectedDevices();
      setConnectedDevices(connected);
      console.log('Loaded connected devices:', connected);
    } catch (error) {
      console.error('Error loading connected devices:', error);
    } finally {
      setIsLoadingConnected(false);
    }
  };

  const loadSavedDevices = async () => {
    const devices = await UnifiedBluetoothService.getSavedDevices();
    setSavedDevices(devices);
  };

  const startScan = async () => {
    setIsScanning(true);
    setBleDevices([]);
    setClassicDevices([]);
    setScanError(null);
    
    try {
      // Initialize UnifiedBluetoothService first
      console.log('Initializing UnifiedBluetoothService...');
      await UnifiedBluetoothService.initialize();
      
      console.log('Starting unified Bluetooth scan...');
      const { ble, classic } = await UnifiedBluetoothService.scanAllDevices();
      console.log('Found BLE devices:', ble);
      console.log('Found Classic devices:', classic);
      setBleDevices(ble);
      setClassicDevices(classic);
      
      if (ble.length === 0 && classic.length === 0) {
        console.log('No devices found. Make sure Bluetooth is enabled and devices are discoverable.');
        setScanError('No devices found. Make sure:\n• Bluetooth is enabled on your phone\n• Target devices are discoverable\n• Location permissions are granted\n• You are close to Bluetooth devices');
      }
    } catch (error: any) {
      console.error('Scan failed:', error);
      const errorMessage = error.message || error.toString();
      setScanError(`Bluetooth scan failed: ${errorMessage}\n\nPlease ensure:\n• Bluetooth permissions are granted\n• Location permissions are enabled\n• Bluetooth is turned on`);
    } finally {
      setIsScanning(false);
    }
  };

  const connectDevice = async (device: UnifiedBluetoothDevice) => {
    try {
      const success = await UnifiedBluetoothService.connectToDevice(device);
      if (success) {
        setConnectedDevice(device.id);
        await loadSavedDevices();
      }
    } catch (error) {
      console.error('Connection failed:', error);
    }
  };

  const disconnectDevice = async () => {
    if (!connectedDevice) return;
    try {
      await UnifiedBluetoothService.disconnect();
      setConnectedDevice(null);
    } catch (error) {
      console.error('Disconnection failed:', error);
    }
  };

  // Filter BLE devices based on search query
  const filteredBleDevices = useMemo(() => {
    if (!searchQuery.trim()) return bleDevices;
    return bleDevices.filter(device => 
      device.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      device.id?.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [bleDevices, searchQuery]);

  // Filter Classic devices based on search query
  const filteredClassicDevices = useMemo(() => {
    if (!searchQuery.trim()) return classicDevices;
    return classicDevices.filter(device => 
      device.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      device.id?.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [classicDevices, searchQuery]);

  // Filter saved devices based on search query
  const filteredSavedDevices = useMemo(() => {
    if (!searchQuery.trim()) return savedDevices;
    return savedDevices.filter(device => 
      device.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      device.id?.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [savedDevices, searchQuery]);

  // Filter connected devices based on search query
  const filteredConnectedDevices = useMemo(() => {
    if (!searchQuery.trim()) return connectedDevices;
    return connectedDevices.filter(device => 
      device.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      device.id?.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [connectedDevices, searchQuery]);

  return (
    <Box>
      <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
        <Button
          variant="contained"
          onClick={startScan}
          disabled={isScanning || isLoadingConnected}
          startIcon={isScanning ? <CircularProgress size={20} /> : <BluetoothIcon />}
          size="large"
          sx={{ flex: 1 }}
        >
          {isScanning ? 'Scanning for BLE Devices...' : 'Scan for BLE Devices'}
        </Button>
        
        <Button
          variant="outlined"
          onClick={loadConnectedDevices}
          disabled={isScanning || isLoadingConnected}
          startIcon={isLoadingConnected ? <CircularProgress size={20} /> : <BluetoothConnectedIcon />}
          size="large"
        >
          {isLoadingConnected ? 'Loading...' : 'Refresh'}
        </Button>
      </Box>

      {scanError && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          <AlertTitle>Bluetooth Scan Issues</AlertTitle>
          <Typography variant="body2" sx={{ whiteSpace: 'pre-line' }}>
            {scanError}
          </Typography>
        </Alert>
      )}

      {isScanning && (
        <Alert severity="info" sx={{ mb: 2 }}>
          <Typography variant="body2">
            Scanning for both BLE and Classic Bluetooth devices... This may take up to 15 seconds.
            Make sure your devices are powered on and discoverable.
          </Typography>
        </Alert>
      )}

      {/* Search Bar */}
      <TextField
        fullWidth
        variant="outlined"
        placeholder="Search devices by name or ID..."
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        sx={{ mb: 2 }}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon color="action" />
            </InputAdornment>
          ),
          endAdornment: searchQuery && (
            <InputAdornment position="end">
              <Button
                size="small"
                onClick={() => setSearchQuery('')}
                sx={{ minWidth: 'auto', p: 0.5 }}
              >
                <ClearIcon fontSize="small" />
              </Button>
            </InputAdornment>
          ),
        }}
      />

      {/* BLE Devices Section */}
      <Typography variant="subtitle1" gutterBottom>
        Bluetooth Low Energy (BLE) Devices ({filteredBleDevices.length}{bleDevices.length !== filteredBleDevices.length ? ` of ${bleDevices.length}` : ''})
      </Typography>
      <List sx={{ mb: 3, maxHeight: 200, overflow: 'auto', bgcolor: 'background.paper', borderRadius: 1 }}>
        {filteredBleDevices.length > 0 ? (
          filteredBleDevices.map(device => (
            <ListItem 
              key={device.id}
              secondaryAction={
                device.id === connectedDevice ? (
                  <Chip label="Connected" color="success" size="small" />
                ) : (
                  <Button 
                    size="small" 
                    variant="outlined"
                    onClick={() => connectDevice(device)}
                  >
                    Connect
                  </Button>
                )
              }
            >
              <ListItemIcon>
                <BluetoothIcon color={device.id === connectedDevice ? "success" : "primary"} />
              </ListItemIcon>
              <ListItemText 
                primary={device.name || 'Unnamed BLE Device'} 
                secondary={`ID: ${device.id} • Bluetooth Low Energy`}
              />
            </ListItem>
          ))
        ) : (
          <ListItem>
            <ListItemIcon>
              <BluetoothIcon color="disabled" />
            </ListItemIcon>
            <ListItemText 
              primary={searchQuery ? `No BLE devices found matching "${searchQuery}"` : "No BLE devices discovered"}
              secondary={searchQuery ? "Try adjusting your search term" : (isScanning ? "Scanning in progress..." : "Try scanning when ESP32, Arduino, or other BLE devices are nearby")}
            />
          </ListItem>
        )}
      </List>

      {/* Classic Bluetooth Devices Section */}
      <Typography variant="subtitle1" gutterBottom>
        Classic Bluetooth Devices ({filteredClassicDevices.length}{classicDevices.length !== filteredClassicDevices.length ? ` of ${classicDevices.length}` : ''})
      </Typography>
      <List sx={{ mb: 3, maxHeight: 200, overflow: 'auto', bgcolor: 'background.paper', borderRadius: 1 }}>
        {filteredClassicDevices.length > 0 ? (
          filteredClassicDevices.map(device => (
            <ListItem 
              key={device.id}
              secondaryAction={
                device.id === connectedDevice ? (
                  <Chip label="Connected" color="success" size="small" />
                ) : (
                  <Button 
                    size="small" 
                    variant="outlined"
                    onClick={() => connectDevice(device)}
                  >
                    Connect
                  </Button>
                )
              }
            >
              <ListItemIcon>
                <BluetoothConnectedIcon color={device.id === connectedDevice ? "success" : "primary"} />
              </ListItemIcon>
              <ListItemText 
                primary={device.name || 'Unnamed Classic Device'} 
                secondary={`ID: ${device.id} • Classic Bluetooth`}
              />
            </ListItem>
          ))
        ) : (
          <ListItem>
            <ListItemIcon>
              <BluetoothConnectedIcon color="disabled" />
            </ListItemIcon>
            <ListItemText 
              primary={searchQuery ? `No Classic devices found matching "${searchQuery}"` : "No Classic Bluetooth devices discovered"}
              secondary={searchQuery ? "Try adjusting your search term" : (isScanning ? "Scanning in progress..." : "Try scanning when headphones, speakers, or other Classic Bluetooth devices are nearby")}
            />
          </ListItem>
        )}
      </List>

      {/* Currently Connected Devices */}
      <Typography variant="subtitle1" gutterBottom>
        Devices Connected to Phone ({filteredConnectedDevices.length}{connectedDevices.length !== filteredConnectedDevices.length ? ` of ${connectedDevices.length}` : ''})
      </Typography>
      
      {connectedDevices.length === 0 && (
        <Alert severity="info" sx={{ mb: 2 }}>
          <Typography variant="body2" sx={{ mb: 1 }}>
            <strong>What types of devices can I connect to?</strong>
          </Typography>
          <Typography variant="body2" sx={{ mb: 1 }}>
            This app can detect and connect to both <strong>BLE</strong> and <strong>Classic Bluetooth</strong> devices.
          </Typography>
          <Typography variant="body2">
            • <strong>BLE devices:</strong> ESP32, Arduino, fitness trackers, sensors<br/>
            • <strong>Classic Bluetooth:</strong> Headphones, speakers, keyboards, mice<br/>
            • <strong>Both types</strong> will appear in their respective sections above
          </Typography>
        </Alert>
      )}
      
      <List sx={{ mb: 3, maxHeight: 200, overflow: 'auto', bgcolor: 'background.paper', borderRadius: 1 }}>
        {filteredConnectedDevices.length > 0 ? (
          filteredConnectedDevices.map(device => (
            <ListItem 
              key={device.id}
              secondaryAction={
                <Chip label="BLE Connected" color="info" size="small" />
              }
            >
              <ListItemIcon>
                <BluetoothConnectedIcon color="info" />
              </ListItemIcon>
              <ListItemText 
                primary={device.name || 'Connected BLE Device'} 
                secondary={`ID: ${device.id} • Bluetooth Low Energy`}
              />
            </ListItem>
          ))
        ) : (
          <ListItem>
            <ListItemIcon>
              <BluetoothIcon color="disabled" />
            </ListItemIcon>
            <ListItemText 
              primary={searchQuery ? `No BLE devices found matching "${searchQuery}"` : "No BLE devices connected via system Bluetooth"}
              secondary={searchQuery ? "Try adjusting your search term" : "Only Bluetooth Low Energy devices appear here (ESP32, Arduino, etc.)"}
            />
          </ListItem>
        )}
      </List>

      <Typography variant="subtitle1" gutterBottom>
        Saved Devices ({filteredSavedDevices.length}{savedDevices.length !== filteredSavedDevices.length ? ` of ${savedDevices.length}` : ''})
      </Typography>
      <List sx={{ maxHeight: 200, overflow: 'auto', bgcolor: 'background.paper', borderRadius: 1 }}>
        {filteredSavedDevices.length > 0 ? (
          filteredSavedDevices.map(device => (
            <ListItem 
              key={device.id}
              secondaryAction={
                device.id === connectedDevice ? (
                  <Button 
                    size="small" 
                    color="error"
                    onClick={disconnectDevice}
                  >
                    Disconnect
                  </Button>
                ) : null
              }
            >
              <ListItemIcon>
                {device.id === connectedDevice ? (
                  <BluetoothConnectedIcon color="success" />
                ) : (
                  <BluetoothIcon />
                )}
              </ListItemIcon>
              <ListItemText 
                primary={device.name || 'Unknown Device'} 
                secondary={device.id}
              />
            </ListItem>
          ))
        ) : (
          <ListItem>
            <ListItemText 
              primary={searchQuery ? `No saved devices found matching "${searchQuery}"` : "No saved devices"}
              secondary={searchQuery ? "Try adjusting your search term" : "Connect to devices to save them for later"}
            />
          </ListItem>
        )}
      </List>
    </Box>
  );
};