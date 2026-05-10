import { z } from "zod";
import type { FastifyReply, FastifyRequest } from "fastify";

import {
  DuplicateShortCodeError,
  LinkNotFoundError,
  type LinksService
} from "../services/links-service.js";

const createLinkBodySchema = z.object({
  originalUrl: z.string().url(),
  shortCode: z
    .string()
    .trim()
    .min(3)
    .max(32)
    .regex(/^[a-zA-Z0-9_-]+$/)
    .optional()
});

const idParamsSchema = z.object({
  id: z.string().uuid()
});

const redirectParamsSchema = z.object({
  shortCode: z.string().min(1)
});

function getOwnerId(request: FastifyRequest) {
  const ownerId = request.headers["x-client-id"];
  return z.string().uuid().parse(ownerId);
}

export class LinksController {
  constructor(private readonly linksService: LinksService) {}

  create = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const body = createLinkBodySchema.parse(request.body);
      const ownerId = getOwnerId(request);
      const link = await this.linksService.create({ ...body, ownerId });

      return reply.status(201).send(link);
    } catch (error) {
      if (error instanceof DuplicateShortCodeError) {
        return reply.status(409).send({ message: "Short code already exists" });
      }

      if (error instanceof z.ZodError) {
        return reply.status(400).send({ message: "Invalid request body", issues: error.issues });
      }

      throw error;
    }
  };

  list = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const ownerId = getOwnerId(request);
      const links = await this.linksService.list(ownerId);

      return reply.send({ links });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.status(400).send({ message: "Invalid client id", issues: error.issues });
      }

      throw error;
    }
  };

  remove = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const { id } = idParamsSchema.parse(request.params);
      const ownerId = getOwnerId(request);
      await this.linksService.remove(id, ownerId);

      return reply.status(204).send();
    } catch (error) {
      if (error instanceof LinkNotFoundError) {
        return reply.status(404).send({ message: "Link not found" });
      }

      if (error instanceof z.ZodError) {
        return reply.status(400).send({ message: "Invalid request", issues: error.issues });
      }

      throw error;
    }
  };

  resolve = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const { shortCode } = redirectParamsSchema.parse(request.params);
      const originalUrl = await this.linksService.redirect(shortCode, {
        ip: request.ip,
        userAgent: request.headers["user-agent"],
        referer: request.headers.referer
      });

      return reply.send({ originalUrl });
    } catch (error) {
      if (error instanceof LinkNotFoundError) {
        return reply.status(404).send({ message: "Link not found" });
      }

      if (error instanceof z.ZodError) {
        return reply.status(400).send({ message: "Invalid short code", issues: error.issues });
      }

      throw error;
    }
  };

  redirect = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const { shortCode } = redirectParamsSchema.parse(request.params);
      const originalUrl = await this.linksService.redirect(shortCode, {
        ip: request.ip,
        userAgent: request.headers["user-agent"],
        referer: request.headers.referer
      });

      return reply.redirect(originalUrl, 302);
    } catch (error) {
      if (error instanceof LinkNotFoundError) {
        return reply.status(404).send({ message: "Link not found" });
      }

      if (error instanceof z.ZodError) {
        return reply.status(400).send({ message: "Invalid short code", issues: error.issues });
      }

      throw error;
    }
  };

  exportCsv = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const ownerId = getOwnerId(request);
      const report = await this.linksService.exportCsv(ownerId);

      return reply.send(report);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.status(400).send({ message: "Invalid client id", issues: error.issues });
      }

      throw error;
    }
  };
}
