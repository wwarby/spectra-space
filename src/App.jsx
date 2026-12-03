import React from "react";
import useAppStateContext from "./providers/useAppStateContext";

// Import layout components
import Header from "./components/organisms/Header/Header";
import Footer from "./components/organisms/Footer/Footer";

// Import screens
import WelcomeScreen from "./components/screens/WelcomeScreen/WelcomeScreen";
import ScanningScreen from "./components/screens/ScanningScreen/ScanningScreen";
import ResultsScreen from "./components/screens/ResultsScreen/ResultsScreen";
import DuplicateFinderScreen from "./components/screens/DuplicateFinderScreen/DuplicateFinderScreen";

/** Shows the screen for the current state. Keyed by language so a change redraws every string. */
function App() {
  const { scanState, activeLanguage } = useAppStateContext();

  return (
    <div className="app-container" key={activeLanguage}>
      <div className="cosmic-bg" />

      <Header />

      {scanState === "welcome" && <WelcomeScreen />}
      {scanState === "scanning" && <ScanningScreen />}
      {scanState === "results" && <ResultsScreen />}
      {scanState === "duplicate-finder" && <DuplicateFinderScreen />}

      <Footer />
    </div>
  );
}

export default App;
