import { motion } from 'motion/react';
import {
  TrendingDown,
  Scale,
  TrendingUp,
  Sparkles,
  Flame,
  CheckCircle2,
  Dumbbell,
  Wheat,
  Droplet,
  Leaf,
  type LucideIcon
} from 'lucide-react';
import type { AdminPlanConfig } from '../../pages/Admin/adminData';

const iconMap: Record<string, LucideIcon> = {
  TrendingDown,
  Scale,
  TrendingUp,
  Sparkles,
  Flame
};

export type NutritionKey = 'protein' | 'carbohydrates' | 'fat' | 'fibre';

/**
 * Canonical order and labels for the nutrition rows on the plan card. The
 * homepage and the admin editor both use this list so a value entered in the
 * admin always lands in the same row on the card.
 */
export const NUTRITION_FIELDS: Array<{
  key: NutritionKey;
  label: string;
  aliases: string[];
  icon: LucideIcon;
}> = [
  { key: 'protein', label: 'Protein', aliases: ['protein'], icon: Dumbbell },
  { key: 'carbohydrates', label: 'Carbohydrates', aliases: ['carbohydrates', 'carbs'], icon: Wheat },
  { key: 'fat', label: 'Fat', aliases: ['fat'], icon: Droplet },
  { key: 'fibre', label: 'Fibre', aliases: ['fibre', 'fiber'], icon: Leaf }
];

const NUTRITION_BY_ALIAS: Record<string, (typeof NUTRITION_FIELDS)[number]> = NUTRITION_FIELDS.reduce(
  (acc, field) => {
    for (const alias of field.aliases) acc[alias] = field;
    return acc;
  },
  {} as Record<string, (typeof NUTRITION_FIELDS)[number]>
);

export const stripGramUnit = (value = '') => value.replace(/\s*g(?:rams?)?\.?$/i, '').trim();

const withGramUnit = (value = '') => {
  const trimmed = value.trim();
  if (!trimmed) return '';
  // Keep an explicitly typed unit, otherwise treat the value as grams.
  if (/[a-z]$/i.test(trimmed)) return trimmed;
  return `${trimmed} g`;
};

/**
 * Plans store the nutrition table as tab-separated benefit lines, e.g.
 * "Protein\t97.6 g". Split those from ordinary perk bullets so the card can
 * render a table and fall back to checkmarks for plans without macros.
 */
export function splitPlanBenefits(benefits: string[] = []) {
  const values = parseNutritionValues(benefits);
  const extras: string[] = [];

  for (const line of benefits) {
    const [rawLabel] = String(line).split('\t');
    // "Nutritional Information  Average per Day" is the table caption.
    if (/nutritional information/i.test(rawLabel)) continue;
    if (NUTRITION_BY_ALIAS[rawLabel.trim().toLowerCase()]) continue;
    const text = String(line).replace(/\s+/g, ' ').trim();
    if (text) extras.push(text);
  }

  const nutrition = NUTRITION_FIELDS.filter((field) => values[field.key]).map((field) => ({
    label: field.label,
    value: values[field.key],
    icon: field.icon
  }));

  return { nutrition, extras };
}

/** Read the four macro values out of the stored benefit lines. */
export function parseNutritionValues(benefits: string[] = []): Record<NutritionKey, string> {
  const values: Record<NutritionKey, string> = {
    protein: '',
    carbohydrates: '',
    fat: '',
    fibre: ''
  };

  for (const line of benefits) {
    const [rawLabel, ...rest] = String(line).split('\t');
    const field = NUTRITION_BY_ALIAS[rawLabel.trim().toLowerCase()];
    if (!field) continue;
    const value = rest.join(' ').trim();
    if (value) values[field.key] = value;
  }

  return values;
}

/** Turn the admin's macro inputs + perk bullets back into stored benefits. */
export function buildPlanBenefits(
  nutrition: Record<NutritionKey, string>,
  extras: string[] = []
): string[] {
  const lines: string[] = [];
  const hasNutrition = NUTRITION_FIELDS.some((field) => nutrition[field.key]?.trim());

  if (hasNutrition) {
    lines.push('Nutritional Information\tAverage per Day');
    for (const field of NUTRITION_FIELDS) {
      const value = withGramUnit(nutrition[field.key]);
      if (value) lines.push(`${field.label}\t${value}`);
    }
  }

  for (const extra of extras) {
    const text = String(extra).trim();
    if (text) lines.push(text);
  }

  return lines;
}

/** Clean values like "1,739 kcal kcal/day" down to "1,739 kcal". */
export function normalizeCalories(value = '') {
  return String(value)
    .replace(/\s*kcal(?:\s*kcal)*\s*(?:\/\s*day)?/gi, ' kcal')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Only the number is shown; the card adds the "kcal" label itself. */
export function calorieNumber(value = '') {
  return String(value).replace(/\s*kcal.*$/i, '').trim();
}

export const planIconFor = (plan: Pick<AdminPlanConfig, 'id' | 'title'> & { icon?: string }): LucideIcon => {
  if (plan.icon && iconMap[plan.icon]) return iconMap[plan.icon];
  const key = `${plan.id || ''} ${plan.title || ''}`.toLowerCase();
  if (key.includes('loss') || key.includes('shed') || key.includes('burn')) return Flame;
  if (key.includes('gain') || key.includes('muscle') || key.includes('bulk')) return TrendingUp;
  if (key.includes('balance') || key.includes('maintain') || key.includes('scale')) return Scale;
  return Sparkles;
};

export const planAccentFor = (title = '') => {
  const key = title.toLowerCase();
  if (key.includes('loss') || key.includes('shed') || key.includes('burn')) return 'bg-rose-50 text-rose-500';
  if (key.includes('gain') || key.includes('muscle') || key.includes('bulk')) return 'bg-orange-50 text-orange-500';
  if (key.includes('balance') || key.includes('maintain') || key.includes('scale')) return 'bg-emerald-50 text-emerald-600';
  return 'bg-sky-50 text-sky-500';
};

export function PlanCard({
  plan,
  isFeatured,
  delay = 0,
  onSelect,
  preview = false
}: {
  plan: AdminPlanConfig;
  isFeatured: boolean;
  delay?: number;
  onSelect: () => void;
  /** Render the card in a static state, used by the admin live preview. */
  preview?: boolean;
  // Accepted so <PlanCard key="..."/> type-checks without @types/react.
  key?: any;
}) {
  const Icon = planIconFor(plan);
  const accent = planAccentFor(plan.title);
  const { nutrition, extras } = splitPlanBenefits(plan.benefits);
  const kcal = calorieNumber(plan.calories);
  const subtitle = (plan.subtitle || plan.description || '').toString().trim();

  return (
    <motion.article
      initial={preview ? false : { opacity: 0, y: 30 }}
      whileInView={preview ? undefined : { opacity: 1, y: 0 }}
      viewport={preview ? undefined : { once: true, margin: '-100px' }}
      transition={preview ? undefined : { delay }}
      className={`flex w-full flex-col rounded-2xl border bg-white p-6 shadow-sm transition-shadow hover:shadow-md md:rounded-[32px] md:p-8 ${
        isFeatured ? 'border-emerald-300 ring-2 ring-emerald-100' : 'border-slate-200'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl md:h-12 md:w-12 md:rounded-2xl ${accent}`}>
          <Icon className="h-5 w-5 md:h-6 md:w-6" />
        </span>
        {isFeatured && (
          <span className="rounded-full bg-emerald-600 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-white">
            {(plan as any).badge || 'Most Popular'}
          </span>
        )}
      </div>

      <h3 className="mt-4 text-xl font-bold text-slate-900 md:text-2xl">{plan.title}</h3>
      {subtitle && <p className="mt-1 line-clamp-2 text-sm text-slate-500">{subtitle}</p>}

      {kcal && (
        <div className="mt-5 flex items-center gap-3 rounded-xl bg-emerald-50 px-4 py-3 ring-1 ring-emerald-100">
          <Flame className="h-6 w-6 shrink-0 text-emerald-600" strokeWidth={2.5} />
          <div className="leading-none">
            <div className="text-xl font-extrabold text-slate-900 md:text-2xl">
              {kcal} <span className="text-xs font-semibold text-slate-500">kcal</span>
            </div>
            <div className="mt-1 text-[11px] font-medium text-slate-500">Average per day</div>
          </div>
        </div>
      )}

      {(nutrition.length > 0 || extras.length > 0) && (
        <div className="mt-4">
          {nutrition.map((row) => {
            const RowIcon = row.icon;
            return (
              <div
                key={row.label}
                className="flex items-center justify-between gap-3 border-b border-slate-100 py-2.5 last:border-b-0"
              >
                <span className="flex items-center gap-2.5 text-sm font-medium text-slate-600">
                  <RowIcon className="h-4 w-4 shrink-0 text-emerald-600" strokeWidth={2.2} />
                  {row.label}
                </span>
                <span className="text-sm font-bold tabular-nums text-slate-900">{row.value}</span>
              </div>
            );
          })}
          {extras.map((extra, index) => (
            <div
              key={`${extra}-${index}`}
              className="flex items-start gap-2.5 border-b border-slate-100 py-2.5 text-sm font-medium text-slate-600 last:border-b-0"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
              <span>{extra}</span>
            </div>
          ))}
        </div>
      )}

      <div className="mt-auto pt-5">
        <div className="flex items-baseline gap-1.5">
          <span className="text-2xl font-extrabold text-slate-900 md:text-3xl">₹{plan.pricePerWeek}</span>
          <span className="text-sm font-medium text-slate-400">/week</span>
        </div>
        <button
          onClick={onSelect}
          className={`mt-3 w-full rounded-xl py-3 text-sm font-bold transition-colors md:text-base ${
            isFeatured
              ? 'bg-emerald-600 text-white hover:bg-emerald-700'
              : 'border border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
          }`}
        >
          Choose {plan.title}
        </button>
      </div>
    </motion.article>
  );
}
