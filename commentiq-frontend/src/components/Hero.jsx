import { useState } from "react";
import Dashboard from "./Dashboard";

export default function Hero() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [model, setModel] = useState("tfidf");
  const modelInfo = {
  tfidf: "Fast and lightweight model for quick sentiment scanning.",
  lstm: "Balanced neural network capturing patterns in social media text.",
  bert: "Highly accurate transformer model for deep contextual understanding.",
  };
  const handleAnalyze = async () => {
    if (!url) return alert("Please enter a YouTube URL");

    setLoading(true);

    try {
      const res = await fetch("http://127.0.0.1:8000/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ url, model }),
      });

      const data = await res.json();
      setResult(data);
    } catch (err) {
      console.error(err);
      alert("Backend not running");
    }

    setLoading(false);
  };

  return (
    <section className="relative px-6 md:px-12 py-20 bg-[#f5f7f9]">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-blue-50 via-white to-purple-50 -z-10" />

      <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-12 items-center">
        {/* LEFT */}
        <div>
          <p className="text-sm tracking-widest text-blue-600 mb-4 font-medium">
            YOUTUBE COMMENT ANALYTICS
          </p>

          <h1 className="text-5xl md:text-6xl font-bold leading-tight">
            Understand your{" "}
            <span >
              audience
            </span>{" "}
            at scale.
          </h1>

          <p className="text-gray-600 mt-6 text-lg">
            Paste any YouTube URL. Choose your ML model. Get instant sentiment analysis, toxicity detection, and rich insights on 500+ comments.
          </p>

          {/* INPUT */}
          <div className="mt-8 bg-white/70 backdrop-blur-lg p-4 rounded-2xl shadow-md border">
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="Paste YouTube URL..."
              className="w-full p-3 rounded-lg border outline-none"
            />

            {/* MODEL SELECT */}
           <div className="flex gap-3 mt-4 bg-gray-100 p-1 rounded-full w-fit">
  {["tfidf", "lstm", "bert"].map((m) => (
    <button
      key={m}
      onClick={() => setModel(m)}
      className={`px-5 py-2 rounded-full text-sm capitalize transition-all duration-300 ${
        model === m
          ? "bg-white shadow text-black"
          : "text-gray-500 hover:text-black"
      }`}
    >
      {m === "tfidf" ? "TF-IDF" : m.toUpperCase()}
    </button>
  ))}
</div>

            {/* BUTTON */}
            <button
              onClick={handleAnalyze}
              className="w-full mt-5 bg-[#6b7f8d] hover:bg-[#5c6f7b] transition text-white py-3 rounded-full font-medium"
            >
              {loading ? "Analyzing..." : "Analyze Comments →"}
            </button>
          </div>
<p className="mt-4 text-gray-600 text-sm transition-all duration-300 ease-in-out">
  {modelInfo[model]}
</p>
          {/* STATS */}
          <div className="flex gap-8 mt-8 text-sm text-gray-600">
            <div>
              <p className="text-xl font-semibold text-black">500+</p>
              <p>Comments analyzed</p>
            </div>
            <div>
              <p className="text-xl font-semibold text-black">3 Models</p>
              <p>ML options</p>
            </div>
            <div>
              <p className="text-xl font-semibold text-black">95%</p>
              <p>Accuracy</p>
            </div>
          </div>
        </div>

        {/* RIGHT IMAGE */}
        <div className="hidden md:block">
          <img
            src="hero.webp"
            alt="analytics"
            className="rounded-2xl shadow-lg"
          />
        </div>
      </div>

      {/* DASHBOARD BELOW HERO */}
      {result && <Dashboard data={result} />}
    </section>
  );
}
