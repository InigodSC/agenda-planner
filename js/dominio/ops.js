export const applyOps = (data, ops) => {
    const days = { ...data.days };
    const categories = { ...data.categories };
    let settings = data.settings;
    for (const op of ops) {
        switch (op.type) {
            case 'putBlock':
                days[op.date] = { ...days[op.date], [op.block.id]: op.block };
                break;
            case 'deleteBlock': {
                const day = { ...days[op.date] };
                delete day[op.id];
                days[op.date] = day;
                break;
            }
            case 'setDay':
                days[op.date] = Object.fromEntries(op.blocks.map((b) => [b.id, b]));
                break;
            case 'deleteDay':
                delete days[op.date];
                break;
            case 'putCategory':
                categories[op.category.id] = op.category;
                break;
            case 'deleteCategory':
                delete categories[op.id];
                break;
            case 'putSettings':
                settings = op.settings;
                break;
        }
    }
    return { days, categories, settings };
};
