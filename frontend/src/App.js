import "@/App.css";
import UyirotamApp from "@/components/UyirotamApp";
import { Toaster } from "@/components/ui/sonner";

function App() {
  return (
    <div className="App">
      <UyirotamApp />
      <Toaster position="top-center" richColors />
    </div>
  );
}

export default App;
