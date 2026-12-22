"use client";
import { createContext, useContext } from "react";

/** "next" ao avançar, "back" ao voltar, "rotulo" quando a câmera vira o rótulo (ou o contrário): aí quem anima é a transição da tela e o corpo do passo fica parado. */
export type WizardDir = "next" | "back" | "rotulo";
/** Direção da última troca de passo do assistente; `undefined` no primeiro passo. */
export const WizardDirection = createContext<WizardDir | undefined>(undefined);
export const useWizardDirection = () => useContext(WizardDirection);
