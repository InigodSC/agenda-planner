export const DEFAULT_COLOR = '#5b7cfa';
export const PALETTE = ['#5b7cfa', '#12a594', '#46a758', '#f5b301', '#f76b15', '#e5484d', '#d6409f', '#8e4ec6', '#0090ff', '#7c7f88'];
/** Texto negro o blanco, el que más contraste dé sobre `hex`. */
let themeColors = null;
/** El tema activo puede sustituir los colores de PALETTE; los colores propios no cambian. */
export const setThemeColors = (colors) => { themeColors = colors; };
export const shade = (color) => themeColors?.[PALETTE.indexOf(color.toLowerCase())] ?? color;
export const contrastColor = (hex) => {
    const channel = (i) => {
        const c = parseInt(hex.slice(i, i + 2), 16) / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    };
    const luminance = 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
    return luminance > 0.179 ? '#111111' : '#ffffff';
};
export const lookOf = (block, categories) => {
    const category = block.categoryId ? categories[block.categoryId] : undefined;
    const color = shade(block.color ?? category?.color ?? DEFAULT_COLOR);
    return { color, emoji: block.emoji ?? category?.emoji ?? '', textColor: block.textColor ?? contrastColor(color) };
};
export const displayName = (block, categories) => block.name || (block.categoryId ? categories[block.categoryId]?.name : undefined) || 'Sin nombre';
/** Al borrar una categoría, sus bloques conservan el aspecto que tenían. */
export const deleteCategoryOps = (data, id) => {
    const category = data.categories[id];
    if (!category)
        return [];
    const ops = [];
    for (const [date, blocks] of Object.entries(data.days)) {
        for (const block of Object.values(blocks)) {
            if (block.categoryId !== id)
                continue;
            ops.push({
                type: 'putBlock',
                date,
                block: {
                    ...block,
                    name: block.name || category.name,
                    categoryId: null,
                    color: block.color ?? category.color,
                    emoji: block.emoji ?? category.emoji,
                },
            });
        }
    }
    ops.push({ type: 'deleteCategory', id });
    return ops;
};
