import "./App.css";
import "./index.css"; // Or the path to your main CSS file

import Header from "./components/Header";
import Table from "./pages/Table";
import TablesManager from "./pages/TablesManager";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";
import { useEffect, useState } from "react";
import { preloadSounds, setSoundEnabled as setSoundManagerEnabled } from "./utils/sound.utils";
import Sumup from "./pages/Sumup";
import Leftovers from "./pages/Leftovers";
import Split from "./pages/Split";
import Footer from "./components/Footer";
import UnionsManager from "./pages/UnionsManager";
import Union from "./pages/Union";
import GroupsManager from "./pages/GroupsManager";
import Group from "./pages/Group";

function App() {
  const [isManagerMode, setIsManagerMode] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  useEffect(() => {
    preloadSounds();
  }, []);

  useEffect(() => {
    setSoundManagerEnabled(soundEnabled);
  }, [soundEnabled]);

  return (
    <div className="App min-h-screen flex flex-col">
      <Router>
        <AppContent
          isManagerMode={isManagerMode}
          setIsManagerMode={setIsManagerMode}
          soundEnabled={soundEnabled}
          setSoundEnabled={setSoundEnabled}
        />
      </Router>
    </div>
  );
}

const AppContent = ({
  isManagerMode,
  setIsManagerMode,
  soundEnabled,
  setSoundEnabled,
}) => {
  const location = useLocation();
  const isWideDisplay = location.pathname === "/wide-display";

  return (
    <>
      {!isWideDisplay && (
        <Header
          isManagerMode={isManagerMode}
          setIsManagerMode={setIsManagerMode}
          soundEnabled={soundEnabled}
          setSoundEnabled={setSoundEnabled}
        />
      )}

      {/* Version indicator - moved to top right */}
      {!isWideDisplay && (
        <div className="absolute top-20 right-4 z-10 bg-red-100 px-2 py-1 rounded text-xs text-red-700">
          v2.2.1
        </div>
      )}

      {/* Main content area - takes up all available space */}
      <main className="flex-1">
        <Routes>
          <Route
            path="/groups"
            element={<GroupsManager isManagerMode={isManagerMode} />}
          />
          <Route
            path="/group/:groupId"
            element={<Group isManagerMode={isManagerMode} />}
          />
          <Route
            path="/group/:groupId/table/:tableId"
            element={<Table isManagerMode={isManagerMode} />}
          />
          <Route
            path="/sumup/group/:groupId/table/:tableId"
            element={<Sumup isManagerMode={isManagerMode} />}
          />
          <Route
            path="/leftovers/group/:groupId/table/:tableId"
            element={<Leftovers isManagerMode={isManagerMode} />}
          />
          <Route
            path="/split/group/:groupId/table/:tableId"
            element={<Split isManagerMode={isManagerMode} />}
          />
          <Route
            path="/unions"
            element={<UnionsManager isManagerMode={isManagerMode} />}
          />
          <Route
            path="/union/:unionId"
            element={<Union isManagerMode={isManagerMode} />}
          />
          <Route path="*" element={<Navigate to="/groups" replace />} />
        </Routes>
      </main>

      {!isWideDisplay && <Footer />}
    </>
  );
};

export default App;
