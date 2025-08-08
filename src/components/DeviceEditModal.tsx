import React from 'react';
import { 
  Dialog, DialogTitle, DialogContent, DialogActions, 
  Button, Box 
} from '@mui/material';
import { DeviceConfig } from '../types/deviceTypes';

interface DeviceEditModalProps {
  open: boolean;
  device: DeviceConfig | null;
  onClose: () => void;
  onSave: (device: DeviceConfig) => void;
  onDelete?: () => void;
}

export const DeviceEditModal: React.FC<DeviceEditModalProps> = ({ 
  open, device, onClose, onSave, onDelete 
}) => {
  const [editedDevice, setEditedDevice] = React.useState<DeviceConfig>({
    id: '',
    name: '',
    location: '',
    onCommand: '',
    offCommand: '',
    type: 'light'
  });

  React.useEffect(() => {
    if (device) {
      setEditedDevice(device);
    }
  }, [device]);


  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{device ? 'Edit Device' : 'Add New Device'}</DialogTitle>
      <DialogContent>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 2 }}>
          {/* Form fields remain the same */}
        </Box>
      </DialogContent>
      <DialogActions>
        {onDelete && (
          <Button onClick={onDelete} color="error">
            Delete
          </Button>
        )}
        <Button onClick={onClose}>Cancel</Button>
        <Button 
          onClick={() => {
            onSave(editedDevice);
            onClose();
          }}
          variant="contained"
        >
          Save
        </Button>
      </DialogActions>
    </Dialog>
  );
};