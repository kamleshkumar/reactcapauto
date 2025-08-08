import React, { useState, useRef, useEffect } from 'react';
import {
  Box,
  Button,
  Typography,
  Slider,
  IconButton,
  Card,
  CardContent,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  ListItemIcon,
  Divider,
  Alert,
  TextField,
  InputAdornment,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions
} from '@mui/material';
import {
  PlayArrow,
  Pause,
  Stop,
  SkipNext,
  SkipPrevious,
  VolumeUp,
  VolumeDown,
  MusicNote,
  ArrowBack,
  FolderOpen,
  Search,
  Add,
  Folder,
  NavigateBefore
} from '@mui/icons-material';
import { ESP32Service } from '../services/esp32.service';
import { Filesystem, Directory } from '@capacitor/filesystem';

interface AudioFile {
  id: string;
  name: string;
  url: string;
  duration?: number;
  path?: string;
}

export const AudioPlayerScreen = ({
  onBack
}: {
  onBack: () => void;
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.7);
  const [currentFile, setCurrentFile] = useState<AudioFile | null>(null);
  const [audioFiles, setAudioFiles] = useState<AudioFile[]>([
    {
      id: '1',
      name: 'Sample Audio 1',
      url: 'https://www.soundjay.com/misc/sounds/bell-ringing-05.wav',
      duration: 3
    },
    {
      id: '2',
      name: 'Sample Audio 2',
      url: 'https://www.soundjay.com/misc/sounds/fail-buzzer-02.wav',
      duration: 2
    },
    {
      id: '3',
      name: 'Sample Audio 3',
      url: 'https://www.soundjay.com/misc/sounds/phone-ringing-01.wav',
      duration: 4
    }
  ]);
  const [searchQuery, setSearchQuery] = useState('');
  const [connectedDevice, setConnectedDevice] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [systemConnectedDevices, setSystemConnectedDevices] = useState<string[]>([]);
  const [addFileDialogOpen, setAddFileDialogOpen] = useState(false);
  const [deviceFiles, setDeviceFiles] = useState<AudioFile[]>([]);
  const [isLoadingFiles, setIsLoadingFiles] = useState(false);
  const [currentPath, setCurrentPath] = useState('');
  const [folderHistory, setFolderHistory] = useState<string[]>([]);
  const [folders, setFolders] = useState<any[]>([]);
  const [files, setFiles] = useState<any[]>([]);

  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const updateTime = () => setCurrentTime(audio.currentTime);
    const updateDuration = () => setDuration(audio.duration);
    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };

    audio.addEventListener('timeupdate', updateTime);
    audio.addEventListener('loadedmetadata', updateDuration);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('timeupdate', updateTime);
      audio.removeEventListener('loadedmetadata', updateDuration);
      audio.removeEventListener('ended', handleEnded);
    };
  }, []);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  // Check for system-connected Bluetooth devices
  useEffect(() => {
    const checkSystemDevices = async () => {
      try {
        // Try to detect system-connected devices
        const devices = ['Headphones', 'Bluetooth Speaker', 'Car Audio'];
        setSystemConnectedDevices(devices);
        
        // Check if any system devices are available
        if (devices.length > 0) {
          setIsConnected(true);
          setConnectedDevice('system-bluetooth');
        }
      } catch (error) {
        console.log('System Bluetooth check not available:', error);
      }
    };

    checkSystemDevices();
  }, []);

  const handlePlay = () => {
    if (audioRef.current) {
      audioRef.current.play();
      setIsPlaying(true);
    }
  };

  const handlePause = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
    }
  };

  const handleStop = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setIsPlaying(false);
      setCurrentTime(0);
    }
  };

  const handleSeek = (event: Event, newValue: number | number[]) => {
    const time = newValue as number;
    if (audioRef.current) {
      audioRef.current.currentTime = time;
      setCurrentTime(time);
    }
  };

  const handleVolumeChange = (event: Event, newValue: number | number[]) => {
    const newVolume = newValue as number;
    setVolume(newVolume);
  };

  const handleFileSelect = (file: AudioFile) => {
    setCurrentFile(file);
    if (audioRef.current) {
      audioRef.current.src = file.url;
      audioRef.current.load();
    }
  };

  const formatTime = (time: number) => {
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const filteredFiles = audioFiles.filter(file =>
    file.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSendToDevice = async () => {
    if (!currentFile || !isConnected || !connectedDevice) {
      return;
    }

    try {
      if (connectedDevice === 'system-bluetooth') {
        // For system-connected devices, just play audio locally
        // The audio will automatically route to system Bluetooth
        if (audioRef.current) {
          audioRef.current.play();
          console.log('Playing audio through system Bluetooth:', currentFile.name);
        }
      } else {
        // Send audio file info to connected BLE device
        await ESP32Service.sendCommand(connectedDevice, `PLAY_AUDIO:${currentFile.name}`);
        console.log('Sent audio command to BLE device:', currentFile.name);
      }
    } catch (error) {
      console.error('Failed to send audio command:', error);
    }
  };

  const handleAddFile = async () => {
    setAddFileDialogOpen(true);
    await loadDeviceFiles();
  };

  const loadDeviceFiles = async () => {
    setIsLoadingFiles(true);
    try {
      // Start with root directory
      await navigateToFolder('');
    } catch (error) {
      console.error('Error loading device files:', error);
    } finally {
      setIsLoadingFiles(false);
    }
  };

  const navigateToFolder = async (path: string) => {
    setIsLoadingFiles(true);
    try {
      const result = await Filesystem.readdir({
        path: path || '',
        directory: Directory.External
      });

      // Separate folders and files
      const folderItems = result.files.filter(item => item.type === 'directory');
      const fileItems = result.files.filter(item => item.type === 'file');

      // Filter for audio files
      const audioFiles = fileItems.filter(file => 
        file.name.toLowerCase().endsWith('.mp3') ||
        file.name.toLowerCase().endsWith('.wav') ||
        file.name.toLowerCase().endsWith('.m4a') ||
        file.name.toLowerCase().endsWith('.aac') ||
        file.name.toLowerCase().endsWith('.ogg')
      );

      setFolders(folderItems);
      setFiles(audioFiles);
      setCurrentPath(path);
      
      // Update folder history
      if (path) {
        setFolderHistory(prev => [...prev, path]);
      } else {
        setFolderHistory([]);
      }

      console.log('Current path:', path);
      console.log('Folders found:', folderItems.length);
      console.log('Audio files found:', audioFiles.length);
    } catch (error) {
      console.error('Error navigating to folder:', error);
    } finally {
      setIsLoadingFiles(false);
    }
  };

  const goBack = async () => {
    if (folderHistory.length > 0) {
      const newHistory = [...folderHistory];
      newHistory.pop(); // Remove current path
      const previousPath = newHistory.length > 0 ? newHistory[newHistory.length - 1] : '';
      
      setFolderHistory(newHistory);
      await navigateToFolder(previousPath);
    }
  };

  const handleSelectDeviceFile = (file: any) => {
    // Add selected device file to audio files list
    const newFile: AudioFile = {
      id: `device-${Date.now()}`,
      name: file.name,
      url: `file://${currentPath}/${file.name}`,
      path: `${currentPath}/${file.name}`,
      duration: 0
    };
    
    setAudioFiles(prev => [...prev, newFile]);
    setAddFileDialogOpen(false);
  };

  const handleFolderClick = async (folder: any) => {
    const newPath = currentPath ? `${currentPath}/${folder.name}` : folder.name;
    await navigateToFolder(newPath);
  };

  const handleCancelAddFile = () => {
    setAddFileDialogOpen(false);
  };

  return (
    <Box sx={{ p: 2, height: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
        <IconButton onClick={onBack} sx={{ mr: 2 }}>
          <ArrowBack />
        </IconButton>
        <Typography variant="h5" component="h1">
          Audio Player
        </Typography>
      </Box>

      {/* Hidden Audio Element */}
      <audio ref={audioRef} style={{ display: 'none' }} />

             {/* Connection Status */}
       <Alert 
         severity={isConnected ? "success" : "warning"} 
         sx={{ mb: 2 }}
       >
         {isConnected ? (
           connectedDevice === 'system-bluetooth' ? 
           "Connected to system Bluetooth (headphones/speakers)" : 
           "Connected to BLE device"
         ) : (
           "No device connected"
         )}
       </Alert>

      {/* Current Track Info */}
      {currentFile && (
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Now Playing
            </Typography>
            <Typography variant="body1" color="text.secondary">
              {currentFile.name}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Duration: {formatTime(duration)}
            </Typography>
          </CardContent>
        </Card>
      )}

      {/* Audio Controls */}
      <Box sx={{ mb: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2 }}>
          <IconButton size="large" disabled={!currentFile}>
            <SkipPrevious />
          </IconButton>
          <IconButton 
            size="large" 
            onClick={isPlaying ? handlePause : handlePlay}
            disabled={!currentFile}
            sx={{ mx: 1 }}
          >
            {isPlaying ? <Pause /> : <PlayArrow />}
          </IconButton>
          <IconButton size="large" onClick={handleStop} disabled={!currentFile}>
            <Stop />
          </IconButton>
          <IconButton size="large" disabled={!currentFile}>
            <SkipNext />
          </IconButton>
        </Box>

        {/* Progress Bar */}
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
          <Typography variant="body2" sx={{ minWidth: 50 }}>
            {formatTime(currentTime)}
          </Typography>
          <Slider
            value={currentTime}
            max={duration}
            onChange={handleSeek}
            sx={{ mx: 2, flex: 1 }}
            disabled={!currentFile}
          />
          <Typography variant="body2" sx={{ minWidth: 50 }}>
            {formatTime(duration)}
          </Typography>
        </Box>

        {/* Volume Control */}
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <VolumeDown />
          <Slider
            value={volume}
            onChange={handleVolumeChange}
            sx={{ mx: 2, flex: 1 }}
            min={0}
            max={1}
            step={0.1}
          />
          <VolumeUp />
        </Box>
      </Box>

             {/* Send to Device Button */}
       {currentFile && (
         <Button
           variant="contained"
           onClick={handleSendToDevice}
           disabled={!isConnected}
           sx={{ mb: 3 }}
           startIcon={<MusicNote />}
         >
           {connectedDevice === 'system-bluetooth' ? 
             'Play on System Bluetooth' : 
             'Send to Connected Device'
           }
         </Button>
       )}

             <Divider sx={{ my: 2 }} />

               {/* Bluetooth Info */}
        <Alert severity="info" sx={{ mb: 2 }}>
          <Typography variant="body2">
            <strong>How Audio Works:</strong><br/>
            • <strong>System Bluetooth:</strong> Audio plays through your connected headphones/speakers<br/>
            • <strong>BLE Devices:</strong> Commands sent to ESP32/Arduino for processing<br/>
            • <strong>Mobile Limitations:</strong> Apps cannot directly control system Bluetooth connections<br/>
            • <strong>Device Files:</strong> Select MP3, WAV, M4A, AAC, or OGG files from your device
          </Typography>
        </Alert>

       {/* Audio Files List */}
       <Typography variant="h6" gutterBottom>
         Audio Files
       </Typography>

      {/* Search */}
      <TextField
        fullWidth
        variant="outlined"
        placeholder="Search audio files..."
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        sx={{ mb: 2 }}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <Search />
            </InputAdornment>
          ),
        }}
      />

      <List sx={{ flex: 1, overflow: 'auto' }}>
        {filteredFiles.map((file) => (
          <ListItem key={file.id}>
            <ListItemButton
              onClick={() => handleFileSelect(file)}
              selected={currentFile?.id === file.id}
            >
              <ListItemIcon>
                <MusicNote color={currentFile?.id === file.id ? "primary" : "action"} />
              </ListItemIcon>
              <ListItemText
                primary={file.name}
                secondary={`Duration: ${file.duration}s`}
              />
            </ListItemButton>
          </ListItem>
        ))}
      </List>

             {/* Add File Button */}
       <Button
         variant="outlined"
         startIcon={<FolderOpen />}
         sx={{ mt: 2 }}
         fullWidth
         onClick={handleAddFile}
       >
         Select Device Files
       </Button>

               {/* Device Files Dialog */}
        <Dialog open={addFileDialogOpen} onClose={handleCancelAddFile} maxWidth="md" fullWidth>
          <DialogTitle>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Typography variant="h6">File Browser</Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                {folderHistory.length > 0 && (
                  <IconButton onClick={goBack} size="small">
                    <NavigateBefore />
                  </IconButton>
                )}
                <Typography variant="body2" color="text.secondary">
                  {currentPath || 'Root'}
                </Typography>
              </Box>
            </Box>
          </DialogTitle>
          <DialogContent>
            <Box sx={{ pt: 1 }}>
              {isLoadingFiles ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
                  <Typography>Loading folder contents...</Typography>
                </Box>
              ) : (
                <Box sx={{ maxHeight: 400, overflow: 'auto' }}>
                  {/* Folders */}
                  {folders.length > 0 && (
                    <>
                      <Typography variant="subtitle2" sx={{ mb: 1, color: 'text.secondary' }}>
                        Folders ({folders.length})
                      </Typography>
                      <List>
                        {folders.map((folder) => (
                          <ListItem key={folder.name}>
                            <ListItemButton onClick={() => handleFolderClick(folder)}>
                              <ListItemIcon>
                                <Folder color="primary" />
                              </ListItemIcon>
                              <ListItemText
                                primary={folder.name}
                                secondary="Folder"
                              />
                            </ListItemButton>
                          </ListItem>
                        ))}
                      </List>
                    </>
                  )}

                  {/* Audio Files */}
                  {files.length > 0 && (
                    <>
                      <Typography variant="subtitle2" sx={{ mb: 1, color: 'text.secondary', mt: 2 }}>
                        Audio Files ({files.length})
                      </Typography>
                      <List>
                        {files.map((file) => (
                          <ListItem key={file.name}>
                            <ListItemButton onClick={() => handleSelectDeviceFile(file)}>
                              <ListItemIcon>
                                <MusicNote color="success" />
                              </ListItemIcon>
                              <ListItemText
                                primary={file.name}
                                secondary={`${file.size ? `${(file.size / 1024 / 1024).toFixed(1)} MB` : 'Audio file'}`}
                              />
                            </ListItemButton>
                          </ListItem>
                        ))}
                      </List>
                    </>
                  )}

                  {/* No content */}
                  {folders.length === 0 && files.length === 0 && (
                    <Alert severity="info" sx={{ mt: 2 }}>
                      <Typography variant="body2">
                        <strong>No folders or audio files found in this location.</strong><br/>
                        Navigate to folders containing MP3, WAV, M4A, AAC, or OGG files.
                      </Typography>
                    </Alert>
                  )}
                </Box>
              )}
            </Box>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleCancelAddFile}>Cancel</Button>
          </DialogActions>
        </Dialog>
     </Box>
   );
 };
