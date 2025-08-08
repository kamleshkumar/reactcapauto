import React, { useState, useEffect, useMemo } from 'react';
import { 
  Box, 
  Button, 
  TextField, 
  Select, 
  MenuItem, 
  Typography,
  CircularProgress,
  FormControl,
  InputLabel,
  List,
  ListItem,
  ListItemText,
  ListItemButton,
  Divider,
  InputAdornment,
  Alert
} from '@mui/material';
import WifiIcon from '@mui/icons-material/Wifi';
import SearchIcon from '@mui/icons-material/Search';
import ClearIcon from '@mui/icons-material/Clear';
import { ESP32Service } from '../services/esp32.service';
import { WiFiNetwork } from '../types/deviceTypes';

export const WiFiSettings = ({ 
  onConfigure 
}: { 
  onConfigure: (ssid: string, password: string) => Promise<void> 
}) => {
  const [networks, setNetworks] = useState<WiFiNetwork[]>([]);
  const [availableNetworks, setAvailableNetworks] = useState<string[]>([]);
  const [selectedNetwork, setSelectedNetwork] = useState('');
  const [customNetwork, setCustomNetwork] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [status, setStatus] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadSavedNetworks();
    scanAvailableNetworks(); // Auto-scan on load
  }, []);

  const loadSavedNetworks = async () => {
    setIsLoading(true);
    try {
      const savedNetworks = await ESP32Service.getSavedNetworks();
      setNetworks(savedNetworks);
    } catch (error) {
      console.error('Error loading networks:', error);
      setStatus('Failed to load saved networks');
    } finally {
      setIsLoading(false);
    }
  };

  const scanAvailableNetworks = async () => {
    setIsScanning(true);
    try {
      // In a real implementation, this would request WiFi networks from your ESP32
      // For now, we'll show some common network patterns + user guidance
      const commonNetworks = [
        'WiFi-Network', 'Home-WiFi', 'Office-WiFi', 'Guest-Network',
        'MyRouter', 'TP-Link', 'Netgear', 'Linksys', 'ASUS',
        'Home_5G', 'Office_5G', 'Guest_5G'
      ];
      
      // Add some delay to simulate scanning
      await new Promise(resolve => setTimeout(resolve, 3000));
      setAvailableNetworks(commonNetworks);
      setStatus('Showing common network patterns. Your ESP32 can provide actual nearby networks.');
    } catch (error) {
      console.error('WiFi scan failed:', error);
      setStatus('Scan failed. Enter network name manually or connect ESP32 for real networks.');
      setAvailableNetworks([]);
    } finally {
      setIsScanning(false);
    }
  };

  const handleConfigure = async () => {
    const ssid = selectedNetwork || customNetwork;
    if (!ssid || !password) {
      setStatus('SSID and password are required');
      return;
    }

    setIsLoading(true);
    setStatus('Configuring...');
    
    try {
      await onConfigure(ssid, password);
      setStatus('Successfully configured!');
      
      if (!networks.some(n => n.ssid === ssid)) {
        setNetworks([...networks, { ssid }]);
      }
    } catch (error) {
      console.error('Configuration failed:', error);
      setStatus('Configuration failed');
    } finally {
      setIsLoading(false);
      setTimeout(() => setStatus(''), 3000);
    }
  };

  // Filter available networks based on search query
  const filteredAvailableNetworks = useMemo(() => {
    if (!searchQuery.trim()) return availableNetworks;
    return availableNetworks.filter(ssid => 
      ssid.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [availableNetworks, searchQuery]);

  // Filter saved networks based on search query
  const filteredSavedNetworks = useMemo(() => {
    if (!searchQuery.trim()) return networks;
    return networks.filter(network => 
      network.ssid.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [networks, searchQuery]);

  return (
    <Box>
      {/* Search Bar */}
      <TextField
        fullWidth
        variant="outlined"
        placeholder="Search WiFi networks..."
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        sx={{ mb: 3 }}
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

      {/* Available Networks */}
      <Box sx={{ mb: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography variant="subtitle1">
            Available Networks ({filteredAvailableNetworks.length}{availableNetworks.length !== filteredAvailableNetworks.length ? ` of ${availableNetworks.length}` : ''})
          </Typography>
          <Button 
            size="small" 
            onClick={scanAvailableNetworks}
            disabled={isScanning}
            startIcon={isScanning ? <CircularProgress size={16} /> : <WifiIcon />}
          >
            {isScanning ? 'Scanning...' : 'Scan'}
          </Button>
        </Box>
        
        {availableNetworks.length === 0 && !isScanning && (
          <Alert severity="info" sx={{ mb: 2 }}>
            <Typography variant="body2">
              <strong>Note:</strong> These are common network patterns. For real nearby networks, connect your ESP32 which can scan and send actual WiFi lists to this app.
            </Typography>
          </Alert>
        )}
        
        <List sx={{ maxHeight: 200, overflow: 'auto', bgcolor: 'background.paper', borderRadius: 1 }}>
          {filteredAvailableNetworks.length > 0 ? (
            filteredAvailableNetworks.map(ssid => (
              <ListItemButton 
                key={ssid}
                onClick={() => {
                  setSelectedNetwork(ssid);
                  setCustomNetwork('');
                  setPassword('');
                }}
                selected={selectedNetwork === ssid}
              >
                <WifiIcon sx={{ mr: 2 }} />
                <ListItemText primary={ssid} />
              </ListItemButton>
            ))
          ) : (
            <ListItem>
              <ListItemText 
                primary={searchQuery ? `No networks found matching "${searchQuery}"` : (isScanning ? "Scanning for networks..." : "No networks found")}
                secondary={searchQuery ? "Try adjusting your search term" : (isScanning ? "Please wait..." : "Click Scan to refresh or enter network manually below")}
              />
            </ListItem>
          )}
        </List>
      </Box>

      <Divider sx={{ my: 2 }} />

      {/* Manual Network Entry */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="subtitle1" gutterBottom>
          Manual Network Entry
        </Typography>
        <TextField
          label="Enter WiFi Network Name"
          fullWidth
          value={customNetwork}
          onChange={(e) => {
            setCustomNetwork(e.target.value);
            setSelectedNetwork('');
          }}
          placeholder="e.g., MyWiFi, Home_5G, Office_Guest"
          sx={{ mb: 2 }}
          disabled={isLoading}
        />
      </Box>

      <Divider sx={{ my: 2 }} />

      {/* Saved Networks */}
      <FormControl fullWidth sx={{ mb: 2 }}>
        <InputLabel>Saved Networks ({filteredSavedNetworks.length}{networks.length !== filteredSavedNetworks.length ? ` of ${networks.length}` : ''})</InputLabel>
        <Select
          value={selectedNetwork}
          onChange={(e) => {
            setSelectedNetwork(e.target.value as string);
            setCustomNetwork('');
            const network = networks.find(n => n.ssid === e.target.value);
            if (network?.password) {
              setPassword(network.password);
            }
          }}
          label={`Saved Networks (${filteredSavedNetworks.length}${networks.length !== filteredSavedNetworks.length ? ` of ${networks.length}` : ''})`}
          disabled={isLoading}
        >
          <MenuItem value="">Select a network</MenuItem>
          {filteredSavedNetworks.map(network => (
            <MenuItem key={network.ssid} value={network.ssid}>
              {network.ssid}
            </MenuItem>
          ))}
        </Select>
      </FormControl>



      <TextField
        label="Password"
        type="password"
        fullWidth
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        sx={{ mb: 2 }}
        disabled={isLoading}
      />

      <Button
        variant="contained"
        onClick={handleConfigure}
        disabled={isLoading || (!selectedNetwork && !customNetwork) || !password}
        fullWidth
        sx={{ mb: 2 }}
      >
        {isLoading ? (
          <CircularProgress size={24} color="inherit" />
        ) : (
          'Configure WiFi'
        )}
      </Button>

      {status && (
        <Typography 
          color={status.includes('failed') ? 'error' : 'success'}
          align="center"
          sx={{ mb: 2 }}
        >
          {status}
        </Typography>
      )}

      <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
        <strong>How it works:</strong><br/>
        1. Connect to your ESP32 via Bluetooth first<br/>
        2. Enter or select a WiFi network name<br/>
        3. Enter the network password<br/>
        4. The app sends WiFi credentials to your ESP32<br/>
        5. Your ESP32 connects to the WiFi network
      </Typography>
    </Box>
  );
};