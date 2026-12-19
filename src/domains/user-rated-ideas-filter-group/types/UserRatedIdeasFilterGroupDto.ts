import { Transform } from "class-transformer"
import {
  IsNotEmpty,
  IsObject,
  IsString,
  MaxLength,
  ValidationArguments,
  ValidationOptions,
  registerDecorator,
} from "class-validator"

export const FILTERS_MAX_JSON_LENGTH = 10_000

function MaxJsonLength(max: number, options?: ValidationOptions) {
  return (object: object, propertyName: string) =>
    registerDecorator({
      name: "maxJsonLength",
      target: object.constructor,
      propertyName,
      options: {
        message: (args: ValidationArguments) =>
          `${args.property} must be at most ${max} characters as JSON`,
        ...options,
      },
      validator: {
        validate: (value: unknown) => {
          try {
            return JSON.stringify(value ?? null).length <= max
          } catch {
            return false
          }
        },
      },
    })
}

export class UserRatedIdeasFilterGroupDto {
  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string

  // Free-form filters object (shape is owned by ideameter-front),
  // so new filters don't require a migration
  @IsObject()
  @MaxJsonLength(FILTERS_MAX_JSON_LENGTH)
  filters: Record<string, unknown>
}
