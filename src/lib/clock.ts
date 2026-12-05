export function now(): Date {
  return new Date(process.env.DEMO_NOW || '2026-12-08T09:00:00-05:00');
}
