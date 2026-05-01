export default function Features() {
  const features = [
    {
      title: "Advanced Analytics",
      desc: "Visualize sentiment trends with intuitive charts, breakdowns, and real-time insights."
    },
    {
      title: "Toxicity Detection",
      desc: "Automatically identify harmful, abusive, or spam comments using ML-powered classification."
    },
    {
      title: "Know Which Model to Chose",
      desc: "Choose between TF-IDF, LSTM, and BERT to balance speed, accuracy, and depth of analysis."
    },
    {
      title: "Scalable Processing",
      desc: "Analyze hundreds of YouTube comments instantly with high-performance processing."
    }
  ];

  return (
    <section className="px-6 md:px-12 py-20 bg-gray-50 text-center">
      
      {/* Heading */}
      {/* <p className="text-sm text-blue-600 font-medium tracking-wide mb-3">
        WHAT YOU GET
      </p> */}

      <h2 className="text-4xl font-bold mb-12">
        Everything you need to understand your audience
      </h2>

      {/* Cards */}
      <div className="grid md:grid-cols-4 gap-6 max-w-6xl mx-auto">
        {features.map((f, i) => (
          <div
            key={i}
            className="bg-white p-6 rounded-2xl shadow-sm hover:shadow-lg transition duration-300"
          >
            <h3 className="text-lg font-semibold mb-2">{f.title}</h3>
            <p className="text-gray-500 text-sm">{f.desc}</p>
          </div>
        ))}
      </div>
    </section>
  );
}