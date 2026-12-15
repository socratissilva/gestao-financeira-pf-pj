import { Schema, model, models, Model, Document } from "mongoose";

/* =========================
   TIPAGEM
========================= */
export interface IReceitaRealizada extends Document {
  userId: string;
  mesAno: Date;
  categoria: string;
  valor: number;
  observacao: string;
}

/* =========================
   SCHEMA
========================= */
const ReceitaRealizadaSchema = new Schema<IReceitaRealizada>(
  {
    userId: {
      type: String,
      required: true,
      index: true,
    },

    mesAno: {
      type: Date,
      required: true,
    },

    categoria: {
      type: String,
      required: true,
      enum: [
        "DECIMO",
        "FERIAS",
        "OUTROS",
        "RENDA_FIXA_KATIA",
        "RENDA_FIXA_SOCRATIS",
        "RENDA_VARIAVEL_KATIA",
        "RENDA_VARIAVEL_SOCRATIS",
        "RESGATE",
        "TICKET",
        "MES_ANTERIOR",
        "RENDA_1",
        "RENDA_2",
      ],
    },

    valor: {
      type: Number,
      required: true,
      min: 0,
    },

    observacao: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

/* =========================
   MODEL
========================= */
const ReceitaRealizada =
  (models.ReceitaRealizada as Model<IReceitaRealizada>) ||
  model<IReceitaRealizada>(
    "ReceitaRealizada",
    ReceitaRealizadaSchema,
    "receitas_realizadas"
  );

export default ReceitaRealizada;