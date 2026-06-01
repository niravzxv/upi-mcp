export interface UpiParams {
    payeeVpa: string;
    payeeName: string;
    amount?: number;
    note?: string;
    transactionRef?: string;
}
export type UpiResult = {
    ok: true;
    link: string;
    params: UpiParams;
} | {
    ok: false;
    error: string;
};
export declare function buildUpiLink(input: UpiParams): UpiResult;
export declare function parseUpiLink(raw: unknown): UpiResult;
