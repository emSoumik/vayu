/**
 * Deliberately static wellbeing-demo content. It is not derived from a person,
 * sensor, diagnosis, or clinical model.
 */
export const healthDemo = {
  wellbeingCue: 78,
  insight:
    'Illustrative wellbeing demo only. It is not based on your body or health.',
} as const;

export type HealthDemo = typeof healthDemo;
