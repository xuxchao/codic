import { z } from "zod";

export const PROTOCOL_VERSION = "1.0.0" as const;

export const peerIdentitySchema = z
  .object({
    name: z.string().min(1),
    version: z.string().min(1),
  })
  .strict();

export const platformSchema = z
  .object({
    os: z.string().min(1),
    arch: z.string().min(1),
  })
  .strict();

export const initializeParamsSchema = z
  .object({
    client: peerIdentitySchema,
    protocolVersion: z.string().min(1),
    capabilities: z.array(z.string()),
    platform: platformSchema,
  })
  .strict();

export const initializeRequestSchema = z
  .object({
    jsonrpc: z.literal("2.0"),
    id: z.union([z.string(), z.number()]),
    method: z.literal("initialize"),
    params: initializeParamsSchema,
  })
  .strict();

export const initializeResultSchema = z
  .object({
    server: peerIdentitySchema,
    protocolVersion: z.literal(PROTOCOL_VERSION),
    capabilities: z.array(z.string()),
    platform: platformSchema,
  })
  .strict();

export const initializeResponseSchema = z
  .object({
    jsonrpc: z.literal("2.0"),
    id: z.union([z.string(), z.number()]),
    result: initializeResultSchema,
  })
  .strict();

export const jsonRpcErrorResponseSchema = z
  .object({
    jsonrpc: z.literal("2.0"),
    id: z.union([z.string(), z.number(), z.null()]),
    error: z
      .object({
        code: z.number().int(),
        message: z.string(),
        data: z.unknown().optional(),
      })
      .strict(),
  })
  .strict();

export type InitializeParams = z.infer<typeof initializeParamsSchema>;
export type InitializeRequest = z.infer<typeof initializeRequestSchema>;
export type InitializeResult = z.infer<typeof initializeResultSchema>;
export type InitializeResponse = z.infer<typeof initializeResponseSchema>;
export type JsonRpcErrorResponse = z.infer<typeof jsonRpcErrorResponseSchema>;
