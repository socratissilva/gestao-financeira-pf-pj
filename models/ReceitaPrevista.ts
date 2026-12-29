import { Schema, model, models, Model, Document } from "mongoose";

/* =========================
   TIPAGEM
========================= */
export interface IReceitaPrevista extends Document {
  userId: string;
  mesAno: Date;
  categoria: string;
  valor: number;

  valorRecebido: number | null;
  dataRecebimento: Date | null;

  observacao: string;
  recorrente: boolean;
  mesAnoFim: Date | null;
}

/* =========================
   SCHEMA
========================= */
const ReceitaPrevistaSchema = new Schema<IReceitaPrevista>(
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

    valorRecebido: {
      type: Number,
      default: null,
      min: 0,
    },
    dataRecebimento: {
      type: Date,
      default: null,
    },

    observacao: {
      type: String,
      default: "",
    },
    recorrente: {
      type: Boolean,
      default: false,
    },
    mesAnoFim: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

/* =========================
   MODEL
========================= */
const ReceitaPrevista =
  (models.ReceitaPrevista as Model<IReceitaPrevista>) ||
  model<IReceitaPrevista>(
    "ReceitaPrevista",
    ReceitaPrevistaSchema,
    "receitas_previstas"
  );

export default ReceitaPrevista;