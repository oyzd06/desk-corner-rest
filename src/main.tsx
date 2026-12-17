import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import PetOverlay from './components/PetOverlay';
import './index.css';
import { useStore } from '@/store/useStore';

// 桌宠悬浮窗复用同一入口，以 #pet 区分，避免额外 HTML 打包入口
const isPetOverlay = window.location.hash === '#pet';
if (!isPetOverlay) useStore.getState().initialize();

const root = document.getElementById('root');
if (root) {
  createRoot(root).render(
    <React.StrictMode>
      {isPetOverlay ? <PetOverlay /> : <App />}
    </React.StrictMode>,
  );
}
