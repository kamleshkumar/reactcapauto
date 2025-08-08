import { BleClient, BleDevice } from '@capacitor-community/bluetooth-le';
import { Preferences } from '@capacitor/preferences';
import { DeviceConfig, BluetoothDevice, WiFiNetwork } from '../types/deviceTypes';

export const ESP32Service = {
  connectedDevices: new Map<string, BluetoothDevice>(),
  messageHistory: [] as string[],
  deviceConfigs: [] as DeviceConfig[],
  wifiNetworks: [] as WiFiNetwork[],

  // Initialization
  async initialize(): Promise<void> {
    await BleClient.initialize();
    await this.getDeviceConfigs();
    await this.getSavedNetworks();
  },

  // Device Configuration Management
  async saveDeviceConfig(device: DeviceConfig): Promise<void> {
    const index = this.deviceConfigs.findIndex(d => d.id === device.id);
    if (index >= 0) {
      this.deviceConfigs[index] = device;
    } else {
      this.deviceConfigs.push(device);
    }
    await Preferences.set({ 
      key: 'deviceConfigs', 
      value: JSON.stringify(this.deviceConfigs) 
    });
  },

  async getDeviceConfigs(): Promise<DeviceConfig[]> {
    const { value } = await Preferences.get({ key: 'deviceConfigs' });
    this.deviceConfigs = value ? JSON.parse(value) : [];
    return this.deviceConfigs;
  },

  // Bluetooth Device Management
  async getSavedDevices(): Promise<BluetoothDevice[]> {
    const { value } = await Preferences.get({ key: 'savedBluetoothDevices' });
    return value ? JSON.parse(value) : [];
  },

  async saveBluetoothDevice(device: BluetoothDevice): Promise<void> {
    const devices = await this.getSavedDevices();
    const index = devices.findIndex(d => d.id === device.id);
    
    if (index >= 0) {
      devices[index] = device;
    } else {
      devices.push(device);
    }
    
    await Preferences.set({ 
      key: 'savedBluetoothDevices', 
      value: JSON.stringify(devices) 
    });
  },

  // WiFi Network Management
  async getSavedNetworks(): Promise<WiFiNetwork[]> {
    const { value } = await Preferences.get({ key: 'wifiNetworks' });
    this.wifiNetworks = value ? JSON.parse(value) : [];
    
    // Add some example networks if none exist (for demonstration)
    if (this.wifiNetworks.length === 0) {
      this.wifiNetworks = [
        { ssid: 'Example-Home-WiFi' },
        { ssid: 'Example-Office-5G' },
        { ssid: 'Example-Guest-Network' }
      ];
      // Save the example networks
      await this.saveWiFiNetwork({ ssid: 'Example-Home-WiFi' });
      await this.saveWiFiNetwork({ ssid: 'Example-Office-5G' });
      await this.saveWiFiNetwork({ ssid: 'Example-Guest-Network' });
    }
    
    return this.wifiNetworks;
  },

  async saveWiFiNetwork(network: WiFiNetwork): Promise<void> {
    const index = this.wifiNetworks.findIndex(n => n.ssid === network.ssid);
    if (index >= 0) {
      this.wifiNetworks[index] = network;
    } else {
      this.wifiNetworks.push(network);
    }
    await Preferences.set({
      key: 'wifiNetworks',
      value: JSON.stringify(this.wifiNetworks)
    });
  },

  // Get devices already connected to the phone
  async getConnectedDevices(): Promise<BluetoothDevice[]> {
    try {
      console.log('Getting connected devices...');
      await BleClient.initialize();
      
      // Get devices connected via system Bluetooth
      const connectedDevices = await BleClient.getConnectedDevices([]);
      console.log('System connected devices:', connectedDevices);
      
      const devices: BluetoothDevice[] = connectedDevices.map(device => ({
        id: device.deviceId,
        name: device.name || this.getDeviceNameFromId(device.deviceId),
        connected: true
      }));
      
      console.log('Processed connected devices:', devices);
      return devices;
    } catch (error: any) {
      console.error('Error getting connected devices:', error);
      // Return empty array if getting connected devices fails
      return [];
    }
  },

  // Bluetooth Operations
  async scanDevices(): Promise<BluetoothDevice[]> {
    try {
      console.log('Starting BLE scan...');
      
      // Initialize BLE client
      await BleClient.initialize();
      console.log('BLE Client initialized');
      
      const devices: BluetoothDevice[] = [];
      const deviceMap = new Map<string, BluetoothDevice>();
      
      // Create a promise that resolves when scanning is complete
      return new Promise((resolve, reject) => {
        let scanTimeout: NodeJS.Timeout;
        
        const stopScanning = async () => {
          try {
            await BleClient.stopLEScan();
            console.log('Scanning stopped. Found devices:', devices.length);
            clearTimeout(scanTimeout);
            resolve(devices);
          } catch (error) {
            console.error('Error stopping scan:', error);
            resolve(devices); // Still return found devices
          }
        };
        
        // Start the scan
        BleClient.requestLEScan(
          { 
            services: [], // Empty array scans for all devices
            allowDuplicates: false,
            scanMode: 2, // SCAN_MODE_BALANCED for better name detection
          },
          (result) => {
            console.log('BLE scan result:', result);
            
            if (result.device) {
              const deviceId = result.device.deviceId;
              
              // Try multiple sources for device name
              let deviceName = result.device.name;
              
              // If no name, try to extract from advertisement data or create a meaningful fallback
              if (!deviceName || deviceName.trim() === '') {
                // Check if it's a common device type based on ID pattern
                deviceName = this.getDeviceNameFromId(deviceId);
              }
              
              console.log(`Found device: ${deviceName} (${deviceId})`);
              console.log('Full device data:', result.device);
              
              const device: BluetoothDevice = {
                id: deviceId,
                name: deviceName,
                connected: false
              };
              
              // Use Map to avoid duplicates, but update if we get a better name
              const existingDevice = deviceMap.get(device.id);
              if (!existingDevice || (existingDevice.name.startsWith('BLE Device') && !device.name.startsWith('BLE Device'))) {
                deviceMap.set(device.id, device);
                
                // Update devices array
                const existingIndex = devices.findIndex(d => d.id === device.id);
                if (existingIndex >= 0) {
                  devices[existingIndex] = device;
                } else {
                  devices.push(device);
                }
                
                console.log(`Added/Updated device: ${device.name}`);
              }
            }
          }
        ).then(() => {
          console.log('BLE scan started successfully');
          
          // Stop scanning after 15 seconds
          scanTimeout = setTimeout(stopScanning, 15000);
        }).catch((error) => {
          console.error('Failed to start BLE scan:', error);
          reject(new Error(`Failed to start Bluetooth scan: ${error.message || error}`));
        });
      });
      
    } catch (error: any) {
      console.error('Scan devices error:', error);
      throw new Error(`Bluetooth scan failed: ${error?.message || error}`);
    }
  },

  // Helper method to generate meaningful device names from device ID patterns
  getDeviceNameFromId(deviceId: string): string {
    const id = deviceId.toLowerCase();
    
    // Common device patterns
    if (id.includes('esp32') || id.startsWith('24:')) {
      return `ESP32 Device (${deviceId.slice(-8)})`;
    }
    if (id.includes('arduino') || id.includes('nano') || id.includes('uno')) {
      return `Arduino Device (${deviceId.slice(-8)})`;
    }
    if (id.includes('rpi') || id.includes('raspberry')) {
      return `Raspberry Pi (${deviceId.slice(-8)})`;
    }
    if (id.includes('nordic') || id.includes('nrf')) {
      return `Nordic Device (${deviceId.slice(-8)})`;
    }
    if (id.includes('cc25') || id.includes('cc26')) {
      return `TI Device (${deviceId.slice(-8)})`;
    }
    if (id.includes('stm32') || id.includes('st:')) {
      return `STM32 Device (${deviceId.slice(-8)})`;
    }
    
    // Check manufacturer prefix patterns in MAC address
    const macPrefix = deviceId.substring(0, 8).toUpperCase();
    const knownPrefixes: { [key: string]: string } = {
      '30:AE:A4': 'Espressif ESP32',
      '24:6F:28': 'Espressif ESP32',
      '84:CC:A8': 'Espressif ESP32',
      '3C:61:05': 'Espressif ESP32',
      '24:DC:C3': 'Espressif ESP32',
      'AC:67:B2': 'Espressif ESP32',
      '80:7D:3A': 'Espressif ESP32',
      'A4:CF:12': 'Espressif ESP32',
      '08:3A:F2': 'Espressif ESP32',
      '94:B9:7E': 'Espressif ESP32',
      'D8:A0:1D': 'Nordic Semiconductor',
      'F4:CE:36': 'Nordic Semiconductor',
      'E7:2E:00': 'Nordic Semiconductor',
      'C3:00:00': 'Nordic Semiconductor',
      '54:43:B2': 'Texas Instruments',
      '68:C9:0B': 'Texas Instruments',
      '88:DA:1A': 'Intel',
      '00:DB:70': 'Microchip',
      '70:B3:D5': 'Microchip'
    };

    // Check for known manufacturer prefixes
    for (const [prefix, manufacturer] of Object.entries(knownPrefixes)) {
      if (macPrefix.startsWith(prefix)) {
        return `${manufacturer} (${deviceId.slice(-8)})`;
      }
    }
    
    // Generic fallback with last 8 characters of device ID
    return `BLE Device (${deviceId.slice(-8)})`;
  },

  // Method to try to get device name by briefly connecting (optional enhancement)
  async tryGetDeviceName(deviceId: string): Promise<string | null> {
    try {
      // Brief connection attempt to get device name
      await BleClient.connect(deviceId);
      
      // Try to get device services which might give us more info
      // const services = await BleClient.getServices(deviceId);
      
      // Immediately disconnect
      await BleClient.disconnect(deviceId);
      
      // For now, we'll rely on the enhanced pattern matching
      return null; // The connection itself doesn't give us the name
    } catch (error) {
      // If connection fails, return null
      console.log(`Could not connect to get name for device ${deviceId}:`, error);
      return null;
    }
  },

  // In the connectDevice method:
async connectDevice(deviceId: string): Promise<BluetoothDevice> {
  const device = await BleClient.connect(deviceId, () => {
    this.handleDisconnection(deviceId);
  });

  // Add type assertion for the device object
  const bleDevice = device as unknown as BleDevice;
  if (!bleDevice || !bleDevice.deviceId) {
    throw new Error('Failed to connect to device');
  }

  const bluetoothDevice: BluetoothDevice = {
    id: bleDevice.deviceId,
    name: bleDevice.name || 'Unknown Device',
    connected: true
  };

  this.connectedDevices.set(deviceId, bluetoothDevice);
  await this.saveBluetoothDevice(bluetoothDevice);
  return bluetoothDevice;
},

  async disconnectDevice(deviceId: string): Promise<void> {
    await BleClient.disconnect(deviceId);
    this.connectedDevices.delete(deviceId);
  },

  // Command Operations
  async sendCommand(deviceId: string, command: string): Promise<void> {
    const device = this.connectedDevices.get(deviceId);
    if (!device) throw new Error('Device not connected');

    try {
      const services = await BleClient.getServices(deviceId);
      if (!services || services.length === 0) {
        throw new Error('No services found');
      }

      const service = services[0];
      const writableChar = service.characteristics.find(c => c.properties.write);

      if (!writableChar) {
        throw new Error('No writable characteristics found');
      }

      await BleClient.write(
        deviceId,
        service.uuid,
        writableChar.uuid,
        new DataView(this.stringToArrayBuffer(command))
      );
    } catch (error) {
      console.error('Command failed:', error);
      throw error;
    }
  },

  // WiFi Configuration
  async configureWiFi(ssid: string, password: string): Promise<void> {
    const connectedDevice = Array.from(this.connectedDevices.values()).find((d) => (d as BluetoothDevice).connected) as BluetoothDevice | undefined;
    if (!connectedDevice) throw new Error('No connected device');

    await this.sendCommand(connectedDevice.id, `WIFI_CONFIG:${ssid}:${password}`);
    await this.saveWiFiNetwork({ ssid, password });
  },

  // Utilities
   stringToArrayBuffer(str: string): ArrayBuffer {
    const buf = new ArrayBuffer(str.length);
    const bufView = new Uint8Array(buf);
    for (let i = 0; i < str.length; i++) {
      bufView[i] = str.charCodeAt(i);
    }
    return buf;
  },

  async handleDisconnection(deviceId: string): Promise<void> {
    this.connectedDevices.delete(deviceId);
    const devices = await this.getSavedDevices();
    const device = devices.find(d => d.id === deviceId);
    if (device) {
      device.connected = false;
      await this.saveBluetoothDevice(device);
    }
  }
};