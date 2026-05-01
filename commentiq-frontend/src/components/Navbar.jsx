import { useState } from "react";

export default function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <nav className="sticky top-0 z-50 backdrop-blur-md bg-white/70 border-b">
      <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
        
        {/* LOGO */}
        <h1 className="text-xl font-bold tracking-tight">
          Comment<span className="text-[#6b7f8d]">IQ</span>
        </h1>

        {/* DESKTOP MENU */}
        <div className="hidden md:flex items-center gap-8">
          <a href="#features" className="text-gray-600 hover:text-black transition">
            Features
          </a>
          {/* <a href="#pricing" className="text-gray-600 hover:text-black transition">
            Pricing
          </a> */}
          <a href="#" className="text-gray-600 hover:text-black transition">
            Docs
          </a>

          <button className="bg-gray-500 hover:bg-gray-600 transition text-white px-5 py-2 rounded-full shadow-sm">
            Try
          </button>
        </div>

        {/* MOBILE MENU BUTTON */}
        <button
          className="md:hidden text-2xl"
          onClick={() => setOpen(!open)}
        >
          ☰
        </button>
      </div>

      {/* MOBILE DROPDOWN */}
      {open && (
        <div className="md:hidden px-6 pb-4 space-y-3 bg-white border-t">
          
          <a href="#features">Features</a>
          {/* <a href="#pricing">Pricing</a> */}

          <a href="#" className="block text-gray-600">Docs</a>

          <button className="w-full bg-blue-600 text-white py-2 rounded-full">
            Try Free
          </button>
        </div>
      )}
    </nav>
  );
}