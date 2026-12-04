import {describe,it,expect} from "vitest";
import {layoutDay,agendaTime,type Item} from "../lib/discipline";
const day="2026-12-04";
function block(id:string,start_min:number,end_min:number,date=day):Item{return {id,user_id:"u",kind:"block",title:id,day:date,priority:null,completed:false,position:0,start_min,end_min,deleted:false}}
describe("agenda proporcional",()=>{
 it("preenche sete horas sem botões vazios",()=>{const result=layoutDay([block("work",0,420)],day);expect(result.blocks[0]).toMatchObject({start:0,end:420,lanes:1});expect(result.free[0]).toEqual({start:420,end:480})});
 it("preserva minutos e lacunas",()=>{const result=layoutDay([block("a",90,165)],day);expect(result.blocks[0]).toMatchObject({start:90,end:165});expect(result.free).toContainEqual({start:60,end:90});expect(result.free).toContainEqual({start:165,end:180})});
 it("recorta a meia-noite nos dois dias",()=>{const item=block("night",1320,1860,"2026-12-03");expect(layoutDay([item],"2026-12-03").blocks[0].end).toBe(1440);expect(layoutDay([item],day).blocks[0]).toMatchObject({start:0,end:420});expect(agendaTime(1440)).toBe("24:00")});
 it("mantém sobreposições em colunas distintas",()=>{const result=layoutDay([block("a",0,120),block("b",60,180),block("c",180,240)],day);expect(result.blocks.map(x=>[x.lane,x.lanes])).toEqual([[0,2],[1,2],[0,1]])});
});
