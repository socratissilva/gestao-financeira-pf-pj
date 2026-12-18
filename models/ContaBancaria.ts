import mongoose, { Schema, model, models } from "mongoose";

const ContaBancariaSchema = new Schema(
  {
    usuarioId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    nome: {
      type: String,
      required: true,
      trim: true,
    },
    banco: {
      type: String,
      default: "",
      trim: true,
    },
    tipo: {
      type: String,
      enum: ["CORRENTE", "POUPANCA", "SALARIO", "OUTROS"],
      default: "CORRENTE",
    },
    moeda: {
      type: String,
      default: "BRL",
      trim: true,
    },
    saldo: {
      type: Number,
      default: 0,
    },
    pluggyAccountId: {
      type: String,
      default: null,
      index: true,
    },
    pluggyItemId: {
      type: String,
      default: null,
    },
    sincronizadaEm: {
      type: Date,
      default: null,
    },
    ativa: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

export default models.ContaBancaria ||
  model("ContaBancaria", ContaBancariaSchema);
