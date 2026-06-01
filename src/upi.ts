const VPA_REGEX = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/;

export interface UpiParams {
	payeeVpa: string;
	payeeName: string;
	amount?: number;
	note?: string;
	transactionRef?: string;
}

export type UpiResult =
	| { ok: true; link: string; params: UpiParams }  // success
	| { ok: false; error: string };  // failure

export function buildUpiLink(input: UpiParams): UpiResult {
	const payeeVpa = input.payeeVpa?.trim();
	const payeeName = input.payeeName?.trim();
	const { amount, note, transactionRef } = input;


	// 1. required fields
	if (!payeeVpa || !payeeName) {
		return { ok: false, error: "payeeVpa and payeeName are required" };
	}

	// 2. VPA format
	if (!VPA_REGEX.test(payeeVpa)) {
		return { ok: false, error: "Invalid payee VPA format (expected name@bank)" };
	}

	// 3. base link — note cu=INR
	let link = `upi://pay?pa=${encodeURIComponent(payeeVpa)}&pn=${encodeURIComponent(payeeName)}&cu=INR`;

	// 4. amount — optional, but validate if present
	if (amount !== undefined) {
		if (amount <= 0 || amount > 100000) {
			return { ok: false, error: "Amount must be between 0 and 1,00,000" };
		}
		link += `&am=${amount.toFixed(2)}`;
	}

	// 5. optional note + reference
	if (note) link += `&tn=${encodeURIComponent(note)}`;
	if (transactionRef) link += `&tr=${encodeURIComponent(transactionRef)}`;

	// 6. success
	return { ok: true, link, params: input };
}

export function parseUpiLink(raw: unknown): UpiResult {
	// 1. must be a string (narrows unknown -> string)
	if (typeof raw !== "string") {
		return { ok: false, error: "Input must be a string" };
	}

	// 2. trim first, then check the prefix
	const link = raw.trim();
	if (!link.startsWith("upi://pay?")) {
		return { ok: false, error: "Invalid UPI link format" };
	}

	// 3. read the query params
	const params = new URL(link).searchParams;
	const payeeVpa = params.get("pa");
	const payeeName = params.get("pn") ?? "";
	const amountStr = params.get("am");
	const note = params.get("tn") ?? undefined;
	const transactionRef = params.get("tr") ?? undefined;

	// 4. validate the VPA
	if (!payeeVpa || !VPA_REGEX.test(payeeVpa)) {
		return { ok: false, error: "Missing or invalid VPA in link" };
	}

	// 5. handle the amount
	const amount = amountStr ? Number(amountStr) : undefined;
	if (amount !== undefined && isNaN(amount)) {
		return { ok: false, error: "Invalid amount in link" };
	}

	// 6. success
	return { ok: true, link, params: { payeeVpa, payeeName, amount, note, transactionRef } };
}