import type { ReactElement, ReactNode } from "react";
export type Scalar = number | string | boolean;
export type Expr =
  | Scalar
  | ["round", Expr]
  | ["+" | "-" | "*" | "/" | "min" | "max" | ">" | "=", Expr, Expr]
  | ["if", Expr, Expr, Expr];
export type Block = { id: string; panel?: string } & (
  | { type: "program"; label: string; code: string; fallback: string }
  | { type: "text"; text: string; bindings?: Record<string, Expr> }
  | { type: "heading"; text: string }
  | { type: "divider" }
  | ({ label: string } & (
      | {
          type: "slider";
          min: number;
          max: number;
          step: number;
          initial: number;
          unit?: string;
        }
      | { type: "input"; initial: string }
      | { type: "starTrails"; initial: number }
      | { type: "select" | "segments"; options: string[]; initial: string }
      | { type: "checkbox"; initial: boolean }
      | { type: "metric"; value: Expr; digits?: number; unit?: string }
      | {
          type: "bars" | "line";
          labels: string[];
          values: Expr[];
          unit?: string;
        }
      | { type: "button"; target: string; value: Expr }
      | { type: "submit" }
    ))
);
export interface Spec {
  version: 1;
  palette?: { accent: string; tint?: string; series?: string[] };
  blocks: Block[];
}
export type State = Record<string, Scalar>;
export type Props = {
  allowPrograms?: boolean;
  content: Spec | string;
  streaming?: boolean;
  theme?: "auto" | "light" | "dark";
  fallback?: ReactNode;
  onChange?: (state: State, id: string) => void;
  onSubmit?: (state: State, id: string) => void;
};
export function IntelligentUI(props: Props): ReactElement;
export function validate(spec: unknown): State;
export function parse(content: unknown, streaming?: boolean): Spec;
export function summarize(spec: Spec): string;
export function evaluate(value: Expr, state?: State): Scalar;
export const instructions: string;
