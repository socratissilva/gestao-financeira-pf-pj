import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCurrency } from "@/utils/formatCurrency";

interface DashboardRevenueSourcesChartProps {
  data: Array<{
    name: string;
    prevista: number;
    realizada: number;
  }>;
  categoryLabels: Record<string, string>;
}

export function DashboardRevenueSourcesChart({
  data,
  categoryLabels,
}: DashboardRevenueSourcesChartProps) {
  const dadosFormatados = data
    .map((item) => ({
      ...item,
      categoria: categoryLabels[item.name] ?? item.name,
    }))
    .sort((a, b) => a.categoria.localeCompare(b.categoria, "pt-BR"));

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-6">
      <h3 className="mb-1 text-lg font-bold text-gray-800">
        Fontes de Receita por Categoria
      </h3>
      <p className="mb-4 text-sm text-gray-500">
        Previstas e realizadas no período selecionado
      </p>
      {dadosFormatados.length > 0 ? (
        <ResponsiveContainer width="100%" height={Math.max(300, dadosFormatados.length * 42)}>
          <BarChart
            data={dadosFormatados}
            layout="vertical"
            margin={{ left: 12, right: 16 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis
              type="number"
              tick={{ fontSize: 11 }}
              tickFormatter={(value: number) => value.toLocaleString("pt-BR")}
              stroke="#9ca3af"
            />
            <YAxis
              type="category"
              dataKey="categoria"
              width={160}
              tick={{ fontSize: 11 }}
              stroke="#9ca3af"
            />
            <Tooltip
              formatter={(value) => formatCurrency(Number(value))}
            />
            <Legend />
            <Bar
              dataKey="prevista"
              name="Prevista"
              fill="#3b82f6"
              radius={[0, 4, 4, 0]}
            />
            <Bar
              dataKey="realizada"
              name="Realizada"
              fill="#10b981"
              radius={[0, 4, 4, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      ) : (
        <div className="flex h-[300px] items-center justify-center text-gray-500">
          Sem dados de receita para o período selecionado
        </div>
      )}
    </div>
  );
}
