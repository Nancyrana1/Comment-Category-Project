import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import Features from "./components/Features";
import Models from "./components/Models";
// import Pricing from "./components/Pricing";
import Footer from "./components/Footer";

function App() {
  return (
    <div className="bg-gray-50 text-gray-900 scroll-smooth">
      
      {/* Navbar */}
      <Navbar />

      {/* Sections with IDs for scrolling */}
      <section id="hero">
        <Hero />
      </section>

      <section id="features">
        <Features />
      </section>

      <section id="models">
        <Models />
      </section>

      {/* <section id="pricing">
        <Pricing />
      </section> */}

      <Footer />
    </div>
  );
}

export default App;