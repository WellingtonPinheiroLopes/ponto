export function mapPointRow(row) {
    const [data, , entrada, idaAlmoco, voltaAlmoco, saida] = row;
    return { data, entrada, idaAlmoco, voltaAlmoco, saida };
}
