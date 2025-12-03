/**
 * Product-related error classes
 * Centralized error definitions for the products package
 */

export class ProductNotFoundError extends Error {
  constructor(id: string) {
    super(`Product with id '${id}' not found`);
    this.name = "ProductNotFoundError";
  }
}

export class VariantNotFoundError extends Error {
  constructor(id: string) {
    super(`Variant with id '${id}' not found`);
    this.name = "VariantNotFoundError";
  }
}

export class PlanNotFoundError extends Error {
  constructor(id: string) {
    super(`Plan with id '${id}' not found`);
    this.name = "PlanNotFoundError";
  }
}

export class PriceNotFoundError extends Error {
  constructor(id: string) {
    super(`Price with id '${id}' not found`);
    this.name = "PriceNotFoundError";
  }
}

export class PriceOverlapError extends Error {
  constructor(planId: string, currency: string) {
    super(
      `Price date range overlaps with existing price for plan '${planId}' and currency '${currency}'`,
    );
    this.name = "PriceOverlapError";
  }
}

export class ProductAlreadyExistsError extends Error {
  constructor(id: string) {
    super(`Product with id '${id}' already exists`);
    this.name = "ProductAlreadyExistsError";
  }
}

export class VariantAlreadyExistsError extends Error {
  constructor(id: string) {
    super(`Variant with id '${id}' already exists`);
    this.name = "VariantAlreadyExistsError";
  }
}

export class PlanAlreadyExistsError extends Error {
  constructor(id: string) {
    super(`Plan with id '${id}' already exists`);
    this.name = "PlanAlreadyExistsError";
  }
}

export class PriceAlreadyExistsError extends Error {
  constructor(id: string) {
    super(`Price with id '${id}' already exists`);
    this.name = "PriceAlreadyExistsError";
  }
}

export class PlanInUseError extends Error {
  constructor(planId: string) {
    super(
      `Cannot delete plan '${planId}' with existing prices. Delete prices first.`,
    );
    this.name = "PlanInUseError";
  }
}

export class PriceHistoricalError extends Error {
  constructor(priceId: string) {
    super(`Cannot delete historical price '${priceId}' (already ended)`);
    this.name = "PriceHistoricalError";
  }
}

export class DuplicateIdError extends Error {
  constructor(resource: string, id: string) {
    super(`${resource} with id '${id}' already exists`);
    this.name = "DuplicateIdError";
  }
}

export class CannotDeleteError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CannotDeleteError";
  }
}
