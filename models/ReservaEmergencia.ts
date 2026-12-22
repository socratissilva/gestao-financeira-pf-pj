import mongoose, { Document, Model, Schema, Types, model, models } from "mongoose";
import { RESERVA_PRODUTOS, type ReservaProduto } from "@/constants/reserva-emergencia";

export const RESERVA_MOVIMENTO_TIPOS = ["aporte", "resgate"] as const;
export type ReservaMovimentoTipo = (typeof RESERVA_MOVIMENTO_TIPOS)[number];

export interface IReservaEmergencia extends Document {
  userId: string;
  instituicao: string;
  produto: ReservaProduto;
  saldo: number;
  movimentacoes: Array<{
    _id: Types.ObjectId;
    tipo: ReservaMovimentoTipo;
    valor: number;
    data: Date;
    createdAt: Date;
  }>;
}

const MovimentacaoSchema = new Schema(
  {
    tipo: {
      type: String,
      enum: RESERVA_MOVIMENTO_TIPOS,
      required: true,
    },
    valor: {
      type: Number,
      required: true,
      min: 0.01,
    },
    data: {
      type: Date,
      required: true,
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

const ReservaEmergenciaSchema = new Schema<IReservaEmergencia>(
  {
    userId: {
      type: String,
      required: true,
    },
    instituicao: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    produto: {
      type: String,
      enum: RESERVA_PRODUTOS.map(({ value }) => value),
      required: true,
    },
    saldo: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    movimentacoes: {
      type: [MovimentacaoSchema],
      default: [],
    },
  },
  { timestamps: true }
);

if (models.ReservaEmergencia && !models.ReservaEmergencia.schema.path("produto")) {
  mongoose.deleteModel("ReservaEmergencia");
}

ReservaEmergenciaSchema.index(
  { userId: 1, instituicao: 1, produto: 1 },
  { unique: true }
);

const ReservaEmergencia =
  (models.ReservaEmergencia as Model<IReservaEmergencia>) ||
  model<IReservaEmergencia>(
    "ReservaEmergencia",
    ReservaEmergenciaSchema,
    "reservas_emergencia"
  );

export default ReservaEmergencia;
