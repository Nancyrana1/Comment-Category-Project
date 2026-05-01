export default function Footer() {
  return (
    <footer className="bg-[#f5f7f9] border-t mt-20">
      
      <div className="max-w-6xl mx-auto px-6 py-12 grid md:grid-cols-3 gap-8">
        
        {/* BRAND */}
        <div>
          <h2 className="text-xl font-semibold text-gray-800">
            Comment<span className="text-[#6b7f8d]">IQ</span>
          </h2>
          <p className="text-gray-500 text-sm mt-3">
            Analyze YouTube comments using machine learning models like TF-IDF, LSTM, and BERT to understand your audience better.
          </p>
        </div>

        {/* LINKS */}
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-3">
            Product
          </h3>
          <ul className="space-y-2 text-sm text-gray-500">
            <li>
              <a href="#features" className="hover:text-black transition">
                Features
              </a>
            </li>
            <li>
              <a href="#models" className="hover:text-black transition">
                Models
              </a>
            </li>
            <li>
              <a href="#pricing" className="hover:text-black transition">
                Pricing
              </a>
            </li>
          </ul>
        </div>

        {/* CONTACT / INFO */}
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-3">
            Resources
          </h3>
          <ul className="space-y-2 text-sm text-gray-500">
            <li>
              <a href="#" className="hover:text-black transition">
                Documentation
              </a>
            </li>
            <li>
              <a href="#" className="hover:text-black transition">
                GitHub
              </a>
            </li>
            <li>
              <a href="#" className="hover:text-black transition">
                Contact
              </a>
            </li>
          </ul>
        </div>
      </div>

      {/* BOTTOM BAR */}
      <div className="border-t text-center py-4 text-sm text-gray-500">
         {/* {new Date().getFullYear()}  */}
         CommentIQ - Made by me 
         (NANCY) All rights reserved.
      </div>
    </footer>
  );
}