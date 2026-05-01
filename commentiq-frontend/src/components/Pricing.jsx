export default function Pricing() {
  return (
    <section className="px-10 py-16 text-center">
      <h2 className="text-3xl font-semibold mb-10">
        Simple, transparent pricing
      </h2>

      <div className="grid md:grid-cols-3 gap-6">
        <Plan title="Starter" price="Free" />
        <Plan title="Pro" price="$19/month" highlight />
        <Plan title="Enterprise" price="$49/month" />
      </div>
    </section>
  );
}

function Plan({ title, price, highlight }) {
  return (
    <div className={`p-6 rounded-xl shadow bg-white ${highlight ? "border-2 border-blue-500" : ""}`}>
      <h3 className="text-xl font-semibold">{title}</h3>
      <p className="text-3xl mt-4">{price}</p>
      <button className="mt-6 bg-blue-600 text-white px-4 py-2 rounded-full">
        Get Started
      </button>
    </div>
  );
}

