import { StrictMode } from 'react';
import '../style.css';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/shell.jsx';
import RequireAuth from './components/RequireAuth.jsx';
import { SessionProvider } from './lib/SessionContext.jsx';
import About from './screens/About.jsx';
import Artist from './screens/Artist.jsx';
import Add from './screens/Add.jsx';
import Feed from './screens/Feed.jsx';
import Join from './screens/Join.jsx';
import Login from './screens/Login.jsx';
import Members from './screens/Members.jsx';
import Profile from './screens/Profile.jsx';
import Rate from './screens/Rate.jsx';
import Release from './screens/Release.jsx';
import Review from './screens/Review.jsx';
import { Forbidden, NetworkError, NotFound } from './screens/Service.jsx';

function Shell({ children }) {
  return (
    <AppShell>
      <RequireAuth>{children}</RequireAuth>
    </AppShell>
  );
}

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/join" element={<Join />} />

      <Route path="/" element={<Shell><Feed /></Shell>} />
      <Route path="/release/:id" element={<Shell><Release /></Shell>} />
      <Route path="/release/:id/rate" element={<Shell><Rate /></Shell>} />
      <Route path="/release/:id/review" element={<Shell><Review /></Shell>} />
      <Route path="/add" element={<Shell><Add /></Shell>} />
      <Route path="/artist/:name" element={<Shell><Artist /></Shell>} />
      <Route path="/u/:username" element={<Shell><Profile /></Shell>} />
      <Route path="/members" element={<Shell><Members /></Shell>} />
      <Route path="/about" element={<Shell><About /></Shell>} />

      <Route path="/403" element={<Shell><Forbidden /></Shell>} />
      <Route path="/offline" element={<Shell><NetworkError /></Shell>} />
      <Route path="*" element={<Shell><NotFound /></Shell>} />
    </Routes>
  );
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <SessionProvider>
        <App />
      </SessionProvider>
    </BrowserRouter>
  </StrictMode>
);
