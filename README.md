# ReactCapAuto - Bluetooth Audio Controller

A React-based mobile application built with Capacitor that provides comprehensive Bluetooth device management and audio playback capabilities.

## 🚀 Features

### 📱 **Multi-Platform Mobile App**
- **React + TypeScript** frontend
- **Capacitor** for native mobile functionality
- **Material-UI** for modern, responsive design
- **Android** deployment ready

### 🔵 **Bluetooth Device Management**
- **BLE (Bluetooth Low Energy)** device scanning and connection
- **Classic Bluetooth** device support
- **Unified Bluetooth Service** for both BLE and Classic devices
- **Device name detection** and cleaning
- **Connected device status** monitoring
- **Search functionality** for easy device discovery

### 🎵 **Advanced Audio Player**
- **File browser** with folder navigation
- **Local device file selection** (MP3, WAV, M4A, AAC, OGG)
- **Audio playback controls** (play, pause, stop, seek, volume)
- **System Bluetooth integration** for headphones/speakers
- **BLE device command sending** for ESP32/Arduino integration
- **Search and filter** audio files

### ⚙️ **Settings & Configuration**
- **Bluetooth settings** with device scanning
- **WiFi network management** with saved networks
- **Device configuration** storage
- **Terminal interface** for command sending

## 🛠️ Technology Stack

### **Frontend**
- **React 18** with TypeScript
- **Material-UI (MUI)** for UI components
- **React Hooks** for state management

### **Mobile Framework**
- **Capacitor 6** for native mobile functionality
- **Android** platform support

### **Bluetooth Libraries**
- **@capacitor-community/bluetooth-le** for BLE devices
- **@e-is/capacitor-bluetooth-serial** for Classic Bluetooth
- **Unified Bluetooth Service** for combined functionality

### **File System**
- **@capacitor/filesystem** for device file access
- **@capacitor/preferences** for data persistence

## 📱 Screenshots

### Main Features
- **Home Screen**: Device cards with toggle controls
- **Settings Screen**: Bluetooth and WiFi configuration
- **Audio Player**: Full-featured music player with file browser
- **Terminal Screen**: Command interface for device communication

## 🚀 Getting Started

### Prerequisites
- **Node.js** (v16 or higher)
- **npm** or **yarn**
- **Android Studio** (for Android development)
- **Android SDK** and **Java JDK**

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/reactcapauto.git
   cd reactcapauto
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Build the project**
   ```bash
   npm run build
   ```

4. **Sync with Capacitor**
   ```bash
   npx cap sync android
   ```

5. **Run on Android device**
   ```bash
   npx cap run android --target=YOUR_DEVICE_ID
   ```

## 📁 Project Structure

```
src/
├── components/          # Reusable UI components
│   ├── BluetoothSettings.tsx
│   ├── WiFiSettings.tsx
│   ├── DeviceCard.tsx
│   └── DeviceEditModal.tsx
├── screens/            # Main application screens
│   ├── HomeScreen.tsx
│   ├── SettingsScreen.tsx
│   ├── TerminalScreen.tsx
│   └── AudioPlayerScreen.tsx
├── services/           # Business logic and API services
│   ├── esp32.service.ts
│   └── unified-bluetooth.service.ts
├── types/              # TypeScript type definitions
│   └── deviceTypes.ts
└── App.tsx            # Main application component
```

## 🔧 Configuration

### Android Permissions
The app requires the following Android permissions (already configured in `AndroidManifest.xml`):

```xml
<!-- Bluetooth permissions -->
<uses-permission android:name="android.permission.BLUETOOTH" />
<uses-permission android:name="android.permission.BLUETOOTH_ADMIN" />
<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
<uses-permission android:name="android.permission.BLUETOOTH_SCAN" />
<uses-permission android:name="android.permission.BLUETOOTH_CONNECT" />
<uses-permission android:name="android.permission.BLUETOOTH_ADVERTISE" />
```

### Capacitor Configuration
```json
{
  "appId": "com.example.app",
  "appName": "reactcapauto",
  "webDir": "build",
  "plugins": {
    "@e-is/capacitor-bluetooth-serial": {
      "enabled": true
    }
  }
}
```

## 🎯 Key Features Explained

### **Bluetooth Device Management**
- **BLE Scanning**: Uses `BleClient.requestLEScan` with optimized parameters
- **Device Naming**: Smart name detection from advertisement data and device IDs
- **Connection Management**: Handles both BLE and Classic Bluetooth connections
- **Search & Filter**: Real-time search through discovered devices

### **Audio Player with File Browser**
- **Folder Navigation**: Browse any directory on the device
- **File Selection**: Tap to select audio files from any location
- **Playback Controls**: Full audio player with progress and volume controls
- **System Integration**: Audio automatically routes to connected Bluetooth devices

### **Settings & Terminal**
- **WiFi Management**: View and configure saved networks
- **Device Configuration**: Store and manage device settings
- **Command Terminal**: Send commands to connected BLE devices

## 🔄 Development Workflow

1. **Make changes** to React components
2. **Build the project**: `npm run build`
3. **Sync with Capacitor**: `npx cap sync android`
4. **Deploy to device**: `npx cap run android --target=DEVICE_ID`

## 📝 Usage Examples

### **Adding Audio Files**
1. Open the **Audio Player** screen
2. Tap **"Select Device Files"**
3. Navigate through folders using the file browser
4. Tap on audio files to add them to your playlist
5. Use playback controls to play through headphones/speakers

### **Connecting Bluetooth Devices**
1. Open **Settings** screen
2. Go to **Bluetooth** tab
3. Tap **"Scan for Devices"**
4. Select a device from the list
5. Tap **"Connect"** to establish connection

### **Sending Commands**
1. Open **Terminal** screen
2. Select a connected device
3. Type commands in the input field
4. Tap **"Send"** to transmit to the device

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature-name`
3. Make your changes
4. Commit your changes: `git commit -m 'Add feature'`
5. Push to the branch: `git push origin feature-name`
6. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **Capacitor Community** for Bluetooth LE plugin
- **Material-UI** for the excellent component library
- **React Team** for the amazing framework

## 📞 Support

If you encounter any issues or have questions:

1. Check the [Issues](https://github.com/yourusername/reactcapauto/issues) page
2. Create a new issue with detailed information
3. Include device information and error logs

---

**Made with ❤️ using React, Capacitor, and Material-UI**
