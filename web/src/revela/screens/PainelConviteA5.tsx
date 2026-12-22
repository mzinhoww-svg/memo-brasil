"use client";
/* Painel-convite-a5 (17k): a mesma placa, com o nome da festa no lugar da frase. */
import { QRConvite, type QRConviteProps } from "./QRConvite";

export const PainelConviteA5 = (p: QRConviteProps = {}) => <QRConvite tipo="convite" {...p} />;
