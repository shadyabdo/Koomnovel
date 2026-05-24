import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { GoogleOAuthProvider } from '@react-oauth/google';
import App from './App.tsx';
import './index.css';
import { NotificationProvider } from './context/NotificationContext';

// Google OAuth Client ID من Google Cloud Console
const GOOGLE_CLIENT_ID = '147748254360-qcc64u67jp10sas9m08ftd1hg8p2tokb.apps.googleusercontent.com';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <NotificationProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </NotificationProvider>
    </GoogleOAuthProvider>
  </StrictMode>,
);
