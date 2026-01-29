# 🐧 Antarctic Penguin Tracker

An interactive visualization of Adélie penguin GPS tracking data across Antarctica.

## 🚀 Features

- **Interactive Map**: Built with Leaflet.js using ESRI World Imagery.
- **Dynamic Trails**: Visualizes penguin movements with glowing trails.
- **Timeline Controls**: Play, pause, and skip through time (12h/2d intervals).
- **Penguin Profiles**: Click on any penguin to see its metadata and current position.
- **State Persistence**: Remembers your timeline position and playback speed.
- **Modular Architecture**: Clean, modular vanilla JavaScript structure.
- **Vite Powered**: Fast development and optimized builds.

## 🛠️ Tech Stack

- **Frontend**: Vanilla JS (Modules), HTML5, Tailwind CSS.
- **Mapping**: Leaflet.js.
- **Build Tool**: Vite.
- **Testing**: Vitest.
- **Deployment**: Ready for Netlify / Vercel.

## 📦 Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm or yarn

### Installation

1. Clone the repository.
2. Install dependencies:
   ```bash
   npm install
   ```

### Development

Run the development server:
```bash
npm run dev
```

### Build

Build for production:
```bash
npm run build
```

### Testing

Run tests:
```bash
npm test
```

## 📊 Data Source

Data provided by NCEI (Adélie Penguin Tracking Data).
CSV: `public/data/penguins_tracking.csv`

## 📄 License

MIT
