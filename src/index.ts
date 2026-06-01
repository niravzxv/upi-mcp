#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { buildUpiLink, parseUpiLink } from "./upi.js";   // ⚠️ .js, not .ts (see note below)
import QRCode from "qrcode";
// the server object that holds your tools
const server = new McpServer({ name: "upi-mcp", version: "0.1.0" });

// the inputs your tool accepts (zod validates them)
const buildInput = {
    payee_vpa: z.string(),
    payee_name: z.string(),
    amount: z.number().positive().optional(),
    note: z.string().optional(),
    transaction_ref: z.string().optional(),
};

server.registerTool(
    "create_upi_link",
    {
        title: "Create UPI payment link",
        description: "Build a upi://pay link from payee details.",
        inputSchema: buildInput,
    },
    async (args) => {
        // 👇 YOUR CODE:
        // 1. call buildUpiLink({ payeeVpa: args.payee_vpa, payeeName: args.payee_name, ... })
        const result = buildUpiLink({
            payeeVpa: args.payee_vpa,
            payeeName: args.payee_name,
            amount: args.amount,
            note: args.note,
            transactionRef: args.transaction_ref,
        });
        // 2. if it failed  -> return { content: [{ type: "text", text: result.error }], isError: true }
        if (!result.ok) {
            return { content: [{ type: "text" as const, text: result.error }], isError: true };
        }
        // 3. if it worked  -> return { content: [{ type: "text", text: result.link }] }
        return { content: [{ type: "text" as const, text: result.link }] };
    }
);

server.registerTool(
    "create_upi_qr",
    {
        title: "Create UPI QR code",
        description: "Build a UPI link and return it as a scannable PNG QR code.",
        inputSchema: buildInput,
    },
    async (args) => {
        // 👇 YOUR CODE (same start as tool 1):
        // 1. call buildUpiLink({ payeeVpa: args.payee_vpa, ... })
        const result = buildUpiLink({
            payeeVpa: args.payee_vpa,
            payeeName: args.payee_name,
            amount: args.amount,
            note: args.note,
            transactionRef: args.transaction_ref,
        });
        // 2. if it failed -> return { content: [{ type: "text", text: result.error }], isError: true }
        if (!result.ok) {
            return { content: [{ type: "text" as const, text: result.error }], isError: true };
        }
        // 👇 NEW PART (the QR bit — here's the API you can't guess):
        const png = await QRCode.toBuffer(result.link, { type: "png", width: 320 });
         return {
           content: [
             { type: "image", data: png.toString("base64"), mimeType: "image/png" },
             { type: "text" as const, text: result.link },
           ],
        };
    }
);

server.registerTool(
    "parse_upi_link",
    {
        title: "Parse UPI link",
        description: "Parse a upi://pay link back into structured fields.",
        inputSchema: { link: z.string() },
    },
    async (args) => {
        // 👇 YOUR CODE:
        // 1. call parseUpiLink(args.link)
        const result = parseUpiLink(args.link);
        // 2. if it failed -> return { content: [{ type: "text", text: result.error }], isError: true }
        if (!result.ok) {
            return { content: [{ type: "text" as const, text: result.error }], isError: true };
        }
        // 3. if it worked -> return the parsed details as text:
        return { content: [{ type: "text" as const, text: JSON.stringify(result.params, null, 2) }] };
    }
);

async function main() {
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error("upi-mcp running on stdio");  // stderr, NOT console.log!
}
main().catch((err) => { console.error(err); process.exit(1); });