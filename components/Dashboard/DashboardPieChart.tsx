import { PieChart, Pie, Cell, Legend, Tooltip, ResponsiveContainer } from "recharts";
import { getCategoriaDespesaLabel } from "@/constants/categorias-despesas";

interface PieChartProps {
  data: Array<{
    name: string;
    value: number;
  }>;
  title: string;
  colors?: string[];
  categoryLabels?: Record<string, string>;
  legendLimit?: number;
}

const CORES_PADRAO = [
  "#3b82f6",
  "#ef4444",
  "#10b981",
  "#f59e0b",
  "#8b5cf6",
  "#ec4899",
  "#14b8a6",
  "#f97316",
  "#06b6d4",
  "#84cc16",
  "#f43f5e",
  "#a3a3a3",
  "#0f766e",
  "#b45309",
  "#4f46e5",
  "#65a30d",
  "#7c3aed",
  "#be185d",
  "#334155",
];

export function DashboardPieChart({
  data,
  title,
  colors = CORES_PADRAO,
  categoryLabels,
  legendLimit,
}: PieChartProps) {
  const dadosFormatados = data.map((item) => ({
    ...item,
    name: categoryLabels
      ? categoryLabels[item.name] ?? item.name
      : getCategoriaDespesaLabel(item.name),
  }));
  const dadosLegenda =
    legendLimit === undefined
      ? undefined
      : [...dadosFormatados]
          .map((item, index) => ({
            ...item,
            color: colors[index % colors.length],
          }))
          .sort((a, b) => b.value - a.value)
          .slice(0, legendLimit)

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload?.length) {
      const valor = payload[0].value;
      const total = dadosFormatados.reduce((acc, item) => acc + item.value, 0);
      const percentual = ((valor / total) * 100).toFixed(1);

      return (
        <div className="bg-white p-3 border border-gray-300 rounded shadow-lg">
          <p className="text-xs font-bold text-gray-700">{payload[0].name}</p>
          <p className="text-xs text-gray-600">
            R$ {valor.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
          </p>
          <p className="text-xs text-gray-500">{percentual}%</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-white rounded-lg p-6 border border-gray-200">
      <h3 className="text-lg font-bold text-gray-800 mb-4">{title}</h3>
      {dadosFormatados.length > 0 ? (
        <ResponsiveContainer width="100%" height={300}>
          <PieChart>
            <Pie
              data={dadosFormatados}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={(entry) => {
                const total = dadosFormatados.reduce((acc, item) => acc + item.value, 0);
                const percentual = ((entry.value / total) * 100).toFixed(0);
                return `${percentual}%`;
              }}
              outerRadius={80}
              fill="#8884d8"
              dataKey="value"
            >
              {dadosFormatados.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
            {dadosLegenda ? (
              <Legend
                content={() => (
                  <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1">
                    {dadosLegenda.map((item) => (
                      <li
                        key={item.name}
                        className="flex items-center gap-1 text-sm"
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                        <span>{item.name}</span>
                      </li>
                    ))}
                  </ul>
                )}
              />
            ) : (
              <Legend />
            )}
          </PieChart>
        </ResponsiveContainer>
      ) : (
        <div className="h-[300px] flex items-center justify-center text-gray-500">
          Sem dados para exibir
        </div>
      )}
    </div>
  );
}
