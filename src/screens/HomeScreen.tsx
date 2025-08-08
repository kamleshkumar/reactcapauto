import React, { useState } from 'react';
import { Box, Button, IconButton, Typography } from '@mui/material';
import SettingsIcon from '@mui/icons-material/Settings';
import TerminalIcon from '@mui/icons-material/Code';
import MusicNoteIcon from '@mui/icons-material/MusicNote';
import AddIcon from '@mui/icons-material/Add';
import { DeviceCard } from '../components/DeviceCard';
import { DeviceEditModal } from '../components/DeviceEditModal';
import { DeviceConfig } from '../types/deviceTypes';

interface HomeScreenProps {
  devices: DeviceConfig[];
  onAddDevice: (device: DeviceConfig) => void;
  onUpdateDevice: (device: DeviceConfig) => void;
  onDeleteDevice: (id: string) => void;
  onToggleDevice: (deviceId: string, command: string) => void;
  onOpenSettings: () => void;
  onOpenTerminal: () => void;
  onOpenAudio: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  devices,
  onAddDevice,
  onUpdateDevice,
  onDeleteDevice,
  onToggleDevice,
  onOpenSettings,
  onOpenTerminal,
  onOpenAudio
}) => {
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [currentDevice, setCurrentDevice] = useState<DeviceConfig | null>(null);

  const handleEditDevice = (device: DeviceConfig) => {
    setCurrentDevice(device);
    setEditModalOpen(true);
  };

  const handleAddDevice = () => {
    setCurrentDevice({
      id: `device-${Date.now()}`,
      name: 'New Device',
      location: 'Living Room',
      onCommand: '1',
      offCommand: '0',
      type: 'light'
    });
    setEditModalOpen(true);
  };

  const handleSaveDevice = (device: DeviceConfig) => {
    if (devices.some(d => d.id === device.id)) {
      onUpdateDevice(device);
    } else {
      onAddDevice(device);
    }
  };

  return (
    <Box sx={{
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      minHeight: '100vh',
      p: 3,
      position: 'relative'
    }}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
        <IconButton onClick={onOpenSettings}>
          <SettingsIcon sx={{ color: 'white' }} />
        </IconButton>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <IconButton onClick={onOpenAudio}>
            <MusicNoteIcon sx={{ color: 'white' }} />
          </IconButton>
          <IconButton onClick={onOpenTerminal}>
            <TerminalIcon sx={{ color: 'white' }} />
          </IconButton>
        </Box>
      </Box>

      {/* Title */}
      <Typography variant="h4" sx={{ color: 'white', mb: 3 }}>
        Welcome Home
      </Typography>

      {/* Devices Grid */}
      <Box sx={{ 
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
        gap: 2,
        mb: 4
      }}>
        {devices.map(device => (
          <DeviceCard 
            key={device.id}
            device={device}
            onToggle={() => onToggleDevice(device.id, device.status ? device.offCommand : device.onCommand)}
            onEdit={() => handleEditDevice(device)}
          />
        ))}
      </Box>

      {/* Add Device Button */}
      <Button
        variant="contained"
        startIcon={<AddIcon />}
        sx={{
          position: 'fixed',
          bottom: 24,
          right: 24,
          borderRadius: '50%',
          width: 56,
          height: 56,
          minWidth: 0,
          boxShadow: 3
        }}
        onClick={handleAddDevice}
      />

      {/* Edit Modal */}
      <DeviceEditModal
        open={editModalOpen}
        device={currentDevice}
        onClose={() => setEditModalOpen(false)}
        onSave={handleSaveDevice}
        onDelete={() => {
          if (currentDevice) {
            onDeleteDevice(currentDevice.id);
            setEditModalOpen(false);
          }
        }}
      />
    </Box>
  );
};