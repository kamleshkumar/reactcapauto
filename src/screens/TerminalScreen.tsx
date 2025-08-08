import React, { useState, useEffect } from 'react';
import { 
  Box, 
  Button, 
  TextField, 
  Typography, 
  List, 
  ListItem, 
  ListItemText,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  CircularProgress
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { ESP32Service } from '../services/esp32.service';
import { BluetoothDevice } from '../types/deviceTypes';

export const TerminalScreen = ({
  onBack,
  onSendCommand
}: {
  onBack: () => void;
  onSendCommand: (deviceId: string, command: string) => Promise<void>;
}) => {
  const [command, setCommand] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [selectedDevice, setSelectedDevice] = useState('');
  const [devices, setDevices] = useState<BluetoothDevice[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    loadConnectedDevices();
  }, []);

  const loadConnectedDevices = async () => {
    try {
      const savedDevices = await ESP32Service.getSavedDevices();
      const connectedDevices = savedDevices.filter(device => device.connected);
      setDevices(connectedDevices);
      if (connectedDevices.length > 0) {
        setSelectedDevice(connectedDevices[0].id);
      }
    } catch (error) {
      console.error('Error loading devices:', error);
    }
  };

  const handleSend = async () => {
    if (!command.trim() || !selectedDevice) return;
    
    setIsLoading(true);
    try {
      await onSendCommand(selectedDevice, command);
      setHistory(prev => [`> ${command}`, ...prev]);
      setCommand('');
    } catch (error) {
      console.error('Command failed:', error);
      setHistory(prev => [`! Error: ${error}`, ...prev]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Box sx={{ p: 3, bgcolor: 'background.default', minHeight: '100vh' }}>
      <Button startIcon={<ArrowBackIcon />} onClick={onBack} sx={{ mb: 2 }}>
        Back
      </Button>

      <Typography variant="h5" sx={{ mb: 3 }}>
        Terminal
      </Typography>

      <FormControl fullWidth sx={{ mb: 2 }}>
        <InputLabel>Select Device</InputLabel>
        <Select
          value={selectedDevice}
          onChange={(e) => setSelectedDevice(e.target.value as string)}
          label="Select Device"
        >
          {devices.map(device => (
            <MenuItem key={device.id} value={device.id}>
              {device.name} ({device.id.slice(0, 8)}...)
            </MenuItem>
          ))}
        </Select>
      </FormControl>

      <Box sx={{ 
        bgcolor: 'background.paper', 
        borderRadius: 1, 
        p: 2, 
        mb: 2,
        height: '300px',
        overflow: 'auto'
      }}>
        <List dense>
          {history.map((item, index) => (
            <ListItem key={index}>
              <ListItemText 
                primary={item} 
                primaryTypographyProps={{ 
                  fontFamily: 'monospace',
                  color: item.startsWith('!') ? 'error.main' : 'text.primary'
                }}
              />
            </ListItem>
          ))}
        </List>
      </Box>

      <Box sx={{ display: 'flex', gap: 1 }}>
        <TextField
          fullWidth
          variant="outlined"
          placeholder="Enter command"
          value={command}
          onChange={(e) => setCommand(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleSend()}
          disabled={!selectedDevice || isLoading}
        />
        <Button 
          variant="contained" 
          onClick={handleSend}
          disabled={!command.trim() || !selectedDevice || isLoading}
          sx={{ minWidth: 100 }}
        >
          {isLoading ? <CircularProgress size={24} /> : 'Send'}
        </Button>
      </Box>
    </Box>
  );
};