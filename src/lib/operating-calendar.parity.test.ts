import { describe, expect, it } from "vitest";
import { computeSchedule } from "./operating-calendar";

// Mesmos casos de supabase/tests/0028_order_schedule_test.sql: a tela e o banco
// (pay_order → _order_schedule) precisam dar a mesma data. Comparação hora a hora de
// 13 meses feita no staging em 2026-11-28: 9.576 horários, 0 diferenças.
const CASES: [string, string, string, string][] = [
  ["2026-11-28T10:00:00-03:00", "2026-11-30", "2026-12-02", "sábado → seg / qua"],
  ["2026-11-30T17:59:00-03:00", "2026-11-30", "2026-12-02", "segunda antes das 18h"],
  ["2026-11-30T18:00:00-03:00", "2026-12-02", "2026-12-04", "segunda às 18h"],
  ["2026-11-19T10:00:00-03:00", "2026-11-23", "2026-11-25", "feriado de 20/11"],
  ["2026-12-23T19:00:00-03:00", "2026-12-28", "2026-12-30", "Natal na sexta"],
  ["2027-02-05T12:00:00-03:00", "2027-02-05", "2027-02-10", "Carnaval"],
  ["2026-04-17T20:00:00-03:00", "2026-04-20", "2026-04-22", "sexta 20h"],
];

describe("computeSchedule (igual ao banco, 0028)", () => {
  it.each(CASES)("%s → %s / %s (%s)", (at, collect, pickup) => {
    expect(computeSchedule(at)).toEqual({ collect, pickup });
  });
});
