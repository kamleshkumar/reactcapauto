// src/components/DeviceCard.tsx
import React from 'react';
import { Card, CardContent, Typography, Switch, IconButton, Box } from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import { DeviceConfig } from '../types';

interface DeviceCardProps {
  device: DeviceConfig;
  onToggle: (deviceId: string, command: string) => void;
  onEdit: (device: DeviceConfig) => void;
}

export const DeviceCard: React.FC<DeviceCardProps> = ({ device, onToggle, onEdit }) => {
  const handleToggle = () => {
    onToggle(device.id, device.status ? device.offCommand : device.onCommand);
  };

  return (
    <Card sx={{ borderRadius: 2, height: '100%' }}>
      <CardContent>
        <Typography variant="subtitle2" color="text.secondary">
          {device.location}
        </Typography>
        <Typography variant="h6" sx={{ mb: 1 }}>
          {device.name}
        </Typography>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Switch 
            checked={device.status || false}
            onChange={handleToggle}
            color="primary"
          />
          <IconButton 
            size="small" 
            onClick={() => onEdit(device)}
            aria-label="edit device"
          >
            <EditIcon fontSize="small" />
          </IconButton>
        </Box>
      </CardContent>
    </Card>
  );
};