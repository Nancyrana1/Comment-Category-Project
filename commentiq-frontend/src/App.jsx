import { useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";

import Contact from "./components/Contact";
import DashboardPage from "./components/DashboardPage";
import Features from "./components/Features";
import Footer from "./components/Footer";
import Hero from "./components/Hero";
import Models from "./components/Models";
import Navbar from "./components/Navbar";
import Docs from "./pages/Docs";
import Login from "./pages/Login";
import Signup from "./pages/Signup";

function ScrollManager() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0);
      return;
    }

    const id = hash.slice(1);
    if (!id) return;

    requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    });
  }, [pathname, hash]);

  return null;
}

function App() {
  const { pathname } = useLocation();
  const isAuthRoute = pathname === "/login" || pathname === "/signup";

  return (
    <div className="scroll-smooth bg-paper text-ink">
      <ScrollManager />
      {!isAuthRoute && <Navbar />}

      <Routes>
        <Route
          path="/"
          element={
            <>
              <section id="hero">
                <Hero />
              </section>
              <section id="features">
                <Features />
              </section>
              <section id="models">
                <Models />
              </section>
              <Contact />
              <Footer />
            </>
          }
        />

        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/docs" element={<Docs />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}

export default App;
