// Exit Policy Interfaces - Simplified without productType

export enum ExitPolicyKind {
  CANCELLATION = "cancellation",
  WITHDRAWAL = "withdrawal",
}

export enum ExitRefund {
  NONE = "none",
  FULL = "full",
  // PRO_RATA removed
}

export enum ExitEffective {
  IMMEDIATE = "immediate",
  CYCLE_END = "cycle_end",
}

export enum ExitWindowMode {
  ANY_TIME = "any_time",
  PERIOD = "period",
}

export enum ExitAnchor {
  CONTRACT = "contract",
  DELIVERY = "delivery",
  FIRST_USE = "first_use",
}

export interface IExitWindow {
  mode: ExitWindowMode;
  days?: number; // Required if mode is "period"
  anchor?: ExitAnchor; // Required if mode is "period"
}

export interface IExitConstraints {
  consumerOnly?: boolean;
  firstCycleOnly?: boolean;
}

export interface IExitPolicy {
  kind: ExitPolicyKind;
  // productType removed
  window: IExitWindow;
  effective: ExitEffective;
  refund: ExitRefund;
  fee: number;
  constraints?: IExitConstraints;
}

// Simplified default exit policies (no longer keyed by product type)
export const DEFAULT_WITHDRAWAL_POLICY: IExitPolicy = {
  kind: ExitPolicyKind.WITHDRAWAL,
  window: {
    mode: ExitWindowMode.PERIOD,
    days: 14,
    anchor: ExitAnchor.CONTRACT,
  },
  effective: ExitEffective.IMMEDIATE,
  refund: ExitRefund.FULL,
  fee: 0,
  constraints: {
    consumerOnly: true,
    firstCycleOnly: false,
  },
};

export const DEFAULT_CANCELLATION_POLICY: IExitPolicy = {
  kind: ExitPolicyKind.CANCELLATION,
  window: {
    mode: ExitWindowMode.ANY_TIME,
  },
  effective: ExitEffective.CYCLE_END,
  refund: ExitRefund.NONE,
  fee: 0,
};
