export type PollerState = {
  lastSuccessAt: number | null;
  lastErrorAt: number | null;
  lastErrorMessage: string | null;
  consecutiveFailures: number;
  unreachableNoticeSent: boolean;
  inFlight: boolean;
  itemCount: number;
};

export function createPollerState(): PollerState {
  return {
    lastSuccessAt: null,
    lastErrorAt: null,
    lastErrorMessage: null,
    consecutiveFailures: 0,
    unreachableNoticeSent: false,
    inFlight: false,
    itemCount: 0,
  };
}