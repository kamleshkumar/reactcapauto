export interface DeviceConfig {
    id: string;
    name: string;
    location: string;
    onCommand: string;
    offCommand: string;
    uuid?: string;
    type?: 'light' | 'fan' | 'ac' | 'tv' | 'other';
    status?: boolean;
  }
  
  export interface BluetoothDevice {
    id: string;
    name: string;
    services?: BluetoothService[];
    connected?: boolean;
  }
  
  interface BluetoothService {
    uuid: string;
    characteristics?: BluetoothCharacteristic[];
  }
  
  interface BluetoothCharacteristic {
    uuid: string;
    properties: string[];
  }
  
  export type WiFiNetwork = {
    ssid: string;
    password?: string;
  };