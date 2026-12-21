const colors: Record<string,string> = {
  centelsa:"#ef233c","mercury electric":"#006aff",mercury:"#006aff",
  "trefielec centel":"#00adbc",titanium:"#64748b",brickell:"#ea580c",
  pretul:"#eab308",codelca:"#16a34a",lexmana:"#7c3aed",arpia:"#dc2626","new connection":"#0284c7"
};
export function brandLight(brand:string){
  const color=colors[(brand||"").trim().toLowerCase()]||"#00afcd";
  return {borderColor:color+"80",boxShadow:"0 0 0 1px "+color+"18, 0 3px 14px "+color+"22"};
}
