export interface IValidationError {
  field: string;
  message: string;
}

class AppError extends Error {
  public readonly statusCode: number;
  public readonly errors: IValidationError[];

  constructor(
    statusCode: number,
    message: string,
    errors: IValidationError[] = []
  ) {
    super(message);

    this.name = "AppError";
    this.statusCode = statusCode;
    this.errors = errors;

    Error.captureStackTrace(this, AppError);
  }
}

export default AppError;