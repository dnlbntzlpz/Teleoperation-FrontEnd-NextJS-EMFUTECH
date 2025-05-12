# Teleoperation Frontend - NextJS

This project is a web-based teleoperation interface for controlling heavy machinery (bulldozers and excavators) using game controllers and racing wheels. The interface provides real-time video feed and control capabilities for remote operation of the machinery.

## Project Structure

The project is organized into two main branches:

- `main`: Contains the core teleoperation functionality
  - Real-time video streaming
  - Game controller/racing wheel input handling
  - Machine control interface
  - Status monitoring
  - Emergency stop functionality

- `autonomous/move`: Contains development work for autonomous operation features
  - Action recording and playback
  - Movement pattern storage
  - Autonomous control implementation
  - Task automation features

## Features

### Teleoperation (main branch)
- Real-time video feed from the machinery
- Support for multiple input devices:
  - Racing wheel (Logitech G923)
  - Joysticks (Extreme 3D Pro, PXN-2113 Pro)
- Machine selection (Bulldozer/Excavator)
- Status monitoring panel
- Emergency stop functionality
- UI visibility toggle

### Autonomous Features (autonomous/move branch)
- Action recording system
- Movement pattern storage
- Action playback capabilities
- Task automation
- IMU data integration

## Getting Started

1. Clone the repository
2. Install dependencies:
```bash
npm install
```
3. Set up environment variables:
```env
NEXT_PUBLIC_API_IP=your_api_ip
```
4. Run the development server:
```bash
npm run dev
```

## Requirements

- Node.js 16.x or higher
- Modern web browser
- Game controllers:
  - Logitech G923 Racing Wheel
  - Extreme 3D Pro Joystick
  - PXN-2113 Pro Joystick

## Contributing

When contributing to this project, please follow these guidelines:
- Use the `main` branch for teleoperation-related features
- Use the `autonomous/move` branch for autonomous operation features
- Create feature branches from the appropriate main branch
- Follow the existing code style and structure

## License

[Your License Here]