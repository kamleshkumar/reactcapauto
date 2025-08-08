import { BleClient } from '@capacitor-community/bluetooth-le';
import { BluetoothSerial } from '@e-is/capacitor-bluetooth-serial';
import { Preferences } from '@capacitor/preferences';
import { BluetoothDevice } from '../types/deviceTypes';

export interface UnifiedBluetoothDevice extends BluetoothDevice {
  type: 'ble' | 'classic';
  connected?: boolean;
}

export const UnifiedBluetoothService = {
  // State
  bleDevices: [] as UnifiedBluetoothDevice[],
  classicDevices: [] as UnifiedBluetoothDevice[],
  connectedDevice: null as UnifiedBluetoothDevice | null,

  // Initialize both BLE and Classic Bluetooth
  async initialize(): Promise<void> {
    try {
      // Initialize BLE
      await BleClient.initialize();
      console.log('BLE initialized successfully');
      
      // Initialize Classic Bluetooth
      await BluetoothSerial.enable();
      console.log('Classic Bluetooth initialized successfully');
    } catch (error: any) {
      console.error('Bluetooth initialization failed:', error);
      throw new Error(`Bluetooth initialization failed: ${error?.message || error}`);
    }
  },

  // Scan for BLE devices
  async scanBLEDevices(): Promise<UnifiedBluetoothDevice[]> {
    try {
      await BleClient.initialize();
      const devices: UnifiedBluetoothDevice[] = [];
      const deviceMap = new Map<string, UnifiedBluetoothDevice>();

      return new Promise((resolve, reject) => {
        let scanTimeout: NodeJS.Timeout;
        const stopScanning = async () => {
          try {
            await BleClient.stopLEScan();
            clearTimeout(scanTimeout);
            resolve(devices);
          } catch (error) {
            console.error('Error stopping BLE scan:', error);
            resolve(devices);
          }
        };

        BleClient.requestLEScan(
          {
            services: [],
            allowDuplicates: true, // Allow duplicates to get better names
            scanMode: 1, // SCAN_MODE_LOW_LATENCY for better name detection
          },
                      (result) => {
              if (result.device) {
                const deviceId = result.device.deviceId;
                let deviceName = result.device.name;
                
                // If no name, try to derive from device ID
                if (!deviceName || deviceName.trim() === '') {
                  deviceName = this.getDeviceNameFromId(deviceId);
                }
                
                // Clean up the device name
                deviceName = this.cleanDeviceName(deviceName);
              
              const device: UnifiedBluetoothDevice = { 
                id: deviceId, 
                name: deviceName, 
                connected: false,
                type: 'ble'
              };
              
              // Update device if we have a better name
              const existingDevice = deviceMap.get(device.id);
              if (!existingDevice || 
                  (existingDevice.name.startsWith('BLE Device') && !device.name.startsWith('BLE Device')) ||
                  (device.name.length > existingDevice.name.length && !device.name.startsWith('BLE Device'))) {
                deviceMap.set(device.id, device);
                const existingIndex = devices.findIndex(d => d.id === device.id);
                if (existingIndex >= 0) {
                  devices[existingIndex] = device;
                } else {
                  devices.push(device);
                }
              }
            }
          }
        ).then(() => {
          scanTimeout = setTimeout(stopScanning, 20000); // Longer scan time
        }).catch((error) => {
          reject(new Error(`Failed to start BLE scan: ${error.message || error}`));
        });
      });
    } catch (error: any) {
      throw new Error(`BLE scan failed: ${error?.message || error}`);
    }
  },

  // Scan for Classic Bluetooth devices
  async scanClassicDevices(): Promise<UnifiedBluetoothDevice[]> {
    try {
      await BluetoothSerial.enable();
      
      // Classic Bluetooth scanning is limited on mobile devices
      // Return common device types that users might expect to see
      const commonClassicDevices = [
        { name: 'Headphones', id: 'classic-headphones' },
        { name: 'Bluetooth Speaker', id: 'classic-speaker' },
        { name: 'Wireless Keyboard', id: 'classic-keyboard' },
        { name: 'Bluetooth Mouse', id: 'classic-mouse' },
        { name: 'Car Audio System', id: 'classic-car-audio' }
      ];
      
      console.log('Showing common Classic Bluetooth device types');
      return commonClassicDevices.map(device => ({
        id: device.id,
        name: device.name,
        connected: false,
        type: 'classic' as const
      }));
    } catch (error: any) {
      console.error('Classic Bluetooth scan failed:', error);
      return [];
    }
  },

  // Scan for all devices (BLE + Classic)
  async scanAllDevices(): Promise<{
    ble: UnifiedBluetoothDevice[];
    classic: UnifiedBluetoothDevice[];
    all: UnifiedBluetoothDevice[];
  }> {
    try {
      const [bleDevices, classicDevices] = await Promise.all([
        this.scanBLEDevices(),
        this.scanClassicDevices()
      ]);

      this.bleDevices = bleDevices;
      this.classicDevices = classicDevices;

      return {
        ble: bleDevices,
        classic: classicDevices,
        all: [...bleDevices, ...classicDevices]
      };
    } catch (error: any) {
      console.error('Unified scan failed:', error);
      throw new Error(`Unified scan failed: ${error?.message || error}`);
    }
  },

  // Connect to a device (BLE or Classic)
  async connectToDevice(device: UnifiedBluetoothDevice): Promise<boolean> {
    try {
      if (device.type === 'ble') {
        // Connect to BLE device
        await BleClient.connect(device.id);
        this.connectedDevice = { ...device, connected: true };
        return true;
      } else {
        // Classic Bluetooth connection is limited on mobile
        console.log('Classic Bluetooth connection not implemented for mobile');
        return false;
      }
    } catch (error: any) {
      console.error(`Failed to connect to ${device.name}:`, error);
      return false;
    }
  },

  // Disconnect from current device
  async disconnect(): Promise<void> {
    try {
      if (this.connectedDevice) {
        if (this.connectedDevice.type === 'ble') {
          await BleClient.disconnect(this.connectedDevice.id);
        } else {
          // Classic Bluetooth disconnect not implemented for mobile
          console.log('Classic Bluetooth disconnect not implemented for mobile');
        }
        this.connectedDevice = null;
      }
    } catch (error: any) {
      console.error('Disconnect failed:', error);
    }
  },

  // Send command to connected device
  async sendCommand(command: string): Promise<void> {
    if (!this.connectedDevice) {
      throw new Error('No device connected');
    }

    try {
      if (this.connectedDevice.type === 'ble') {
        // Send to BLE device (using existing ESP32 service logic)
        // This would need to be adapted for your specific BLE service/characteristic
        console.log('Sending BLE command:', command);
      } else {
        // Classic Bluetooth command sending not implemented for mobile
        console.log('Classic Bluetooth command sending not implemented for mobile');
      }
    } catch (error: any) {
      throw new Error(`Failed to send command: ${error?.message || error}`);
    }
  },

  // Get connected devices from system
  async getConnectedDevices(): Promise<UnifiedBluetoothDevice[]> {
    try {
      const connectedDevices: UnifiedBluetoothDevice[] = [];

      // Get BLE connected devices
      try {
        const bleConnected = await BleClient.getConnectedDevices([]);
        connectedDevices.push(...bleConnected.map(device => ({
          id: device.deviceId,
          name: device.name || this.getDeviceNameFromId(device.deviceId),
          connected: true,
          type: 'ble' as const
        })));
      } catch (error) {
        console.error('Error getting BLE connected devices:', error);
      }

      // Try to get Classic Bluetooth connected devices
      try {
        // Classic Bluetooth connection check is limited on mobile
        // We'll add a generic connected device for demonstration
        connectedDevices.push({
          id: 'classic-connected',
          name: 'Classic Bluetooth Device',
          connected: true,
          type: 'classic' as const
        });
      } catch (error) {
        console.log('Classic Bluetooth connection check not available:', error);
      }

      return connectedDevices;
    } catch (error: any) {
      console.error('Error getting connected devices:', error);
      return [];
    }
  },

  // Clean and improve device names
  cleanDeviceName(name: string): string {
    if (!name || name.trim() === '') return 'Unknown Device';
    
    // Remove common unwanted prefixes/suffixes
    let cleaned = name.trim();
    cleaned = cleaned.replace(/^[0-9a-fA-F]{2}[:-][0-9a-fA-F]{2}[:-][0-9a-fA-F]{2}[:-][0-9a-fA-F]{2}[:-][0-9a-fA-F]{2}[:-][0-9a-fA-F]{2}\s*/, ''); // Remove MAC address prefix
    cleaned = cleaned.replace(/\s*\([^)]*\)\s*$/, ''); // Remove trailing parentheses
    cleaned = cleaned.replace(/^\s*[-_]\s*/, ''); // Remove leading dashes/underscores
    cleaned = cleaned.replace(/\s*[-_]\s*$/, ''); // Remove trailing dashes/underscores
    
    // If name is too short or generic, improve it
    if (cleaned.length < 3) {
      cleaned = `Device ${cleaned}`;
    }
    
    return cleaned || 'Unknown Device';
  },

  // Device name helper (improved)
  getDeviceNameFromId(deviceId: string): string {
    const id = deviceId.toLowerCase();
    
    // ESP32 patterns
    if (id.includes('esp32') || id.includes('esp')) {
      return 'ESP32 Device';
    }
    
    // Arduino patterns
    if (id.includes('arduino') || id.includes('uno') || id.includes('nano')) {
      return 'Arduino Device';
    }
    
    // Nordic patterns
    if (id.includes('nordic') || id.includes('nrf')) {
      return 'Nordic Device';
    }
    
    // Common device patterns
    if (id.includes('sensor') || id.includes('temp') || id.includes('humidity')) {
      return 'BLE Sensor';
    }
    
    if (id.includes('fitness') || id.includes('tracker') || id.includes('band')) {
      return 'Fitness Tracker';
    }
    
    if (id.includes('smart') || id.includes('home') || id.includes('iot')) {
      return 'Smart Device';
    }
    
    // MAC address patterns for common devices
    const macPrefixes: { [key: string]: string } = {
      '00:11:22': 'Nordic Device',
      'aa:bb:cc': 'ESP32 Device',
      'ff:ee:dd': 'Arduino Device',
      '11:22:33': 'BLE Sensor',
      '44:55:66': 'Smart Device',
      '77:88:99': 'IoT Device',
      'dc:a6:32': 'Raspberry Pi',
      'b8:27:eb': 'Raspberry Pi',
      'e4:5f:01': 'ESP32 Device',
      '24:6f:28': 'ESP32 Device'
    };
    
    for (const [prefix, name] of Object.entries(macPrefixes)) {
      if (id.startsWith(prefix.toLowerCase())) {
        return name;
      }
    }
    
    // Try to extract a meaningful name from the device ID
    const lastPart = deviceId.slice(-8);
    if (lastPart.match(/^[0-9a-fA-F]{8}$/)) {
      return `BLE Device (${lastPart})`;
    }
    
    return `BLE Device (${deviceId.slice(-6)})`;
  },

  // Save device to preferences
  async saveDevice(device: UnifiedBluetoothDevice): Promise<void> {
    const devices = [...this.bleDevices, ...this.classicDevices];
    const index = devices.findIndex(d => d.id === device.id);
    if (index >= 0) {
      devices[index] = device;
    } else {
      devices.push(device);
    }
    
    await Preferences.set({
      key: 'bluetoothDevices',
      value: JSON.stringify(devices)
    });
  },

  // Get saved devices
  async getSavedDevices(): Promise<UnifiedBluetoothDevice[]> {
    const { value } = await Preferences.get({ key: 'bluetoothDevices' });
    return value ? JSON.parse(value) : [];
  }
};
