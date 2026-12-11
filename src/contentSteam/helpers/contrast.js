const FALLBACK_BACKGROUND = { r: 27, g: 40, b: 56, a: 1 };
const WHITE = { r: 255, g: 255, b: 255, a: 1 };
const BLACK = { r: 0, g: 0, b: 0, a: 1 };

export const getReadableTextColor = (elem, minRatio = 4.5) => {
    const background = getEffectiveBackground(elem);
    const base =
        getContrastRatio(WHITE, background) >=
        getContrastRatio(BLACK, background)
            ? WHITE
            : BLACK;

    for (let percent = 70; percent <= 100; percent += 5) {
        const color = roundColor(
            composite({ ...base, a: percent / 100 }, background)
        );

        if (getContrastRatio(color, background) >= minRatio) {
            return toCss(color);
        }
    }

    return toCss(base);
};

export const getContrastRatio = (a, b) => {
    const [high, low] = [getLuminance(a), getLuminance(b)].sort(
        (x, y) => y - x
    );

    return (high + 0.05) / (low + 0.05);
};

export const getEffectiveBackground = (elem) => {
    const layers = [];

    for (let node = elem; node?.nodeType === 1; node = node.parentElement) {
        const color = parseColor(getComputedStyle(node).backgroundColor);

        if (color && color.a > 0) {
            layers.push(color);

            if (color.a >= 1) {
                break;
            }
        }
    }

    const result = layers.reduceRight(
        (bottom, top) => composite(top, bottom),
        FALLBACK_BACKGROUND
    );

    return { ...result, a: 1 };
};

const parseColor = (value) => {
    const match = /rgba?\(([^)]+)\)/.exec(value ?? '');
    if (!match) {
        return null;
    }

    const [r, g, b, alpha = '1'] = match[1].split(/[\s,/]+/).filter(Boolean);
    const a = alpha.endsWith('%') ? parseFloat(alpha) / 100 : Number(alpha);
    const color = { r: Number(r), g: Number(g), b: Number(b), a };

    return Object.values(color).every(Number.isFinite) ? color : null;
};

const composite = (top, bottom) => {
    const a = top.a + bottom.a * (1 - top.a);
    if (a === 0) {
        return { r: 0, g: 0, b: 0, a: 0 };
    }

    const mix = (key) =>
        (top[key] * top.a + bottom[key] * bottom.a * (1 - top.a)) / a;

    return { r: mix('r'), g: mix('g'), b: mix('b'), a };
};

const getLuminance = ({ r, g, b }) => {
    const linear = (value) => {
        const v = value / 255;

        return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    };

    return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
};

const roundColor = ({ r, g, b, a }) => ({
    r: Math.round(r),
    g: Math.round(g),
    b: Math.round(b),
    a,
});

const toCss = ({ r, g, b }) => `rgb(${r}, ${g}, ${b})`;
