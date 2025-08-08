import React, { useState } from 'react';
import { createTheme, ThemeProvider, CssBaseline } from '@mui/material';
import { HomeScreen } from './screens/HomeScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { TerminalScreen } from './screens/TerminalScreen';
import { AudioPlayerScreen } from './screens/AudioPlayerScreen';
import { ESP32Service } from './services/esp32.service';
import { DeviceConfig } from './types/deviceTypes';

const theme = createTheme({
  palette: {
    mode: 'dark',
    primary: {
      main: '#2196F3',
    },
    secondary: {
      main: '#9C27B0',
    },
    background: {
      default: '#121212',
      paper: '#1E1E1E',
    },
  },
});

function App() {
  const [currentScreen, setCurrentScreen] = useState<'home'|'settings'|'terminal'|'audio'>('home');
  const [devices, setDevices] = useState<DeviceConfig[]>([]);

  const handleAddDevice = (device: DeviceConfig) => {
    setDevices([...devices, device]);
  };

  const handleUpdateDevice = (updatedDevice: DeviceConfig) => {
    setDevices(devices.map(d => d.id === updatedDevice.id ? updatedDevice : d));
  };

  const handleDeleteDevice = (id: string) => {
    setDevices(devices.filter(d => d.id !== id));
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      {currentScreen === 'home' && (
        <HomeScreen 
          devices={devices}
          onAddDevice={handleAddDevice}
          onUpdateDevice={handleUpdateDevice}
          onDeleteDevice={handleDeleteDevice}
          onToggleDevice={ESP32Service.sendCommand}
          onOpenSettings={() => setCurrentScreen('settings')}
          onOpenTerminal={() => setCurrentScreen('terminal')}
          onOpenAudio={() => setCurrentScreen('audio')}
        />
      )}
      {currentScreen === 'settings' && (
        <SettingsScreen 
          onBack={() => setCurrentScreen('home')}
        />
      )}
                   {currentScreen === 'terminal' && (
               <TerminalScreen
                 onBack={() => setCurrentScreen('home')}
                 onSendCommand={ESP32Service.sendCommand}
               />
             )}
             {currentScreen === 'audio' && (
               <AudioPlayerScreen
                 onBack={() => setCurrentScreen('home')}
               />
             )}
    </ThemeProvider>
  );
}

export default App;