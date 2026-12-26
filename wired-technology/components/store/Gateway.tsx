"use client";
import {createContext,useContext,type ReactNode} from "react";
const Gateway=createContext("Iion Pay");
export function GatewayProvider({enabled,children}:{enabled:boolean;children:ReactNode}){
 return <Gateway.Provider value={enabled?"Mercado Pago":"Iion Pay"}>{children}</Gateway.Provider>
}
export function useGateway(){return useContext(Gateway)}
