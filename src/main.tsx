import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

// ============================================================
// REGISTER SERVICE WORKER
// ============================================================

const registerServiceWorker = () => {
 if ('serviceWorker' in navigator) {
 window.addEventListener('load', () => {
 navigator.serviceWorker
 .register('/sw.js')
 .then((registration) => {
 console.log(' Service Worker registered:', registration);

 // Check for updates every hour
 setInterval(() => {
 registration.update();
 }, 60 * 60 * 1000);
 })
 .catch((error) => {
 console.error(' Service Worker registration failed:', error);
 });
 });
 }
};

// ============================================================
// REQUEST PUSH NOTIFICATION PERMISSION
// ============================================================

const requestNotificationPermission = async () => {
 if ('Notification' in window && Notification.permission === 'default') {
 const permission = await Notification.requestPermission();
 console.log(' Notification permission:', permission);
 }
};

// ============================================================
// APP START
// ============================================================

registerServiceWorker();
requestNotificationPermission();

createRoot(document.getElementById('root')!).render(
 <StrictMode>
 <App />
 </StrictMode>
);