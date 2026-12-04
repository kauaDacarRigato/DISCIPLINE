import { describe,it,expect } from "vitest";
import { dateKey,shift,monday,timeLabel,parseTime,mergeItems } from "../lib/discipline";
describe("Planejamento",()=>{it("muda mês e ano sem converter para UTC",()=>{expect(shift("2026-12-31",1)).toBe("2027-01-01");expect(dateKey(new Date(2026,11,31,23))).toBe("2026-12-31")});it("inicia semana na segunda",()=>expect(monday("2026-12-06")).toBe("2026-11-30"));it("trata meia-noite",()=>{expect(timeLabel(1800)).toBe("06:00");expect(parseTime("22:00")).toBe(1320)});it("mescla por id",()=>{expect(mergeItems([],[])).toEqual([])})});
