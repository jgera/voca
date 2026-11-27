export interface MockNutritionProfile {
  canonicalName: string;
  aliases: string[];
  defaultUnit: string;
  caloriesPerUnit: number;
  proteinPerUnit: number;
  carbsPerUnit: number;
  fatPerUnit: number;
  gramsPerPiece?: number;
}

/**
 * Clearly-labeled mock nutrition table for MVP testing (including Indian food items).
 * Values are approximate test fixtures, not clinical nutrition advice.
 */
export const MOCK_NUTRITION_TABLE: MockNutritionProfile[] = [
  {
    canonicalName: 'Chapati',
    aliases: ['chapati', 'chapatis', 'roti', 'rotis', 'phulka', 'phulkas'],
    defaultUnit: 'piece',
    caloriesPerUnit: 104,
    proteinPerUnit: 3.1,
    carbsPerUnit: 18.0,
    fatPerUnit: 2.2,
    gramsPerPiece: 35,
  },
  {
    canonicalName: 'Dal',
    aliases: ['dal', 'daal', 'lentils', 'toor dal', 'moong dal', 'tadka dal'],
    defaultUnit: 'bowl',
    caloriesPerUnit: 180,
    proteinPerUnit: 10.5,
    carbsPerUnit: 27.0,
    fatPerUnit: 3.5,
    gramsPerPiece: 200,
  },
  {
    canonicalName: 'Butter',
    aliases: ['butter', 'makkhan'],
    defaultUnit: 'grams',
    caloriesPerUnit: 7.17,
    proteinPerUnit: 0.01,
    carbsPerUnit: 0.0,
    fatPerUnit: 0.81,
    gramsPerPiece: 1,
  },
  {
    canonicalName: 'Ghee',
    aliases: ['ghee', 'clarified butter'],
    defaultUnit: 'tsp',
    caloriesPerUnit: 45,
    proteinPerUnit: 0.0,
    carbsPerUnit: 0.0,
    fatPerUnit: 5.0,
    gramsPerPiece: 5,
  },
  {
    canonicalName: 'Idli',
    aliases: ['idli', 'idlis'],
    defaultUnit: 'piece',
    caloriesPerUnit: 58,
    proteinPerUnit: 2.0,
    carbsPerUnit: 12.0,
    fatPerUnit: 0.4,
    gramsPerPiece: 40,
  },
  {
    canonicalName: 'Dosa',
    aliases: ['dosa', 'dosas', 'masala dosa', 'plain dosa'],
    defaultUnit: 'piece',
    caloriesPerUnit: 168,
    proteinPerUnit: 3.9,
    carbsPerUnit: 29.0,
    fatPerUnit: 3.7,
    gramsPerPiece: 95,
  },
  {
    canonicalName: 'Paneer',
    aliases: ['paneer', 'cottage cheese', 'paneer bhurji'],
    defaultUnit: 'grams',
    caloriesPerUnit: 2.65,
    proteinPerUnit: 0.18,
    carbsPerUnit: 0.03,
    fatPerUnit: 0.21,
    gramsPerPiece: 1,
  },
  {
    canonicalName: 'Poha',
    aliases: ['poha', 'kanda poha', 'flattened rice'],
    defaultUnit: 'bowl',
    caloriesPerUnit: 250,
    proteinPerUnit: 5.0,
    carbsPerUnit: 45.0,
    fatPerUnit: 5.5,
    gramsPerPiece: 180,
  },
  {
    canonicalName: 'Paratha',
    aliases: ['paratha', 'parathas', 'aloo paratha', 'gobhi paratha'],
    defaultUnit: 'piece',
    caloriesPerUnit: 210,
    proteinPerUnit: 4.5,
    carbsPerUnit: 30.0,
    fatPerUnit: 8.0,
    gramsPerPiece: 80,
  },
  {
    canonicalName: 'Curd',
    aliases: ['curd', 'dahi', 'yogurt'],
    defaultUnit: 'bowl',
    caloriesPerUnit: 98,
    proteinPerUnit: 5.5,
    carbsPerUnit: 7.5,
    fatPerUnit: 5.0,
    gramsPerPiece: 150,
  },
  {
    canonicalName: 'Steamed Rice',
    aliases: ['rice', 'chawal', 'steamed rice', 'jeera rice'],
    defaultUnit: 'bowl',
    caloriesPerUnit: 205,
    proteinPerUnit: 4.3,
    carbsPerUnit: 44.5,
    fatPerUnit: 0.4,
    gramsPerPiece: 160,
  },
  {
    canonicalName: 'Masala Chai',
    aliases: ['chai', 'tea', 'masala chai'],
    defaultUnit: 'cup',
    caloriesPerUnit: 75,
    proteinPerUnit: 2.2,
    carbsPerUnit: 10.5,
    fatPerUnit: 2.5,
    gramsPerPiece: 150,
  },
  {
    canonicalName: 'Egg',
    aliases: ['egg', 'eggs', 'boiled egg', 'omelette', 'anda'],
    defaultUnit: 'piece',
    caloriesPerUnit: 78,
    proteinPerUnit: 6.3,
    carbsPerUnit: 0.6,
    fatPerUnit: 5.3,
    gramsPerPiece: 50,
  },
  {
    canonicalName: 'Chicken Breast',
    aliases: ['chicken', 'chicken breast', 'grilled chicken'],
    defaultUnit: 'grams',
    caloriesPerUnit: 1.65,
    proteinPerUnit: 0.31,
    carbsPerUnit: 0.0,
    fatPerUnit: 0.036,
    gramsPerPiece: 1,
  },
  {
    canonicalName: 'Apple',
    aliases: ['apple', 'apples', 'seb'],
    defaultUnit: 'piece',
    caloriesPerUnit: 95,
    proteinPerUnit: 0.5,
    carbsPerUnit: 25.0,
    fatPerUnit: 0.3,
    gramsPerPiece: 180,
  },
  {
    canonicalName: 'Banana',
    aliases: ['banana', 'bananas', 'kela'],
    defaultUnit: 'piece',
    caloriesPerUnit: 105,
    proteinPerUnit: 1.3,
    carbsPerUnit: 27.0,
    fatPerUnit: 0.4,
    gramsPerPiece: 118,
  },
];

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

export function estimateMockNutrition(
  foodName: string,
  quantity: number,
  unit?: string
): {
  canonicalName: string;
  resolvedUnit: string;
  calories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
} {
  const normalized = foodName.trim().toLowerCase();
  const profile = MOCK_NUTRITION_TABLE.find(
    (item) =>
      item.canonicalName.toLowerCase() === normalized ||
      item.aliases.some((alias) => normalized === alias || normalized.includes(alias))
  );

  const safeQty = Number.isFinite(quantity) && quantity > 0 ? quantity : 1;

  if (!profile) {
    // Fallback generic mock estimate
    const resolvedUnit = unit?.trim() || 'serving';
    return {
      canonicalName: foodName.trim() || 'Custom Food',
      resolvedUnit,
      calories: Math.round(140 * safeQty),
      proteinGrams: round1(4.0 * safeQty),
      carbsGrams: round1(20.0 * safeQty),
      fatGrams: round1(4.5 * safeQty),
    };
  }

  const normalizedUnit = (unit || profile.defaultUnit).trim().toLowerCase();
  let multiplier = safeQty;

  // Convert grams/ml if profile is piece/bowl-based or vice versa
  if (
    (normalizedUnit === 'g' || normalizedUnit === 'gram' || normalizedUnit === 'grams') &&
    profile.defaultUnit !== 'grams' &&
    profile.gramsPerPiece
  ) {
    multiplier = safeQty / profile.gramsPerPiece;
  } else if (
    (normalizedUnit === 'piece' || normalizedUnit === 'pieces' || normalizedUnit === 'serving') &&
    profile.defaultUnit === 'grams'
  ) {
    multiplier = safeQty * 100;
  }

  return {
    canonicalName: profile.canonicalName,
    resolvedUnit: unit?.trim() || profile.defaultUnit,
    calories: Math.round(profile.caloriesPerUnit * multiplier),
    proteinGrams: round1(profile.proteinPerUnit * multiplier),
    carbsGrams: round1(profile.carbsPerUnit * multiplier),
    fatGrams: round1(profile.fatPerUnit * multiplier),
  };
}
