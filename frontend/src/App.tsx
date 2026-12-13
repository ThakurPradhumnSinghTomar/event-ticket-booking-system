import { BrowserRouter } from "react-router-dom";
import AppRouter from "./app-router";
import { useClickRipple } from "./hooks/use-click-ripple";

function App() {
  useClickRipple();

  return (
    <BrowserRouter>
      <AppRouter />
    </BrowserRouter>
  );
}

export default App;