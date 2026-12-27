import { ordenarComOutrosUltimo } from "./ordenacao-categorias";

export interface OpcaoCategoriaDespesa {
    value: string;
    label: string;
}

const CATEGORIAS_DESPESA_BASE: OpcaoCategoriaDespesa[] = [
    { value: "AJUSTE_CARTOES", label: "Ajuste(Cartões)" },
    { value: "ALIMENTACAO", label: "Alimentação" },
    { value: "EDUCACAO", label: "Educação" },
    { value: "IMPOSTOS", label: "Impostos e Taxas" },
    { value: "INVESTIMENTOS", label: "Investimentos" },
    //{ value: "KELECHI", label: "Kelechi" },
    { value: "ASSINATURA", label: "Assinatura" },
    { value: "LAZER", label: "Lazer" },
    { value: "MORADIA", label: "Moradia" },
    { value: "OUTROS", label: "Outros" },
    { value: "SAUDE", label: "Saúde" },
    { value: "CUIDADOS", label: "Cuidados Pessoais" },
    { value: "TRANSPORTE", label: "Transporte" },
    { value: "VESTUARIO", label: "Vestuário" },
    { value: "VIAGEM", label: "Viagem" },
];

export const CATEGORIAS_DESPESA =
    ordenarComOutrosUltimo(CATEGORIAS_DESPESA_BASE);

export const SUBCATEGORIAS_DESPESA: Record<string, OpcaoCategoriaDespesa[]> = {
    ALIMENTACAO: [
        { value: "ACOUGUE", label: "Açougue" },
        { value: "LANCHE", label: "Lanche" },
        { value: "OUTROS", label: "Outros" },
        { value: "PADARIA", label: "Padaria" },
        { value: "SACOLAO", label: "Sacolão" },
        { value: "SUPERMERCADO", label: "Supermercado" },
    ],
    ASSINATURA: [
        { value: "CELULAR", label: "Celular" },
        { value: "ASSINATURAS_STREAMS", label: "Netflix e outros" },
        { value: "PLATAFORMA", label: "Plataformas ou sites" },
        {value: "IA", label: "Inteligência Artificial" },
        { value: "OUTROS", label: "Outros" },
    ],
    EDUCACAO: [
        { value: "CONCURSO", label: "Concurso" },
        { value: "FACULDADE", label: "Faculdade" },
        { value: "CURSOS", label: "Cursos" },
        { value: "LIVROS", label: "Livros" },
        { value: "MATERIAL_DIDATICO", label: "Material Didático" },
        { value: "OUTROS", label: "Outros" },
    ],
    INVESTIMENTOS: [
        { value: "CASAL", label: "Casal" },
        { value: "FILHO", label: "Filho" },
        { value: "INDIVIDUAL", label: "Individual" },
        { value: "RESERVA", label: "Reserva de Emergência" },
    ],
    IMPOSTOS: [
        { value: "IR", label: "Imposto de Renda" },
        { value: "OAB", label: "taxa da OAB" },
        { value: "DAS", label: "DAS - MEI" },
        { value: "OUTROS", label: "Outros" },
    ],
    LAZER: [
       
        { value: "OUTROS", label: "Outros" },
        { value: "PASSEIOS", label: "Passeios" },
        { value: "RESTAURANTES", label: "Restaurantes" },
    ],
    MORADIA: [
        { value: "AGUA", label: "Água" },
        { value: "CAMA_MESA_BANHO", label: "Cama, Mesa e Banho" },
        { value: "INTERNET", label: "Internet" },
        { value: "LUZ", label: "Luz" },
        { value: "MANUTENCAO_CASA", label: "Manutenção da Casa" },
        { value: "ELETRO", label: "Eletrodomésticos" },
        { value: "MOVEIS", label: "Móveis" },
        { value: "FILHO", label: "Compras para o Filho" },
        { value: "OUTROS", label: "Outros" },
    ],
    SAUDE: [
        { value: "ACADEMIA", label: "Academia" },
        { value: "MEDICOS", label: "Médicos" },
        { value: "MEDICAMENTOS", label: "Medicamentos" },
        { value: "OUTROS", label: "Outros" },
    ],
    CUIDADOS: [
        { value: "CABELO", label: "Corte de cabelo" },
        { value: "SALAO", label: "Salão de beleza" },
        { value: "BARBEIRO", label: "Barbeiro" },
        {value: "MANICURE", label: "Manicure e Pedicure" },
        {value: "ESTETICA", label: "Estética" },
        {value: "DEPILACAO", label: "Depilação" },
        {value: "PRODUTOS", label: "Produtos de beleza" },
        { value: "OUTROS", label: "Outros" },
    ],
    TRANSPORTE: [
        { value: "COMBUSTIVEL", label: "Combustível" },
        { value: "MANUTENCAO", label: "Manutenção" },
        { value: "IPVA", label: "IPVA" },
        { value: "LICENCIAMENTO", label: "Licenciamento" },
        { value: "DPVAT", label: "DPVAT" },
        { value: "MULTA", label: "Multa" },
        { value: "PASSAGEM", label: "Passagem" },
        { value: "OUTROS", label: "Outros" },
    ],
    VIAGEM: [
        { value: "ALIMENTACAO", label: "Alimentação" },
        { value: "HOSPEDAGEM", label: "Hospedagem" },
        { value: "OUTROS", label: "Outros" },
        { value: "TRANSPORTE", label: "Transporte" },
    ],
};

for (const [categoria, opcoes] of Object.entries(SUBCATEGORIAS_DESPESA)) {
    SUBCATEGORIAS_DESPESA[categoria] = ordenarComOutrosUltimo(opcoes);
}

const LEGACY_CATEGORIAS: Record<
    string,
    { categoria: string; subcategoria: string }
> = {
    AGUA: { categoria: "MORADIA", subcategoria: "AGUA" },
    "CUIDADOS - CABELO": { categoria: "CUIDADOS", subcategoria: "CABELO" },
    INTERNET: { categoria: "MORADIA", subcategoria: "INTERNET" },
    LUZ: { categoria: "MORADIA", subcategoria: "LUZ" },
    ASSINATURAS: {
        categoria: "LAZER",
        subcategoria: "ASSINATURAS_STREAMS",
    },
    VIAGEM: { categoria: "VIAGEM", subcategoria: "HOSPEDAGEM" },
    VIAGEM_ALIMENTACAO: {
        categoria: "VIAGEM",
        subcategoria: "ALIMENTACAO",
    },
    VIAGEM_EXTRAS: { categoria: "VIAGEM", subcategoria: "OUTROS" },
    VIAGEM_TRANSPORTE: {
        categoria: "VIAGEM",
        subcategoria: "TRANSPORTE",
    },
};

const SUBCATEGORIA_DESPESA_LABEL = Object.fromEntries(
    Object.values(SUBCATEGORIAS_DESPESA)
        .flat()
        .map((item) => [item.value, item.label])
);

export const CATEGORIAS_DESPESA_LABEL = Object.fromEntries([
    ...CATEGORIAS_DESPESA.map((item) => [item.value, item.label]),
    ...Object.entries(LEGACY_CATEGORIAS).map(([value, legacy]) => [
        value,
        `${CATEGORIAS_DESPESA.find((item) => item.value === legacy.categoria)?.label ?? legacy.categoria} - ${SUBCATEGORIA_DESPESA_LABEL[legacy.subcategoria] ?? legacy.subcategoria}`,
    ]),
]);

export function normalizarCategoriaDespesa(
    categoria: string,
    subcategoria = ""
): { categoria: string; subcategoria: string } {
    const subcategoriaNormalizada =
        categoria.toUpperCase() === "INVESTIMENTOS" &&
        /^COMPRAS? PARA O FILHO$/.test(subcategoria.trim().toUpperCase())
            ? "FILHO"
            : subcategoria;

    if (
        !subcategoriaNormalizada &&
        categoria.trim().toUpperCase() === "INVESTIMENTOS - COMPRAS PARA O FILHO"
    ) {
        return { categoria: "INVESTIMENTOS", subcategoria: "FILHO" };
    }

    if (!subcategoriaNormalizada && LEGACY_CATEGORIAS[categoria]) {
        return LEGACY_CATEGORIAS[categoria];
    }

    return { categoria, subcategoria: subcategoriaNormalizada };
}

export function criarChaveCategoriaDespesa(
    categoria: string,
    subcategoria = ""
): string {
    const normalizada = normalizarCategoriaDespesa(categoria, subcategoria);
    return normalizada.subcategoria
        ? `${normalizada.categoria}::${normalizada.subcategoria}`
        : normalizada.categoria;
}

export function getCategoriaDespesaLabel(
    categoriaOuChave: string,
    subcategoria = ""
): string {
    const [categoriaChave, subcategoriaChave] = categoriaOuChave.split("::");
    const normalizada = normalizarCategoriaDespesa(
        categoriaChave,
        subcategoria || subcategoriaChave || ""
    );
    const categoriaLabel =
        CATEGORIAS_DESPESA.find((item) => item.value === normalizada.categoria)
            ?.label ?? normalizada.categoria;

    if (!normalizada.subcategoria) {
        return CATEGORIAS_DESPESA_LABEL[categoriaOuChave] ?? categoriaLabel;
    }

    const subcategoriaLabel =
        SUBCATEGORIA_DESPESA_LABEL[normalizada.subcategoria] ??
        normalizada.subcategoria;

    return `${categoriaLabel} - ${subcategoriaLabel}`;
}
