import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
} from "recharts";

export default function Dashboard({ data }) {
  if (!data || data.positive_percentage === undefined) {
    return <p className="text-center mt-10">No data available</p>;
  }

  const positive = Number(data.positive_percentage) || 0;
  const negative = 100 - positive;

  const pieData = [
    { name: "Positive", value: positive },
    { name: "Negative", value: negative },
  ];

  const COLORS = ["#2563eb", "#ef4444"];

  return (
    <section className="px-6 md:px-12 py-16 bg-white">
      <h2 className="text-3xl font-bold mb-10 text-center">
        Analytics Dashboard
      </h2>

      <div className="grid md:grid-cols-2 gap-10">

        {/* PIE */}
        <div className="bg-gray-50 p-6 rounded-xl shadow">
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie data={pieData} dataKey="value" outerRadius={100}>
                {pieData.map((entry, index) => (
                  <Cell key={index} fill={COLORS[index]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* BAR */}
        <div className="bg-gray-50 p-6 rounded-xl shadow">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={pieData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="value" fill="#2563eb" />
            </BarChart>
          </ResponsiveContainer>
        </div>

      </div>
    </section>
  );
}

