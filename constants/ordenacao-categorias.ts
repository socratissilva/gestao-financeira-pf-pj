export function ordenarComOutrosUltimo<T extends { label: string }>(
    opcoes: readonly T[]
): T[] {
    const ehOutros = (label: string) =>
        label.trim().localeCompare("Outros", "pt-BR", {
            sensitivity: "base",
        }) === 0;

    const demais = opcoes
        .filter((opcao) => !ehOutros(opcao.label))
        .sort((a, b) =>
            a.label.localeCompare(b.label, "pt-BR")
        );
    const outros = opcoes.filter((opcao) => ehOutros(opcao.label));

    return [...demais, ...outros];
}
