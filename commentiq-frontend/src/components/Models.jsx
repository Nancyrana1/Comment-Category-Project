export default function Models() {
  const models = [
    {
      name: "TF-IDF (With Logistic Regression)",
      tag: "Fast",
      desc: "Quick, lightweight model ideal for scanning large volumes of comments efficiently.",
      time: "~2s",
      accuracy: "Good",
      link: "https://www.geeksforgeeks.org/machine-learning/understanding-tf-idf-term-frequency-inverse-document-frequency/",
    },
    {
      name: "LSTM",
      tag: "Balanced",
      desc: "Neural network trained on social media data, offering a strong balance of speed and accuracy.",
      time: "~5s",
      accuracy: "Better",
      highlight: true,
      
      link : "https://www.geeksforgeeks.org/deep-learning/deep-learning-introduction-to-long-short-term-memory/",
    },
    {
      name: "BERT(TRANSFORMER)",
      tag: "Accurate",
      desc: "Advanced transformer model for deep contextual understanding and highest precision.",
      time: "~30s",
      accuracy: "Best",
      link : "https://www.geeksforgeeks.org/nlp/explanation-of-bert-model-nlp/",
    },
  ];

  return (
    <section className="px-6 md:px-12 py-20 bg-white">
      
      {/* Heading */}
      <div className="text-center mb-14">
        <p className="text-sm text-blue-600 font-medium tracking-wide mb-2">
          ML MODELS
        </p>
        <h2 className="text-4xl font-bold">
          Choose your analysis depth
        </h2>
      </div>

      {/* Cards */}
      <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
        {models.map((m, i) => {
          const cardContent = (
            <div
              className={`h-full flex flex-col justify-between p-6 rounded-2xl border transition duration-300 ${
                m.highlight
                  ? " shadow-md"
                  : "border-gray-200 hover:shadow-md"
              }`}
              
            >
              {/* Top */}
              <div>
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-xl font-semibold">{m.name}</h3>

                  <span
                    className={`text-xs px-3 py-1 rounded-full font-medium ${
                      m.tag === "Fast"
                        ? "bg-green-100 text-green-700"
                        : m.tag === "Balanced"
                        ? "bg-yellow-100 text-yellow-700"
                        : "bg-blue-100 text-blue-700"
                    }`}
                  >
                    {m.tag}
                  </span>
                </div>

                <p className="text-gray-600 text-sm leading-relaxed">
                  {m.desc}
                </p>
              </div>

              {/* Bottom */}
              <div className="flex justify-between items-center mt-6 text-sm text-gray-500">
                <span>{m.time}</span>
                <span> {m.accuracy}</span>
              </div>
            </div>
          );

          return m.link ? (
            <a
              key={i}
              href={m.link}
              target="_blank"
              rel="noopener noreferrer"
              className="block"
            >
              {cardContent}
            </a>
          ) : (
            <div key={i}>{cardContent}</div>
          );
        })}
      </div>
    </section>
  );
}