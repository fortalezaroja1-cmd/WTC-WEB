export const paths=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
export function play(moves:number[]){
 const board=Array<string>(9).fill("");
 const win=(s:string)=>paths.find(row=>row.every(i=>board[i]===s));
 const threat=(s:string)=>paths.find(row=>row.filter(i=>board[i]===s).length===2&&row.some(i=>!board[i]))?.find(i=>!board[i]);
 for(const m of moves){
  if(!Number.isInteger(m)||m<0||m>8||board[m]||win("X")||win("O"))throw Error("Invalid move");
  board[m]="X";
  if(win("X")||!board.includes(""))break;
  const cpu=threat("O")??threat("X")??[4,0,8,2,6,1,7,3,5].find(i=>!board[i]);
  if(cpu!==undefined)board[cpu]="O";
 }
 const row=win("X")||win("O");
 return {board,row,result:row?board[row[0]]:board.includes("")?"":"draw"};
}
export const period=2400;
export function hit(ms:number){return ms>=800&&ms%800>=400}
