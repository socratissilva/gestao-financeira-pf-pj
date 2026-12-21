import { Document, Model, Schema, model, models } from "mongoose";

export interface IPagamentoAntecipadoFatura extends Document {
  userId: string;
  cartaoId: Schema.Types.ObjectId;
  mesAno: Date;
  valor: number;
}

const PagamentoAntecipadoFaturaSchema =
  new Schema<IPagamentoAntecipadoFatura>(
    {
      userId: {
        type: String,
        required: true,
        index: true,
      },
      cartaoId: {
        type: Schema.Types.ObjectId,
        ref: "Cartao",
        required: true,
      },
      mesAno: {
        type: Date,
        required: true,
      },
      valor: {
        type: Number,
        required: true,
        min: 0.01,
      },
    },
    { timestamps: true }
  );

PagamentoAntecipadoFaturaSchema.index({
  userId: 1,
  cartaoId: 1,
  mesAno: 1,
});

const PagamentoAntecipadoFatura =
  (models.PagamentoAntecipadoFatura as Model<IPagamentoAntecipadoFatura>) ||
  model<IPagamentoAntecipadoFatura>(
    "PagamentoAntecipadoFatura",
    PagamentoAntecipadoFaturaSchema,
    "pagamentos_antecipados_fatura"
  );

export default PagamentoAntecipadoFatura;
